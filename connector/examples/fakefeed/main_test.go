package main

import (
	"context"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"time"

	"github.com/matthewdeanmartin/mawkingbird/connector/check"
	"github.com/matthewdeanmartin/mawkingbird/connector/kit"
)

var fixed = time.Date(2026, 12, 18, 12, 0, 0, 0, time.UTC)

func start(t *testing.T, h http.Handler) string {
	t.Helper()
	srv := httptest.NewServer(h)
	t.Cleanup(srv.Close)
	return srv.URL
}

func handler(t *testing.T, posts int) http.Handler {
	t.Helper()
	// httptest picks the port, so the Host check is left out here; kit tests cover it.
	h, err := newHandler("devtoken", kit.DefaultOrigins, nil, fixed, 5, posts)
	if err != nil {
		t.Fatal(err)
	}
	return h
}

func TestExamplePassesConnectorCheck(t *testing.T) {
	report := check.Run(context.Background(), check.Config{BaseURL: start(t, handler(t, 120)), Token: "devtoken", Pages: 7})
	if !report.OK() {
		t.Fatalf("connector-check failed:\n%s", report)
	}
	for _, res := range report {
		if res.Status == check.Warn {
			t.Errorf("unexpected warning: %s: %s", res.Name, res.Detail)
		}
	}
	// 120 posts at 20 a page end on page 6, so the walk must stop by itself.
	if !strings.Contains(report.String(), "PASS  GetTimeline page 6: 20 posts") ||
		strings.Contains(report.String(), "page 7") {
		t.Errorf("paging did not terminate where expected:\n%s", report)
	}
}

func TestCheckCatchesAFaultyConnector(t *testing.T) {
	good := handler(t, 40)
	// A connector that answers CORS with * and lets anyone in without a token.
	bad := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		r.Header.Set("Authorization", "Bearer devtoken")
		r.Header.Del("Origin")
		good.ServeHTTP(w, r)
	})
	report := check.Run(context.Background(), check.Config{BaseURL: start(t, bad), Token: "devtoken"})
	if report.OK() {
		t.Fatalf("faulty connector passed:\n%s", report)
	}
	for _, want := range []string{
		"FAIL  auth: refuses a missing token",
		"FAIL  auth: refuses a wrong token",
		"FAIL  cors: refuses a foreign origin",
	} {
		if !strings.Contains(report.String(), want) {
			t.Errorf("missing %q in:\n%s", want, report)
		}
	}
}

func TestPaginateRejectsBadCursor(t *testing.T) {
	f := newFeed(fixed, 2, 10)
	for _, c := range []string{"!!", "bzoxMDAw" /* o:1000 */, "bzotMQ" /* o:-1 */} {
		if _, _, err := paginate(f.posts, c, 5); err == nil {
			t.Errorf("cursor %q accepted", c)
		}
	}
}

func TestRepostsAndQuotesPointAtRealPosts(t *testing.T) {
	f := newFeed(fixed, 3, 50)
	var reposts, quotes int
	for _, p := range f.posts {
		if p.RepostOf != nil {
			reposts++
			if f.byID[p.RepostOf.Id] == nil {
				t.Errorf("repost %s points nowhere", p.Id)
			}
		}
		if p.Quote != nil {
			quotes++
		}
		if errs := check.ValidatePost(p, 0); len(errs) > 0 {
			t.Errorf("%v", errs)
		}
	}
	if reposts == 0 || quotes == 0 {
		t.Fatalf("want reposts and quotes, got %d and %d", reposts, quotes)
	}
}

func TestSplitList(t *testing.T) {
	got := splitList(" https://a.example, ,http://b.example ")
	if len(got) != 2 || got[0] != "https://a.example" || got[1] != "http://b.example" {
		t.Fatalf("%q", got)
	}
	if _, err := url.Parse(got[0]); err != nil {
		t.Fatal(err)
	}
}
