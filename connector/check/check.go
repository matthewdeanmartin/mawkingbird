// Package check tests a running connector against the protocol. It talks
// Connect over JSON, exactly as Mawkingbird does, so a connector written in
// any language can be checked with it.
package check

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"time"

	"connectrpc.com/connect"
	v1 "github.com/matthewdeanmartin/mawkingbird/connector/gen/mawkingbird/connector/v1"
	"github.com/matthewdeanmartin/mawkingbird/connector/gen/mawkingbird/connector/v1/connectorv1connect"
)

// Config says what to check.
type Config struct {
	// BaseURL is the connector, e.g. "http://127.0.0.1:7460".
	BaseURL string
	Token   string
	// Origin is a browser origin the connector should allow.
	Origin string
	// Pages is how many timeline pages to walk. Default 3.
	Pages int
	// HTTPClient defaults to a client with a 15 second timeout.
	HTTPClient *http.Client
}

// Status of one check.
type Status string

const (
	Pass Status = "PASS"
	Fail Status = "FAIL"
	Warn Status = "WARN"
	Skip Status = "SKIP"
)

// Result of one check.
type Result struct {
	Name   string
	Status Status
	Detail string
}

// Report is every result, in order.
type Report []Result

// OK is true when nothing failed. Warnings do not fail a run.
func (r Report) OK() bool {
	for _, res := range r {
		if res.Status == Fail {
			return false
		}
	}
	return true
}

// String renders one line per result.
func (r Report) String() string {
	var b strings.Builder
	for _, res := range r {
		fmt.Fprintf(&b, "%s  %s", res.Status, res.Name)
		if res.Detail != "" {
			fmt.Fprintf(&b, ": %s", res.Detail)
		}
		b.WriteByte('\n')
	}
	return b.String()
}

const servicePath = "/" + connectorv1connect.ConnectorServiceName + "/"

type run struct {
	cfg    Config
	http   *http.Client
	client connectorv1connect.ConnectorServiceClient
	report Report
}

func (r *run) add(name string, s Status, detail string, args ...any) {
	r.report = append(r.report, Result{Name: name, Status: s, Detail: fmt.Sprintf(detail, args...)})
}

func authed[T any](r *run, msg *T) *connect.Request[T] {
	req := connect.NewRequest(msg)
	req.Header().Set("Authorization", "Bearer "+r.cfg.Token)
	return req
}

// Run checks the connector and returns the report.
func Run(ctx context.Context, cfg Config) Report {
	if cfg.Pages <= 0 {
		cfg.Pages = 3
	}
	if cfg.Origin == "" {
		cfg.Origin = "https://mawkingbird.com"
	}
	hc := cfg.HTTPClient
	if hc == nil {
		hc = &http.Client{Timeout: 15 * time.Second}
	}
	cfg.BaseURL = strings.TrimRight(cfg.BaseURL, "/")
	r := &run{
		cfg:    cfg,
		http:   hc,
		client: connectorv1connect.NewConnectorServiceClient(hc, cfg.BaseURL, connect.WithProtoJSON()),
	}

	r.checkAuth(ctx)
	r.checkCORS(ctx)
	info := r.checkInfo(ctx)
	if info == nil {
		return r.report
	}
	caps := map[v1.Capability]bool{}
	for _, c := range info.Capabilities {
		caps[c] = true
	}
	r.checkUnimplemented(ctx, caps)
	posts := r.checkTimeline(ctx, caps[v1.Capability_CAPABILITY_TIMELINE])
	var sample *v1.Post
	for _, p := range posts {
		if p.RepostOf == nil {
			sample = p
			break
		}
	}
	acct := r.checkAccount(ctx, caps[v1.Capability_CAPABILITY_ACCOUNT], sample)
	r.checkAccountPosts(ctx, caps[v1.Capability_CAPABILITY_ACCOUNT_POSTS], sample, acct)
	r.checkPost(ctx, caps[v1.Capability_CAPABILITY_POST], sample)
	return r.report
}

// raw posts a JSON body to a method with the given headers.
func (r *run) raw(ctx context.Context, method, httpMethod string, headers map[string]string) (*http.Response, []byte, error) {
	var body io.Reader
	if httpMethod == http.MethodPost {
		body = bytes.NewReader([]byte("{}"))
	}
	req, err := http.NewRequestWithContext(ctx, httpMethod, r.cfg.BaseURL+servicePath+method, body)
	if err != nil {
		return nil, nil, err
	}
	if httpMethod == http.MethodPost {
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("Connect-Protocol-Version", "1")
	}
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	resp, err := r.http.Do(req)
	if err != nil {
		return nil, nil, err
	}
	defer resp.Body.Close()
	b, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	return resp, b, nil
}

func (r *run) checkAuth(ctx context.Context) {
	for _, c := range []struct{ name, header string }{
		{"auth: refuses a missing token", ""},
		{"auth: refuses a wrong token", "Bearer not-the-token"},
	} {
		h := map[string]string{}
		if c.header != "" {
			h["Authorization"] = c.header
		}
		resp, body, err := r.raw(ctx, "GetInfo", http.MethodPost, h)
		switch {
		case err != nil:
			r.add(c.name, Fail, "request failed: %v", err)
		case resp.StatusCode != http.StatusUnauthorized:
			r.add(c.name, Fail, "want HTTP 401, got %d", resp.StatusCode)
		case !bytes.Contains(body, []byte(`"unauthenticated"`)):
			r.add(c.name, Warn, `HTTP 401 without a Connect body {"code":"unauthenticated"}`)
		default:
			r.add(c.name, Pass, "")
		}
	}
}

func (r *run) checkCORS(ctx context.Context) {
	preflight := func(origin string) (*http.Response, error) {
		resp, _, err := r.raw(ctx, "GetTimeline", http.MethodOptions, map[string]string{
			"Origin":                                 origin,
			"Access-Control-Request-Method":          "POST",
			"Access-Control-Request-Headers":         "authorization,content-type,connect-protocol-version",
			"Access-Control-Request-Private-Network": "true",
		})
		return resp, err
	}
	name := "cors: allows " + r.cfg.Origin
	resp, err := preflight(r.cfg.Origin)
	if err != nil {
		r.add(name, Fail, "preflight failed: %v", err)
	} else {
		h := resp.Header
		allowHeaders := strings.ToLower(h.Get("Access-Control-Allow-Headers"))
		switch {
		case resp.StatusCode >= 300:
			r.add(name, Fail, "preflight answered HTTP %d (it must not need the token)", resp.StatusCode)
		case h.Get("Access-Control-Allow-Origin") != r.cfg.Origin:
			r.add(name, Fail, "Access-Control-Allow-Origin is %q", h.Get("Access-Control-Allow-Origin"))
		case !strings.Contains(allowHeaders, "authorization") || !strings.Contains(allowHeaders, "content-type") ||
			!strings.Contains(allowHeaders, "connect-protocol-version"):
			r.add(name, Fail, "Access-Control-Allow-Headers %q must include Authorization, Content-Type and Connect-Protocol-Version", allowHeaders)
		case h.Get("Access-Control-Allow-Private-Network") != "true":
			r.add(name, Warn, "no Access-Control-Allow-Private-Network: true; Chrome may block the web app")
		default:
			r.add(name, Pass, "")
		}
	}
	name = "cors: refuses a foreign origin"
	resp, err = preflight("https://not-mawkingbird.example")
	switch {
	case err != nil:
		r.add(name, Fail, "preflight failed: %v", err)
	case resp.Header.Get("Access-Control-Allow-Origin") == "*":
		r.add(name, Fail, "Access-Control-Allow-Origin is *; any website could read the feed")
	case resp.Header.Get("Access-Control-Allow-Origin") != "":
		r.add(name, Fail, "allowed %q", resp.Header.Get("Access-Control-Allow-Origin"))
	default:
		r.add(name, Pass, "")
	}
}

func (r *run) checkInfo(ctx context.Context) *v1.GetInfoResponse {
	resp, err := r.client.GetInfo(ctx, authed(r, &v1.GetInfoRequest{}))
	if err != nil {
		r.add("GetInfo", Fail, "%v", err)
		return nil
	}
	info := resp.Msg
	var problems []string
	if info.ProtocolVersion != 1 {
		problems = append(problems, fmt.Sprintf("protocol_version %d, want 1", info.ProtocolVersion))
	}
	if strings.TrimSpace(info.Name) == "" || strings.TrimSpace(info.Network) == "" {
		problems = append(problems, "name and network are required")
	}
	if n := len([]rune(info.Badge)); n == 0 || n > 16 {
		problems = append(problems, fmt.Sprintf("badge must be 1 to 16 characters, got %d", n))
	}
	seen := map[v1.Capability]bool{}
	for _, c := range info.Capabilities {
		if c == v1.Capability_CAPABILITY_UNSPECIFIED || v1.Capability_name[int32(c)] == "" {
			problems = append(problems, fmt.Sprintf("unknown capability %d", c))
		}
		if seen[c] {
			problems = append(problems, "duplicate capability "+c.String())
		}
		seen[c] = true
	}
	if len(problems) > 0 {
		r.add("GetInfo", Fail, "%s", strings.Join(problems, "; "))
		return nil
	}
	r.add("GetInfo", Pass, "%s %s for %s, %d capabilities", info.Name, info.Version, info.Network, len(info.Capabilities))
	return info
}

func (r *run) checkUnimplemented(ctx context.Context, caps map[v1.Capability]bool) {
	calls := map[v1.Capability]func() error{
		v1.Capability_CAPABILITY_TIMELINE: func() error {
			_, err := r.client.GetTimeline(ctx, authed(r, &v1.GetTimelineRequest{}))
			return err
		},
		v1.Capability_CAPABILITY_ACCOUNT: func() error {
			_, err := r.client.GetAccount(ctx, authed(r, &v1.GetAccountRequest{Handle: "x"}))
			return err
		},
		v1.Capability_CAPABILITY_ACCOUNT_POSTS: func() error {
			_, err := r.client.ListAccountPosts(ctx, authed(r, &v1.ListAccountPostsRequest{AccountId: "x"}))
			return err
		},
		v1.Capability_CAPABILITY_POST: func() error {
			_, err := r.client.GetPost(ctx, authed(r, &v1.GetPostRequest{Id: "x"}))
			return err
		},
	}
	for _, c := range []v1.Capability{
		v1.Capability_CAPABILITY_TIMELINE, v1.Capability_CAPABILITY_ACCOUNT,
		v1.Capability_CAPABILITY_ACCOUNT_POSTS, v1.Capability_CAPABILITY_POST,
	} {
		if caps[c] {
			continue
		}
		name := "unadvertised " + c.String() + " answers unimplemented"
		if err := calls[c](); connect.CodeOf(err) == connect.CodeUnimplemented {
			r.add(name, Pass, "")
		} else {
			r.add(name, Fail, "got %v", err)
		}
	}
}

func (r *run) checkTimeline(ctx context.Context, advertised bool) []*v1.Post {
	if !advertised {
		r.add("GetTimeline", Skip, "not advertised")
		return nil
	}
	var all []*v1.Post
	seen := map[string]bool{}
	cursor := ""
	for page := 1; page <= r.cfg.Pages; page++ {
		name := fmt.Sprintf("GetTimeline page %d", page)
		resp, err := r.client.GetTimeline(ctx, authed(r, &v1.GetTimelineRequest{Cursor: cursor, Limit: 20}))
		if err != nil {
			r.add(name, Fail, "%v", err)
			return all
		}
		msg := resp.Msg
		var problems []string
		for _, p := range msg.Posts {
			if seen[p.Id] {
				problems = append(problems, "post "+p.Id+" repeats an earlier page")
			}
			seen[p.Id] = true
			problems = append(problems, ValidatePost(p, 0)...)
		}
		if len(msg.Posts) > 100 {
			problems = append(problems, fmt.Sprintf("%d posts; at most 100", len(msg.Posts)))
		}
		if msg.NextCursor != "" && msg.NextCursor == cursor {
			problems = append(problems, "next_cursor did not advance")
		}
		if len(problems) > 0 {
			r.add(name, Fail, "%s", strings.Join(problems, "; "))
			return all
		}
		r.add(name, Pass, "%d posts", len(msg.Posts))
		all = append(all, msg.Posts...)
		if msg.NextCursor == "" {
			break
		}
		cursor = msg.NextCursor
	}
	return all
}

func (r *run) checkAccount(ctx context.Context, advertised bool, sample *v1.Post) *v1.Account {
	switch {
	case !advertised:
		r.add("GetAccount", Skip, "not advertised")
		return nil
	case sample == nil:
		r.add("GetAccount", Skip, "no timeline post to take an author from")
		return nil
	}
	byID, err := r.client.GetAccount(ctx, authed(r, &v1.GetAccountRequest{Id: sample.Author.Id}))
	if err != nil {
		r.add("GetAccount by id", Fail, "%v", err)
		return nil
	}
	if problems := ValidateAccount(byID.Msg.Account); len(problems) > 0 || byID.Msg.Account.Id != sample.Author.Id {
		r.add("GetAccount by id", Fail, "wrong or invalid account: %s", strings.Join(problems, "; "))
		return nil
	}
	r.add("GetAccount by id", Pass, "@%s", byID.Msg.Account.Handle)
	byHandle, err := r.client.GetAccount(ctx, authed(r, &v1.GetAccountRequest{Handle: sample.Author.Handle}))
	switch {
	case err != nil:
		r.add("GetAccount by handle", Fail, "%v", err)
	case byHandle.Msg.Account.GetId() != sample.Author.Id:
		r.add("GetAccount by handle", Fail, "returned account %q", byHandle.Msg.Account.GetId())
	default:
		r.add("GetAccount by handle", Pass, "")
	}
	_, err = r.client.GetAccount(ctx, authed(r, &v1.GetAccountRequest{}))
	if code := connect.CodeOf(err); code == connect.CodeInvalidArgument {
		r.add("GetAccount with neither id nor handle", Pass, "")
	} else {
		r.add("GetAccount with neither id nor handle", Warn, "want invalid_argument, got %v", err)
	}
	return byID.Msg.Account
}

func (r *run) checkAccountPosts(ctx context.Context, advertised bool, sample *v1.Post, acct *v1.Account) {
	switch {
	case !advertised:
		r.add("ListAccountPosts", Skip, "not advertised")
		return
	case sample == nil:
		r.add("ListAccountPosts", Skip, "no timeline post to take an author from")
		return
	}
	id := sample.Author.Id
	if acct != nil {
		id = acct.Id
	}
	resp, err := r.client.ListAccountPosts(ctx, authed(r, &v1.ListAccountPostsRequest{AccountId: id, Limit: 20}))
	if err != nil {
		r.add("ListAccountPosts", Fail, "%v", err)
		return
	}
	var problems []string
	for _, p := range resp.Msg.Posts {
		problems = append(problems, ValidatePost(p, 0)...)
		if p.Author.GetId() != id {
			problems = append(problems, "post "+p.Id+" has another author")
		}
	}
	if len(problems) > 0 {
		r.add("ListAccountPosts", Fail, "%s", strings.Join(problems, "; "))
		return
	}
	r.add("ListAccountPosts", Pass, "%d posts", len(resp.Msg.Posts))
}

func (r *run) checkPost(ctx context.Context, advertised bool, sample *v1.Post) {
	switch {
	case !advertised:
		r.add("GetPost", Skip, "not advertised")
		return
	case sample == nil:
		r.add("GetPost", Skip, "no timeline post to look up")
		return
	}
	resp, err := r.client.GetPost(ctx, authed(r, &v1.GetPostRequest{Id: sample.Id}))
	if err != nil {
		r.add("GetPost", Fail, "%v", err)
		return
	}
	if resp.Msg.Post.GetId() != sample.Id {
		r.add("GetPost", Fail, "returned post %q for %q", resp.Msg.Post.GetId(), sample.Id)
		return
	}
	r.add("GetPost", Pass, "")
	_, err = r.client.GetPost(ctx, authed(r, &v1.GetPostRequest{Id: "connector-check-missing-post"}))
	if connect.CodeOf(err) == connect.CodeNotFound {
		r.add("GetPost for a missing id", Pass, "")
	} else {
		r.add("GetPost for a missing id", Warn, "want not_found, got %v", err)
	}
}

var htmlTag = regexp.MustCompile(`<(a|p|br|span|div|img|b|i|strong|em)[\s/>]`)

// ValidatePost returns the protocol problems in one post. depth limits how
// far reposts and quotes nest; Mawkingbird renders one level.
func ValidatePost(p *v1.Post, depth int) []string {
	if p == nil {
		return []string{"null post"}
	}
	label := "post " + p.Id
	var out []string
	add := func(format string, args ...any) { out = append(out, label+": "+fmt.Sprintf(format, args...)) }
	if p.Id == "" {
		add("id is required")
	}
	if !isHTTPS(p.Url) {
		add("url %q must be https", p.Url)
	}
	if _, err := time.Parse(time.RFC3339, p.CreatedAt); err != nil {
		add("created_at %q is not RFC 3339", p.CreatedAt)
	}
	for _, problem := range ValidateAccount(p.Author) {
		add("author: %s", problem)
	}
	if htmlTag.MatchString(p.Text) {
		add("text looks like HTML; send plain text")
	}
	for i, m := range p.Media {
		if m.Kind == v1.MediaKind_MEDIA_KIND_UNSPECIFIED {
			add("media %d has no kind", i)
		}
		if !isHTTPS(m.Url) {
			add("media %d url %q must be https", i, m.Url)
		}
		if m.PreviewUrl != "" && !isHTTPS(m.PreviewUrl) {
			add("media %d preview_url must be https", i)
		}
	}
	if p.RepostOf != nil && p.Quote != nil {
		add("set repost_of or quote, not both")
	}
	if depth >= 1 && (p.RepostOf != nil || p.Quote != nil) {
		add("reposts and quotes nest one level only")
	} else {
		if p.RepostOf != nil {
			out = append(out, ValidatePost(p.RepostOf, depth+1)...)
		}
		if p.Quote != nil {
			out = append(out, ValidatePost(p.Quote, depth+1)...)
		}
	}
	return out
}

// ValidateAccount returns the protocol problems in one account.
func ValidateAccount(a *v1.Account) []string {
	if a == nil {
		return []string{"account is required"}
	}
	var out []string
	if a.Id == "" {
		out = append(out, "id is required")
	}
	if a.Handle == "" || strings.HasPrefix(a.Handle, "@") {
		out = append(out, fmt.Sprintf("handle %q must be set, without a leading @", a.Handle))
	}
	if a.Url != "" && !isHTTPS(a.Url) {
		out = append(out, "url must be https")
	}
	if a.AvatarUrl != "" && !isHTTPS(a.AvatarUrl) {
		out = append(out, "avatar_url must be https")
	}
	return out
}

func isHTTPS(raw string) bool {
	u, err := url.Parse(raw)
	return err == nil && u.Scheme == "https" && u.Host != ""
}

// ErrFailed is returned by the command when the report has failures.
var ErrFailed = errors.New("connector check failed")
