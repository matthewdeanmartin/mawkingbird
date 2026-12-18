package kit

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func serve(t *testing.T, opts Options, req *http.Request) *httptest.ResponseRecorder {
	t.Helper()
	ok := http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusOK) })
	rec := httptest.NewRecorder()
	Wrap(ok, opts).ServeHTTP(rec, req)
	return rec
}

func opts() Options {
	return Options{Token: "t0k", AllowedOrigins: DefaultOrigins, AllowedHosts: LoopbackHosts("7460")}
}

func req(method, origin, auth string) *http.Request {
	r := httptest.NewRequest(method, "http://127.0.0.1:7460/x", nil)
	if origin != "" {
		r.Header.Set("Origin", origin)
	}
	if auth != "" {
		r.Header.Set("Authorization", auth)
	}
	return r
}

func TestToken(t *testing.T) {
	cases := map[string]struct {
		auth string
		want int
	}{
		"missing": {"", http.StatusUnauthorized},
		"wrong":   {"Bearer nope", http.StatusUnauthorized},
		"no type": {"t0k", http.StatusUnauthorized},
		"right":   {"Bearer t0k", http.StatusOK},
	}
	for name, c := range cases {
		if got := serve(t, opts(), req("POST", "", c.auth)).Code; got != c.want {
			t.Errorf("%s: got %d want %d", name, got, c.want)
		}
	}
}

func TestOrigin(t *testing.T) {
	rec := serve(t, opts(), req("POST", "https://mawkingbird.com", "Bearer t0k"))
	if rec.Code != http.StatusOK || rec.Header().Get("Access-Control-Allow-Origin") != "https://mawkingbird.com" {
		t.Fatalf("allowed origin: %d %q", rec.Code, rec.Header().Get("Access-Control-Allow-Origin"))
	}
	rec = serve(t, opts(), req("POST", "https://evil.example", "Bearer t0k"))
	if rec.Code != http.StatusForbidden || rec.Header().Get("Access-Control-Allow-Origin") != "" {
		t.Fatalf("foreign origin: %d %q", rec.Code, rec.Header().Get("Access-Control-Allow-Origin"))
	}
}

func TestPreflightNeedsNoToken(t *testing.T) {
	r := req("OPTIONS", "https://mawkingbird.com", "")
	r.Header.Set("Access-Control-Request-Method", "POST")
	r.Header.Set("Access-Control-Request-Private-Network", "true")
	rec := serve(t, opts(), r)
	if rec.Code != http.StatusNoContent {
		t.Fatalf("preflight: %d", rec.Code)
	}
	if rec.Header().Get("Access-Control-Allow-Private-Network") != "true" {
		t.Fatal("missing private network grant")
	}
}

func TestHost(t *testing.T) {
	r := req("POST", "", "Bearer t0k")
	r.Host = "rebound.evil.example:7460"
	if got := serve(t, opts(), r).Code; got != http.StatusForbidden {
		t.Fatalf("rebound host: %d", got)
	}
	r.Host = "localhost:7460"
	if got := serve(t, opts(), r).Code; got != http.StatusOK {
		t.Fatalf("localhost: %d", got)
	}
}

func TestIsLoopback(t *testing.T) {
	for addr, want := range map[string]bool{
		"127.0.0.1:7460": true, "localhost:1": true, "[::1]:2": true,
		"0.0.0.0:7460": false, ":7460": false, "192.168.1.2:7460": false,
	} {
		if IsLoopback(addr) != want {
			t.Errorf("%s: want %v", addr, want)
		}
	}
}
