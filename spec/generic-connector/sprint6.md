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
