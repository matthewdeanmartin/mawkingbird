# C1 · Protocol, docs, example connector, conformance checker

## Work

1. `connector/` is a Go module (`github.com/matthewdeanmartin/mawkingbird/connector`) in the public repo. `proto/mawkingbird/connector/v1/connector.proto` defines `ConnectorService`: `GetInfo`, `GetTimeline`, `GetAccount`, `ListAccountPosts`, `GetPost`. No int64 fields (proto JSON encodes them as strings). Timestamps are RFC 3339 strings. Text is plain.
2. Generated Go code is committed under `gen/` so readers need no protobuf toolchain. `make connector-generate` regenerates with pinned tool versions through `go run`, so nothing is installed globally.
3. `examples/fakefeed`: a complete connector serving deterministic synthetic posts. It shows token auth, CORS with the Private Network Access preflight, the Host check, cursors and `unimplemented`.
4. `cmd/connector-check`: point it at a URL and token. It checks auth refusals, CORS for an allowed and a foreign origin, capability honesty, paging that terminates, and field validity. Exit 1 on failure.
5. `connector/README.md` (quick start) and `connector/PROTOCOL.md` (the contract in prose, with `curl` examples, for someone writing a connector in any language).
6. Make targets: `connector-test`, `connector-check`, `connector-example`, `connector-generate`.

## Exit

`go test ./...` passes, including a test that runs connector-check against the example in-process and a test that the UI fixture decodes strictly against the proto. `go vet` is clean.

## Implementation, 2026-12-18

- `connector/` Go module (Go 1.26 floor): `proto/…/connector.proto`, committed `gen/`, `kit/` (token, CORS with the Private Network Access preflight, Host check, loopback guard), `examples/fakefeed`, `check/` and `cmd/connector-check`, `README.md`, `PROTOCOL.md`.
- Root Makefile: `connector-test`, `connector-example`, `connector-check TOKEN=…`, `connector-generate`, `connector-lint`. buf and the plugins run through `go run` at pinned versions. The first `connector-generate` compiles buf, which takes about 15 minutes. After that it is cached.
- `check/fixture_test.go` decodes the UI fixture strictly against the proto, so a field renamed on one side breaks the Go tests.

Verified: `go vet`, `go test` (connector-check against the example in-process, a deliberately faulty connector is caught, cursor rejection), `buf lint`, and a live run with `make connector-example` plus `make connector-check`: 14 of 14 pass. The Go module is not in CI yet. Add a job when C3 touches the workflows.
