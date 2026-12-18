// Command fakefeed is a complete Mawkingbird connector that serves synthetic
// posts. Copy it as the starting point for a connector to a real network.
//
//	go run ./examples/fakefeed -token devtoken
//
// Then pair it in Mawkingbird with http://127.0.0.1:7460 and the token.
package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"time"

	"github.com/matthewdeanmartin/mawkingbird/connector/gen/mawkingbird/connector/v1/connectorv1connect"
	"github.com/matthewdeanmartin/mawkingbird/connector/kit"
)

func main() {
	addr := flag.String("addr", "127.0.0.1:7460", "listen address; keep it on loopback")
	token := flag.String("token", "", "pairing token (default: a new random one, printed at startup)")
	origins := flag.String("origins", strings.Join(kit.DefaultOrigins, ","), "comma-separated browser origins allowed to call this connector")
	accounts := flag.Int("accounts", 5, "number of synthetic accounts")
	posts := flag.Int("posts", 120, "number of synthetic posts")
	flag.Parse()

	if !kit.IsLoopback(*addr) {
		log.Fatalf("refusing to listen on %s: a connector must listen on loopback only", *addr)
	}
	if *token == "" {
		*token = kit.NewToken()
	}
	_, port, _ := net.SplitHostPort(*addr)

	h, err := newHandler(*token, splitList(*origins), kit.LoopbackHosts(port), time.Now(), *accounts, *posts)
	if err != nil {
		log.Fatal(err)
	}
	srv := &http.Server{Addr: *addr, Handler: h, ReadHeaderTimeout: 5 * time.Second}

	fmt.Printf("fakefeed connector on http://%s\npairing token: %s\n", *addr, *token)
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt)
	defer stop()
	go func() {
		<-ctx.Done()
		shutdown, cancel := context.WithTimeout(context.Background(), 3*time.Second)
		defer cancel()
		_ = srv.Shutdown(shutdown)
	}()
	if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Fatal(err)
	}
}

func newHandler(token string, origins, hosts []string, now time.Time, accounts, posts int) (http.Handler, error) {
	if accounts < 1 || posts < 1 {
		return nil, errors.New("need at least one account and one post")
	}
	mux := http.NewServeMux()
	mux.Handle(connectorv1connect.NewConnectorServiceHandler(newFeed(now, accounts, posts)))
	return kit.Wrap(mux, kit.Options{Token: token, AllowedOrigins: origins, AllowedHosts: hosts}), nil
}

func splitList(s string) []string {
	var out []string
	for _, part := range strings.Split(s, ",") {
		if part = strings.TrimSpace(part); part != "" {
			out = append(out, part)
		}
	}
	return out
}
