# Mawkingbird connectors

Read posts from any network in Mawkingbird by running a small **connector** on your own computer. Mawkingbird ships the protocol and an example. It ships no connector for any specific network.

- [PROTOCOL.md](PROTOCOL.md) is the contract. Read it if you are writing a connector in any language.
- [examples/fakefeed](examples/fakefeed) is a complete connector in Go that serves synthetic posts. Copy it to start your own.
- [cmd/connector-check](cmd/connector-check) tests a running connector against the contract.

## Try the example

Requires Go 1.26 or later. From the repository root:

```bash
make connector-example          # prints the address and a pairing token
make connector-check TOKEN=...  # in another terminal
```

Then in the Mawkingbird web app open Settings → Connections → Connectors, pair `http://127.0.0.1:7460` with the token, and the Fakefeed posts appear in Home. The desktop app does not support connectors yet.

## Working on this module

| Command | Purpose |
| --- | --- |
| `make connector-test` | `go vet` and `go test` |
| `make connector-generate` | Regenerate `gen/` after editing the `.proto`. Tools run through `go run` at pinned versions |
| `make connector-lint` | Lint the `.proto` |

The generated code in `gen/` is committed, so building or copying the example needs no protobuf toolchain.
