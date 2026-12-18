# C5 · Private Twitter connector: server and TwitterAPI.io backend

Repo: `mawkingbird_twitter` (private). Wipe its old contents first.

## Work

1. A Go module that imports the public `connector` module (local `replace` during development) and serves `ConnectorService` on `127.0.0.1`.
2. `config.toml`: port, pairing token, allowed origins, the accounts to follow, pacing, backend choice. Secrets (API key, session cookies) live in a separate ignored file.
3. A SQLite cache (`modernc.org/sqlite`, no cgo) of accounts and posts. A background poller refreshes followed accounts within a request budget. `GetTimeline` reads only the cache, so scrolling never spends.
4. `Backend` interface: `LookupAccount`, `AccountPosts(cursor)`, `Post`. TwitterAPI.io implementation ported from the deleted TS supplier (git history before C4), with its daily cap.
5. `make install-startup` / `uninstall-startup`: a Windows Task Scheduler logon task.

## Exit

Unit tests with recorded fixtures (no live calls), `connector-check` passes against the running server, and a manual live smoke run.
