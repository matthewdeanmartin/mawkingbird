# C6 · GraphQL/cookie backend from Nitter

Repo: `mawkingbird_twitter` (private). Source: `REFERENCE/nitter` at `145ca9e` (AGPL-3.0; private use only).

## Work

1. Sessions: `sessions.jsonl` in Nitter's format (`kind: cookie`, `auth_token`, `ct0`), from `auth.nim` and `experimental/parser/session.nim`. Per-endpoint rate-limit bookkeeping from the `x-rate-limit-*` headers.
2. Requests (`apiutils.nim`): browser-like headers, bearer selection, gzip, Cloudflare HTML detection, error codes (expired, bad token or locked ends the session; rate limited marks it limited), retries with delay.
3. `x-client-transaction-id` (`tid.nim`), optional. It reads the key pair file from local disk and never fetches it at runtime.
4. GraphQL query ids, `features` and field toggles live in `graphql.toml` so a breaking change at X is a config edit.
5. `UserByScreenName` and `UserTweets` with cursors. The timeline parser follows `parseGraphTimeline`: entries, conversation modules, pinned, the bottom cursor, retweets and quotes, media, note tweets.

## Exit

Parser tests against recorded responses, header and tid tests against known vectors, `connector-check` with each backend, and a manual live smoke run with a low budget.

## Implementation, 2026-12-18

`mawkingbird_twitter/internal/backend/graphql/` is translated from Nitter at `145ca9e`:

- `endpoints.go`: `consts.nim`'s query ids (UserByScreenName, UserWithProfileTweetsQueryV2, TweetResultByRestId), features, field toggles, both bearer tokens and the browser identity. All can be overridden from a TOML file without a rebuild.
- `session.go`: `auth.nim`. Reads `sessions.jsonl` (cookie kind, snake or camel case; OAuth guest sessions are skipped with a warning). Round-robin pool with per-operation `x-rate-limit-*` state, at most 2 requests at once per session, a one-hour bench on error 88, and dropping on 89, 239 or 326 and on 401 or 403.
- `tid.go`: `tid.nim`'s `genTid`, byte for byte. Pairs come from a local file and are never fetched. Without pairs it uses `bearerToken2`, as Nitter does with `disableTid`.
- `client.go`: `apiutils.nim`. Nitter's cookie-session headers, two attempts across sessions, 429 and Cloudflare detection, not-found codes (17, 34, 50, 63, 131, 144, 179, 421, 422), and HTTP 400 reported as stale endpoints. An optional raw-response recorder (`TWITTER_CONNECTOR_RECORD`, `make record`).
- `parse.go`: `parser.nim`. Users in both the legacy and the core/avatar/counts shapes. Tweets in both the `legacy` and the `details` (V2) shapes. Visibility wrappers, tombstones and unavailable tweets are dropped. Retweets come through `retweeted_status_result` or `repostedStatusResults`, quotes through three paths. Note tweets give the full long text. Text has `display_text_range` applied, t.co expanded, media links dropped and entities unescaped. Media covers legacy `extended_entities` and V2 `media_entities` with the best MP4. Link cards come from binding values. The timeline handles four instruction paths, tweet, profile-grid and conversation entries, module items, and the bottom cursor, and skips promoted and pinned entries.
- `config` `backend = "graphql"` uses it. A missing sessions file is not fatal: the backend reports itself not ready and spends nothing.

Verified: 10 tests. Both timeline shapes and the user shape, odd input without panics, the transaction id layout (the XOR undone and the hash checked), session file formats, client calls against a fake X, rotation past an error-88 session, dropping a refused session with no further requests, and 429 becoming a rate limit. A smoke run without sessions spent nothing.

The fixtures are built by hand from Nitter's parser, not recorded. Not done: a live run with a real session. When the owner runs one, `make record` captures real responses to replace the fixtures.
