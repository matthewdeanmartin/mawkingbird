// Command connector-check tests a running Mawkingbird connector.
//
//	go run ./cmd/connector-check -url http://127.0.0.1:7460 -token devtoken
//
// It exits 1 when any check fails. Warnings do not fail the run.
package main

import (
	"context"
	"flag"
	"fmt"
	"os"
	"time"

	"github.com/matthewdeanmartin/mawkingbird/connector/check"
)

func main() {
	url := flag.String("url", "http://127.0.0.1:7460", "connector base URL")
	token := flag.String("token", os.Getenv("CONNECTOR_TOKEN"), "pairing token (or set CONNECTOR_TOKEN)")
	origin := flag.String("origin", "https://mawkingbird.com", "a browser origin the connector should allow")
	pages := flag.Int("pages", 3, "timeline pages to walk")
	flag.Parse()
	if *token == "" {
		fmt.Fprintln(os.Stderr, "connector-check: -token or CONNECTOR_TOKEN is required")
		os.Exit(2)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
	defer cancel()
	report := check.Run(ctx, check.Config{BaseURL: *url, Token: *token, Origin: *origin, Pages: *pages})
	fmt.Print(report)
	if !report.OK() {
		fmt.Println(check.ErrFailed)
		os.Exit(1)
	}
	fmt.Println("connector check passed")
}
