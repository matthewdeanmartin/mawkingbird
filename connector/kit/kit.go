// Package kit wraps a connector's handler with the HTTP rules every
// Mawkingbird connector follows: a pairing token, a CORS allowlist that
// includes the Private Network Access preflight, and a Host check.
//
// A connector written in another language implements the same rules by hand;
// PROTOCOL.md describes them.
package kit

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"net"
	"net/http"
	"strings"
)

// DefaultOrigins are the Mawkingbird web origins a connector allows unless
// configured otherwise: production and the local development server.
var DefaultOrigins = []string{"https://mawkingbird.com", "http://localhost:4200"}

// Options configures Wrap.
type Options struct {
	// Token is the pairing token. Every request except a CORS preflight must
	// carry `Authorization: Bearer <Token>`. Required.
	Token string
	// AllowedOrigins are browser origins allowed to call the connector, e.g.
	// "https://mawkingbird.com". Requests with no Origin header (Native, curl)
	// are allowed; the token still applies.
	AllowedOrigins []string
	// AllowedHosts are accepted Host header values, e.g. "127.0.0.1:7460".
	// Empty disables the check. Use LoopbackHosts to build the usual list.
	AllowedHosts []string
}

// LoopbackHosts returns the Host values a loopback server on port answers to.
func LoopbackHosts(port string) []string {
	return []string{"127.0.0.1:" + port, "localhost:" + port, "[::1]:" + port}
}

// NewToken returns a random 32-byte token, hex encoded.
func NewToken() string {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return hex.EncodeToString(b)
}

// Headers a Connect, gRPC-Web or gRPC client may send.
const allowHeaders = "Authorization, Content-Type, Connect-Protocol-Version, Connect-Timeout-Ms, " +
	"Grpc-Timeout, X-Grpc-Web, X-User-Agent"

const exposeHeaders = "Grpc-Status, Grpc-Message, Grpc-Status-Details-Bin"

// Wrap returns next guarded by the token, origin and host rules.
func Wrap(next http.Handler, opts Options) http.Handler {
	if opts.Token == "" {
		panic("kit.Wrap: Options.Token is required")
	}
	origins := make(map[string]bool, len(opts.AllowedOrigins))
	for _, o := range opts.AllowedOrigins {
		origins[strings.TrimRight(o, "/")] = true
	}
	hosts := make(map[string]bool, len(opts.AllowedHosts))
	for _, h := range opts.AllowedHosts {
		hosts[strings.ToLower(h)] = true
	}
	want := []byte("Bearer " + opts.Token)

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if len(hosts) > 0 && !hosts[strings.ToLower(r.Host)] {
			// A page that rebinds its own domain to 127.0.0.1 arrives with
			// its own name in Host.
			writeError(w, http.StatusForbidden, "permission_denied", "unknown host")
			return
		}
		origin := r.Header.Get("Origin")
		if origin != "" {
			if !origins[origin] {
				writeError(w, http.StatusForbidden, "permission_denied", "origin not allowed")
				return
			}
			h := w.Header()
			h.Set("Access-Control-Allow-Origin", origin)
			h.Add("Vary", "Origin")
			h.Set("Access-Control-Expose-Headers", exposeHeaders)
		}
		if r.Method == http.MethodOptions {
			h := w.Header()
			h.Set("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
			h.Set("Access-Control-Allow-Headers", allowHeaders)
			h.Set("Access-Control-Max-Age", "7200")
			if r.Header.Get("Access-Control-Request-Private-Network") == "true" {
				h.Set("Access-Control-Allow-Private-Network", "true")
			}
			w.WriteHeader(http.StatusNoContent)
			return
		}
		got := []byte(r.Header.Get("Authorization"))
		if subtle.ConstantTimeCompare(got, want) != 1 {
			writeError(w, http.StatusUnauthorized, "unauthenticated", "missing or wrong pairing token")
			return
		}
		next.ServeHTTP(w, r)
	})
}

// writeError writes a Connect unary error body.
func writeError(w http.ResponseWriter, status int, code, message string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(map[string]string{"code": code, "message": message})
}

// IsLoopback reports whether addr ("host:port") binds only to loopback.
func IsLoopback(addr string) bool {
	host, _, err := net.SplitHostPort(addr)
	if err != nil {
		return false
	}
	if host == "localhost" {
		return true
	}
	ip := net.ParseIP(host)
	return ip != nil && ip.IsLoopback()
}
