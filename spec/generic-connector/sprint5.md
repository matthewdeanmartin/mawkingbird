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

## Implementation, 2026-12-18

`mawkingbird_twitter` was wiped (owner: nothing worth keeping) and rebuilt as a Go module. It is private and never redistributed.

- `cmd/twitter-connector`: `serve` (the protocol server plus the background poller), `token`, `refresh` (one run) and `status` (today's spend and each account's last fetch).
- `config.toml`: listen address (loopback is enforced), origins, backend, accounts, data dir and poll pacing (`every`, `account_every`, `gap`, `daily_limit`, default 200). `secrets.toml` is created on first run with a pairing token and holds the TwitterAPI.io key. Both files are gitignored.
- Cache: `modernc.org/sqlite`, no cgo. Accounts, posts as protocol JSON, per-account fetch state and a per-UTC-day request count. Keyset cursors keep pages stable as new posts arrive.
- `backend.Metered` charges every request against the daily limit, on-demand lookups included. A backend that reports itself not ready (for example, no key) spends nothing.
- TwitterAPI.io backend: `user/info`, `user/tweet_timeline` by id, and `tweets`. Retweets become `repost_of` and quotes become `quote`. Text gets t.co links expanded, media links dropped and HTML entities unescaped. Media uses the best MP4. Errors map to not found, credentials refused, out of credits and rate limit with Retry-After.
- Service: the timeline is cache only. An uncached account, account page or post is fetched once and cached.
- `make install-startup` / `uninstall-startup`: a Task Scheduler logon task running the windowless build (`-H=windowsgui`). Logs go to `data/logs/connector.log`.

Verified: `go vet` and `go test` pass. The tests cover config validation, store paging, handle moves, the daily reset, poller due and budget and rate-limit stops, and normalising the TwitterAPI.io responses recorded on 2026-07-31. An end-to-end test refreshes from a fake TwitterAPI.io, then passes `connector-check` with every read served from the cache. A smoke run of the built binary passed `connector-check`. With no key it made no requests and spent nothing. Not done: a live run with a real TwitterAPI.io key, and installing the logon task.
