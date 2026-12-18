# C3 · Native transport, profile, single post, help

## Work

1. mawkingbird_native: a `connector_call` command that accepts only a paired loopback origin (`127.0.0.1` or `localhost`, explicit port), only the five `ConnectorService` paths, POST with JSON, a body cap and a timeout. It never follows redirects. Load the native-transport skill. Update `native/` only by regenerating it.
2. `connector-client.ts` uses the Native command when running in Native, and `fetch` otherwise.
3. The profile route resolves `cx:` accounts through `GetAccount` and `ListAccountPosts`. Threads open a single post through `GetPost` when the connector advertises it. Otherwise "Open original".
4. An end-user help page in `docs/` (pairing, what a connector is, where to find the developer docs) and a `test_plans/` procedure.

## Exit

Rust unit tests for the origin, path and size checks. UI specs for the Native branch. Native build left to Actions.
