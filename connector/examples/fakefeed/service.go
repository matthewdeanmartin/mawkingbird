package main

import (
	"context"
	"encoding/base64"
	"errors"
	"fmt"
	"strconv"
	"strings"
	"time"

	"connectrpc.com/connect"
	v1 "github.com/matthewdeanmartin/mawkingbird/connector/gen/mawkingbird/connector/v1"
	"github.com/matthewdeanmartin/mawkingbird/connector/gen/mawkingbird/connector/v1/connectorv1connect"
)

// feed is a connector over deterministic synthetic posts. A real connector
// would read from its own cache, filled by a background fetcher, so that
// scrolling in Mawkingbird never waits on the network it reads from.
type feed struct {
	// Embedding answers `unimplemented` for any RPC not defined below.
	connectorv1connect.UnimplementedConnectorServiceHandler

	accounts []*v1.Account
	posts    []*v1.Post // newest first
	byID     map[string]*v1.Post
}

const (
	defaultLimit = 20
	maxLimit     = 100
)

func newFeed(now time.Time, accountCount, postCount int) *feed {
	f := &feed{byID: map[string]*v1.Post{}}
	for i := range accountCount {
		handle := fmt.Sprintf("gardener_%d", i)
		f.accounts = append(f.accounts, &v1.Account{
			Id:             strconv.Itoa(1000 + i),
			Handle:         handle,
			DisplayName:    fmt.Sprintf("Gardener %d", i),
			Url:            "https://fakefeed.example/@" + handle,
			AvatarUrl:      fmt.Sprintf("https://fakefeed.example/avatars/%d.png", i),
			Bio:            "Grows tomatoes. Posts about #gardening.",
			FollowersCount: ptr(int32(10 * (i + 1))),
			FollowingCount: ptr(int32(i + 3)),
			PostsCount:     ptr(int32(postCount / max(accountCount, 1))),
			CreatedAt:      "2020-04-01T12:00:00Z",
		})
	}
	for i := range postCount {
		author := f.accounts[i%accountCount]
		id := strconv.Itoa(500000 + postCount - i)
		p := &v1.Post{
			Id:           id,
			Url:          "https://fakefeed.example/@" + author.Handle + "/" + id,
			Author:       author,
			CreatedAt:    now.Add(-time.Duration(i) * 7 * time.Minute).UTC().Format(time.RFC3339),
			Text:         fmt.Sprintf("Synthetic post %d from @%s about #gardening. More at https://fakefeed.example/notes/%d", i, author.Handle, i),
			Language:     "en",
			RepliesCount: ptr(int32(i % 4)),
			RepostsCount: ptr(int32(i % 3)),
			LikesCount:   ptr(int32(i % 9)),
		}
		switch i % 10 {
		case 3:
			p.Media = []*v1.Media{{
				Kind:        v1.MediaKind_MEDIA_KIND_IMAGE,
				Url:         fmt.Sprintf("https://fakefeed.example/media/%d.jpg", i),
				PreviewUrl:  fmt.Sprintf("https://fakefeed.example/media/%d-small.jpg", i),
				Description: "A row of tomato plants.",
				Width:       ptr(int32(1200)),
				Height:      ptr(int32(800)),
			}}
		case 5:
			p.Sensitive = true
			p.SpoilerText = "Garden pests"
		case 7:
			if older := i + 1; older < postCount {
				// Filled below once the older post exists.
				p.InReplyToPostId = strconv.Itoa(500000 + postCount - older)
				p.InReplyToAccountId = f.accounts[older%accountCount].Id
			}
		}
		f.posts = append(f.posts, p)
		f.byID[id] = p
	}
	// Reposts and quotes point at older posts, which now all exist.
	for i, p := range f.posts {
		if i+2 >= len(f.posts) {
			break
		}
		switch i % 10 {
		case 4:
			p.RepostOf = f.posts[i+2]
			p.Text = ""
		case 8:
			p.Quote = f.posts[i+1]
		}
	}
	return f
}

func ptr[T any](v T) *T { return &v }

func (f *feed) GetInfo(context.Context, *connect.Request[v1.GetInfoRequest]) (*connect.Response[v1.GetInfoResponse], error) {
	return connect.NewResponse(&v1.GetInfoResponse{
		ProtocolVersion: 1,
		Name:            "Fakefeed example connector",
		Version:         "1.0.0",
		Network:         "Fakefeed",
		Badge:           "Fakefeed",
		Capabilities: []v1.Capability{
			v1.Capability_CAPABILITY_TIMELINE,
			v1.Capability_CAPABILITY_ACCOUNT,
			v1.Capability_CAPABILITY_ACCOUNT_POSTS,
			v1.Capability_CAPABILITY_POST,
		},
	}), nil
}

func (f *feed) GetTimeline(_ context.Context, r *connect.Request[v1.GetTimelineRequest]) (*connect.Response[v1.GetTimelineResponse], error) {
	page, next, err := paginate(f.posts, r.Msg.Cursor, r.Msg.Limit)
	if err != nil {
		return nil, err
	}
	return connect.NewResponse(&v1.GetTimelineResponse{Posts: page, NextCursor: next}), nil
}

func (f *feed) GetAccount(_ context.Context, r *connect.Request[v1.GetAccountRequest]) (*connect.Response[v1.GetAccountResponse], error) {
	id, handle := r.Msg.Id, strings.TrimPrefix(r.Msg.Handle, "@")
	if (id == "") == (handle == "") {
		return nil, connect.NewError(connect.CodeInvalidArgument, errors.New("set exactly one of id or handle"))
	}
	for _, a := range f.accounts {
		if a.Id == id || strings.EqualFold(a.Handle, handle) {
			return connect.NewResponse(&v1.GetAccountResponse{Account: a}), nil
		}
	}
	return nil, connect.NewError(connect.CodeNotFound, errors.New("no such account"))
}

func (f *feed) ListAccountPosts(_ context.Context, r *connect.Request[v1.ListAccountPostsRequest]) (*connect.Response[v1.ListAccountPostsResponse], error) {
	var mine []*v1.Post
	for _, p := range f.posts {
		if p.Author.Id == r.Msg.AccountId {
			mine = append(mine, p)
		}
	}
	if len(mine) == 0 {
		return nil, connect.NewError(connect.CodeNotFound, errors.New("no such account"))
	}
	page, next, err := paginate(mine, r.Msg.Cursor, r.Msg.Limit)
	if err != nil {
		return nil, err
	}
	return connect.NewResponse(&v1.ListAccountPostsResponse{Posts: page, NextCursor: next}), nil
}

func (f *feed) GetPost(_ context.Context, r *connect.Request[v1.GetPostRequest]) (*connect.Response[v1.GetPostResponse], error) {
	p, ok := f.byID[r.Msg.Id]
	if !ok {
		return nil, connect.NewError(connect.CodeNotFound, errors.New("no such post"))
	}
	return connect.NewResponse(&v1.GetPostResponse{Post: p}), nil
}

// paginate pages a newest-first slice. The cursor is opaque to the client;
// this one is an offset. A real connector would page by post id instead, so
// that new posts arriving at the top do not shift every later page.
func paginate(all []*v1.Post, cursor string, limit int32) ([]*v1.Post, string, error) {
	start := 0
	if cursor != "" {
		raw, err := base64.RawURLEncoding.DecodeString(cursor)
		if err == nil {
			start, err = strconv.Atoi(strings.TrimPrefix(string(raw), "o:"))
		}
		if err != nil || start < 0 || start > len(all) {
			return nil, "", connect.NewError(connect.CodeInvalidArgument, errors.New("bad cursor"))
		}
	}
	n := int(limit)
	if n <= 0 {
		n = defaultLimit
	}
	n = min(n, maxLimit)
	end := min(start+n, len(all))
	next := ""
	if end < len(all) {
		next = base64.RawURLEncoding.EncodeToString([]byte("o:" + strconv.Itoa(end)))
	}
	return all[start:end], next, nil
}
