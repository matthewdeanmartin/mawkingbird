# C3 · Native transport, profile, single post, help

## Work

1. mawkingbird_native: a `connector_call` command that accepts only a paired loopback origin (`127.0.0.1` or `localhost`, explicit port), only the five `ConnectorService` paths, POST with JSON, a body cap and a timeout. It never follows redirects. Load the native-transport skill. Update `native/` only by regenerating it.
2. `connector-client.ts` uses the Native command when running in Native, and `fetch` otherwise.
3. The profile route resolves `cx:` accounts through `GetAccount` and `ListAccountPosts`. Threads open a single post through `GetPost` when the connector advertises it. Otherwise "Open original".
4. An end-user help page in `docs/` (pairing, what a connector is, where to find the developer docs) and a `test_plans/` procedure.

## Exit

Rust unit tests for the origin, path and size checks. UI specs for the Native branch. Native build left to Actions.

## Implementation, 2026-12-18

- mawkingbird_native: `src-tauri/src/local_connector.rs` adds `local_connector_call`: loopback base only (127.0.0.1, ::1 or localhost with a port, no path, query or credentials), the five `ConnectorService` methods, a JSON object body of at most 64 KiB, at most 8 MiB back, a 15 s timeout, no proxy and no redirects. Registered in `lib.rs`, `build.rs` and `capabilities/main.json`. Its tests cover the refusals. `cargo test --lib` passes, 145 tests.
- UI: `PLATFORM_LOCAL_CONNECTOR` is null on the web and forwards to Rust in Native. `callConnector` uses it when present and maps Rust failure kinds to the same failure classes. The `connector-generic` flag is no longer excluded in Native.
- Profiles (`cx:<key>:u:<id>`) load through `GetAccount` plus one page of `ListAccountPosts`. Threads (`cx:<key>:p:<id>`) load through `GetPost`. The adapter stamps `canOpenPost` and `canOpenAccount` on each post from the connector's capabilities, so cards only link where the connector can answer. The code is in `connections/connector/connector-post.ts`, loaded lazily.
- Help: `docs/connections/connectors.md` replaces the Twitter page. Manual plan: `test_plans/generic-connector.md`.
- CI: `.github/workflows/connector.yml` runs vet, tests and a generated-code freshness check when `connector/` or the UI fixture changes.

**Before pushing**, run `make deploy-source` in mawkingbird_native. `check:native-transport` reads the generated `native/` mirror, which lacks `local_connector_call` and still has `twitter_*` until then. Against the private host (`NATIVE_HOST_ROOT=../../mawkingbird_native`) the inventory matches. I did not run deploy-source myself because another session has uncommitted work in the private repo.
