# Removed tests

A test that disappears is explained here, in the change that removes it. The test
run fails otherwise. Nobody needs to audit lists: read the reasons in the diff.

**Removing tests is fine** when they were renamed, covered code that is gone, or were
badly conceived: pinning an implementation detail, duplicating another test, testing
nothing. It is not a way to make a failing run pass. Whoever removes a test also tells
the owner, with the reason, in their report. The run prints what to say.

```
- test: src/app/example.spec.ts :: Example opens the panel
  reason: renamed
  now: src/app/example.spec.ts :: Example opens the panel at once
  why: The delay is gone, so the name says when it opens.
```

- `test`: the identity as test-manifest.json has it, copied exactly.
- `reason`: `renamed`, `replaced` (the behavior changed on purpose), `moved` (to a
  library), `dead-code` or `poor-test`.
- `now`: the test that covers it today. Required for renamed, replaced and moved; repeat
  the line for several. It must run.
- `why`: a sentence. For `replaced`, what changed and who decided.

Do not edit test-manifest.json or lib-test-manifest.json. A green local run updates
them: new tests are accepted as they are, and explained removals leave. Commit the
result. CI checks without writing. Entries stay as history, newest first.

## 2026-12-18: Built-in Twitter removed (generic connector C4)

- test: src/app/connections/twitter/nitter.spec.ts :: the configured instance defaults when nothing is set
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/nitter.spec.ts :: the configured instance normalizes a pasted URL down to a host
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/nitter.spec.ts :: the configured instance restores the default when cleared
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/nitter.spec.ts :: the configured instance uses a chosen instance
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/nitter.spec.ts :: toNitterUrl drops Twitter’s query when the mirror rewrites the path
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/nitter.spec.ts :: toNitterUrl handles a missing URL
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/nitter.spec.ts :: toNitterUrl keeps Twitter’s own shape on a mirror that mirrors it
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/nitter.spec.ts :: toNitterUrl leaves a non-X link alone
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/nitter.spec.ts :: toNitterUrl preserves query and fragment where the path carries over
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/nitter.spec.ts :: toNitterUrl returns a malformed URL unchanged rather than throwing
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/nitter.spec.ts :: toNitterUrl rewrites a profile URL
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/nitter.spec.ts :: toNitterUrl rewrites the legacy and www hosts too: https://mobile.twitter.com/NASA/status/1
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/nitter.spec.ts :: toNitterUrl rewrites the legacy and www hosts too: https://twitter.com/NASA/status/1
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/nitter.spec.ts :: toNitterUrl rewrites the legacy and www hosts too: https://www.twitter.com/NASA/status/1
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/nitter.spec.ts :: toNitterUrl rewrites the legacy and www hosts too: https://www.x.com/NASA/status/1
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/nitter.spec.ts :: toNitterUrl spells a tweet the way the configured mirror spells it
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-api.spec.ts :: parseBalance adds paid and bonus credits, since either one buys requests
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-api.spec.ts :: parseBalance reads the measured live shape
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-api.spec.ts :: parseBalance returns null rather than inventing a zero balance
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-api.spec.ts :: parseBalance tolerates either field being absent
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-api.spec.ts :: stripAt accepts a handle however it was typed
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-api.spec.ts :: timelinePagesRemaining converts credits into the unit a reader can act on
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-api.spec.ts :: timelinePagesRemaining rounds down, so it never promises a refresh that cannot be afforded
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-cache.spec.ts :: TwitterCache does not throw when a write cannot be persisted
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-cache.spec.ts :: TwitterCache does not throw when evicting or clearing without storage
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-cache.spec.ts :: TwitterCache loads nothing rather than failing when storage is unavailable
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-cache.spec.ts :: TwitterCache reports no entries when storage is unavailable
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-cache.spec.ts :: TwitterCache retention drops entries past the retention window on load
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-cache.spec.ts :: TwitterCache retention keeps an entry that is stale but still within retention
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: looksCorsBlocked is true only for the opaque status 0
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: providerErrorInBody accepts a real success envelope
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: providerErrorInBody detects the real AllOrigins failure shape
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: providerErrorInBody ignores non-object bodies rather than throwing
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: providerErrorInBody maps a credit exhaustion message
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: providerErrorInBody maps a not-found message
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: providerErrorInBody treats a non-success status as a failure even with no error field
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError blames the data service when the 429 carries a provider message
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError blames the proxy for a 5xx on the proxy leg
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError blames the proxy on a bare proxied 429, and says nothing was spent
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError blames the proxy, by name, when the proxy leg dies
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError honours Retry-After on a 429
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError ignores an unparseable Retry-After rather than waiting NaN
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError maps HTTP 400 to BAD_REQUEST
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError maps HTTP 401 to INVALID_API_KEY
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError maps HTTP 402 to INSUFFICIENT_CREDITS
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError maps HTTP 404 to USER_NOT_FOUND
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError maps HTTP 408 to TIMEOUT
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError maps HTTP 429 to RATE_LIMITED
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError maps HTTP 500 to PROVIDER_UNAVAILABLE
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError maps HTTP 504 to TIMEOUT
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError mentions header-stripping on a proxied 401
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError names all three possibilities for a silent 403
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError passes an existing TwitterApiError through unchanged
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError prefers the body-level reason for an ambiguous 403
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError reads a throttling 403 as throttling, not as a missing key
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: toTwitterApiError reports a direct status 0 as needing a proxy, without guessing a cause
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: transient classification BAD_REQUEST is not retryable
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: transient classification INSUFFICIENT_CREDITS is not retryable
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: transient classification INVALID_API_KEY is not retryable
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: transient classification NETWORK_ERROR is retryable
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: transient classification PROVIDER_UNAVAILABLE is retryable
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: transient classification RATE_LIMITED is retryable
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: transient classification TIMEOUT is retryable
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-errors.spec.ts :: transient classification USER_NOT_FOUND is not retryable
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed cost estimates counts everything when forced
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed cost estimates counts only what would actually go to the network
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed evict forces the next read to refetch
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed persistence across reloads does not refetch a restored entry just because it is older than the TTL
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed persistence across reloads finds a restored post for the thread page
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed persistence across reloads lets an explicit refresh replace a restored entry
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed persistence across reloads says a restored copy is a saved one rather than passing it off as current
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed persistence across reloads serves restored posts without a request
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed persistence across reloads waits for the disk read before deciding to spend anything
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed persistence across reloads writes a successful fetch to the store
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed profile details are banked from fetches that happen anyway does not take the id from someone else post
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed profile details are banked from fetches that happen anyway records the numeric id off an authored post
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed refreshMany costs nothing for accounts already cached
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed refreshMany issues requests one at a time, not in parallel
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed refreshMany keeps going past one dead handle
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed refreshMany loads every account
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed refreshMany stops the batch on a rate limit rather than paying for certain failures
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed refreshMany stops when the daily limit is hit mid-batch
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed rotation picks the accounts most worth paying for does not reorder the array it was given
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed rotation picks the accounts most worth paying for never returns more than asked for, or more than exist
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed rotation picks the accounts most worth paying for puts never-fetched accounts first
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed rotation picks the accounts most worth paying for returns the stalest first
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed the cache exists to save money, not milliseconds does not re-bill a handle that just failed
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed the cache exists to save money, not milliseconds lets an explicit refresh retry a failed handle
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed the cache exists to save money, not milliseconds refetches once the entry is stale
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed the cache exists to save money, not milliseconds refetches when the user explicitly asks
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed the cache exists to save money, not milliseconds serves a second read without a request
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-feed.spec.ts :: TwitterFeed the cache exists to save money, not milliseconds serves stale content rather than nothing when a refresh fails
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-follows.spec.ts :: TwitterFollows caps at the provider followings page size, so a bulk import maps cleanly
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-follows.spec.ts :: TwitterFollows caps the list and says how to make room
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-follows.spec.ts :: TwitterFollows disables an account without forgetting it
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-follows.spec.ts :: TwitterFollows follows an account and persists it
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-follows.spec.ts :: TwitterFollows recordProfile banks the stable numeric id from a fetch that was happening anyway
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-follows.spec.ts :: TwitterFollows recordProfile does not write when nothing changed
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-follows.spec.ts :: TwitterFollows recordProfile ignores an account that is not followed
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-follows.spec.ts :: TwitterFollows recordProfile keeps the existing name when the update has none
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-follows.spec.ts :: TwitterFollows resolves a namespaced account id back to a follow
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-follows.spec.ts :: TwitterFollows storage robustness drops entries that are not follows
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-follows.spec.ts :: TwitterFollows storage robustness survives a corrupt blob
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-follows.spec.ts :: TwitterFollows storage robustness truncates a list longer than the cap
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-follows.spec.ts :: TwitterFollows treats handles case-insensitively, as X does
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-follows.spec.ts :: TwitterFollows unfollows regardless of the case typed
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: TwitterImport checks one account at a time rather than firing them together
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: TwitterImport excludes accounts silent longer than the cutoff
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: TwitterImport excludes never-posted and protected accounts for free
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: TwitterImport follows only the kept accounts, and counts duplicates honestly
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: TwitterImport keeps an account whose check failed rather than dropping it
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: TwitterImport lets a candidate be put back by hand
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: TwitterImport reports a failure instead of a half-built list
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: TwitterImport slows down when the service says so, instead of assuming a fixed pace
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: TwitterImport stops after the requested number of accounts
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: TwitterImport stops between accounts and keeps what was already decided
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: followPasted counts duplicates and junk separately from successes
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: followPasted does not blame a repeated handle on bad input
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: followPasted follows everything valid without spending a request
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: parseHandles accepts whatever separator the paste happened to use
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: parseHandles drops duplicates case-insensitively, keeping the first spelling
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: parseHandles ignores words that cannot be handles
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: parseHandles returns nothing for empty or whitespace input
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: parseHandles takes the handle out of a pasted profile link
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: toCandidate accepts userName too, since the API uses both spellings
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: toCandidate drops an entry with no id, which could never be checked or followed
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-import.spec.ts :: toCandidate reads the snake_case followings shape
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-pacer.spec.ts :: TwitterPacer backs off when the service refuses, and says so
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-pacer.spec.ts :: TwitterPacer caps an absurd Retry-After rather than stalling for an hour
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-pacer.spec.ts :: TwitterPacer does not snap straight back to full speed
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-pacer.spec.ts :: TwitterPacer eases back up after a clean streak
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-pacer.spec.ts :: TwitterPacer ignores failures that are not rate limits
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-pacer.spec.ts :: TwitterPacer never waits longer than the ceiling, however many refusals
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-pacer.spec.ts :: TwitterPacer obeys Retry-After over its own guess
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-pacer.spec.ts :: TwitterPacer reset forgets everything learned, for a fresh batch
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-pacer.spec.ts :: TwitterPacer starts fast rather than assuming the slowest plan
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-pacer.spec.ts :: TwitterPacer uses a remaining-quota header when one ever appears
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-provider.spec.ts :: TwitterProvider fetches at most the cold-start budget when nothing is saved
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-provider.spec.ts :: TwitterProvider is not linked without follows, however good the key is
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-provider.spec.ts :: TwitterProvider issues cold-start fetches one at a time
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-provider.spec.ts :: TwitterProvider keeps the feed when one followed account fails
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-provider.spec.ts :: TwitterProvider never refetches an account that has something saved, however old
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-provider.spec.ts :: TwitterProvider reports exhausted after one page, so the aggregator stops asking
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-provider.spec.ts :: TwitterProvider serves saved tweets without spending anything
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-provider.spec.ts :: TwitterProvider sorts the merged page newest first
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-provider.spec.ts :: TwitterProvider starts cold reads together when Mawkingbird can batch them
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-settings.spec.ts :: TwitterSettings applies a prefix for a Bearer-style source
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-settings.spec.ts :: TwitterSettings builds the auth header the source documents
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-settings.spec.ts :: TwitterSettings discards a source id it no longer ships
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-settings.spec.ts :: TwitterSettings is unusable until both a source and a key are present
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-settings.spec.ts :: TwitterSettings keeps keys per source so switching back is cheap
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-settings.spec.ts :: TwitterSettings never exposes the key through a public accessor
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-settings.spec.ts :: TwitterSettings persists across instances
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-settings.spec.ts :: TwitterSettings survives a corrupt config blob
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-settings.spec.ts :: TwitterSettings survives a corrupt key blob
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-settings.spec.ts :: TwitterSettings treats an empty key as a removal
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-settings.spec.ts :: direct reachability verdict is cleared by forget, so reconnecting re-tests
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-settings.spec.ts :: direct reachability verdict outlives a key rotation, being a fact about the service not the key
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-settings.spec.ts :: direct reachability verdict persists across instances
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-settings.spec.ts :: direct reachability verdict starts untested and records what the probe observed
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-settings.spec.ts :: twitter source catalog exposes every API host for the credential-host guard
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-settings.spec.ts :: twitter source catalog offers only sources with a working adapter
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-settings.spec.ts :: twitter source catalog records the auth header that forces the preflight
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: TwitterTransport HTTP 200 is not success passes a genuine success envelope through
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: TwitterTransport HTTP 200 is not success throws on an error body delivered under a 200
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: TwitterTransport probeDirect calls the API host with no proxy, so the user can watch it fail
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: TwitterTransport probeDirect reports false when the body carries an error under a 200
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: TwitterTransport probeDirect reports true if the service ever starts answering browsers
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: TwitterTransport refusing to spend money before it can succeed refuses when no key is stored, rather than firing a billable 401
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: TwitterTransport refusing to spend money before it can succeed reports that no proxy is configured, distinctly from missing consent
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: TwitterTransport refusing to spend money before it can succeed sends nothing at all when no proxy is configured
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: TwitterTransport refusing to spend money before it can succeed sends nothing when a proxy exists but consent has not been given
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: TwitterTransport retry policy does not retry a rejected key
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: TwitterTransport retry policy does not retry an out-of-credits response
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: TwitterTransport the daily spending limit counts a request at send time, not on success
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: TwitterTransport the daily spending limit counts the direct probe too
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: TwitterTransport the daily spending limit refuses without sending once the hard limit is reached
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: TwitterTransport the proxied request carries both credentials and never calls the API directly
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: TwitterTransport the proxied request encodes the target URL exactly once
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: TwitterTransport the proxied request refuses TwitterAPI.io through Mawkingbird without sending a request
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: buildUrl encodes advanced-search syntax once
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: buildUrl joins the path to the base URL
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: buildUrl keeps large numeric ids as strings
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-transport.spec.ts :: buildUrl omits empty and undefined parameters
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-usage.spec.ts :: TwitterUsage counts requests against both today and the running total
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-usage.spec.ts :: TwitterUsage limits clamps a soft limit above the hard one rather than storing nonsense
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-usage.spec.ts :: TwitterUsage limits keeps limits when the counters are reset
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-usage.spec.ts :: TwitterUsage limits lets the limits be raised
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-usage.spec.ts :: TwitterUsage limits refuses a whole fan-out that would not fit
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-usage.spec.ts :: TwitterUsage limits refuses a zero or negative limit
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-usage.spec.ts :: TwitterUsage limits refuses at the hard limit
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-usage.spec.ts :: TwitterUsage limits warns at the soft limit without blocking
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-usage.spec.ts :: TwitterUsage persists across instances
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-usage.spec.ts :: TwitterUsage records no information about what was requested
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-usage.spec.ts :: TwitterUsage starts at zero
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-usage.spec.ts :: TwitterUsage storage robustness ignores a blob missing its counters
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-usage.spec.ts :: TwitterUsage storage robustness survives a corrupt blob
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-usage.spec.ts :: TwitterUsage the daily boundary does not enforce yesterday exhausted limit into today
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-usage.spec.ts :: TwitterUsage the daily boundary rolls over at local midnight, keeping the lifetime total
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitter-usage.spec.ts :: TwitterUsage the daily boundary uses the local day, not UTC
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: identity guards are permissive about everything but identity accepts a profile with only a handle
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: identity guards are permissive about everything but identity rejects a numeric id, which would mean it had been through a JS number
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: identity guards are permissive about everything but identity rejects a profile with neither id nor handle
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: identity guards are permissive about everything but identity requires a post to have an id and an author
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: parsePostsResponse raises PROVIDER_CHANGED when tweets is missing
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: parsePostsResponse reads the batch endpoint shape, which nests differently again
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: parsePostsResponse returns an empty list for a post that no longer exists
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: parseTimelineResponse accepts tweets at the top level, as tweet/replies sends them
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: parseTimelineResponse drops one malformed post instead of failing the page
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: parseTimelineResponse handles an empty replies list
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: parseTimelineResponse handles an empty timeline as an empty page, not an error
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: parseTimelineResponse raises PROVIDER_CHANGED when tweets is not an array
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: parseTimelineResponse reads pagination from the top level, not from data
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: parseTimelineResponse returns every valid post
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: parseTimelineResponse treats an empty cursor as no more pages
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: parseUserResponse accepts the captured live response
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: parseUserResponse does not put the response body into the error
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: parseUserResponse names the missing field so a bug report is actionable
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: parseUserResponse raises PROVIDER_CHANGED, not a TypeError, when data is gone
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/guards.spec.ts :: parseUserResponse rejects a non-object body
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: id namespacing cannot collide with a Mastodon id
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: media maps a photo to an image attachment with its alt text
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: media maps an animated gif to gifv
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: media picks the highest-bitrate mp4, not the HLS playlist
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: normalizeTimestamp parses the ISO format profiles use, microseconds and all
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: normalizeTimestamp parses the legacy format posts use
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: normalizeTimestamp returns null rather than substituting now
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: renderContent does not mangle text containing emoji
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: renderContent drops the trailing media link, which duplicates the attachment
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: renderContent escapes HTML in post text
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: renderContent expands a t.co link to its real destination
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: renderContent leaves an email address alone rather than reading @domain as a mention
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: renderContent links #hashtags
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: renderContent links @mentions to x.com
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: renderContent renders blank lines as paragraphs and single ones as breaks
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: retweets become reblogs does not duplicate the text as "RT @user: ..."
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: retweets become reblogs nests the original post as reblog
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: retweets become reblogs stops recursing at depth 2
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: the captured fixture still covers what these tests need has the variants the suite depends on
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: toAccount expands the t.co website link rather than showing the shortener
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: toAccount namespaces the id and marks the domain in acct
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: toAccount preserves the verification type, not just a blue tick
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: toAccount reads the field names the API actually uses
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: toAccount survives a profile with nothing but a handle
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: toStatus builds a permalink when the provider sends neither url field
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: toStatus keeps ids as strings, never numbers
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: toStatus leaves an unreadable date unreadable rather than forging epoch
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: toStatus prefers the provider url when it sends one
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: toStatus reports no interaction state, because there is no signed-in X user
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/connections/twitter/twitterapi-io/normalizers.spec.ts :: toStatus tags the provider so cards can gate interactions
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/settings/connections/twitter/connection-twitter.spec.ts :: ConnectionTwitter declining consent explains that the connector simply cannot work without it
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/settings/connections/twitter/connection-twitter.spec.ts :: ConnectionTwitter disconnect removes the key and any proxy consent
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/settings/connections/twitter/connection-twitter.spec.ts :: ConnectionTwitter honesty about what this connector is explains that following here is local and not a follow on Twitter
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/settings/connections/twitter/connection-twitter.spec.ts :: ConnectionTwitter honesty about what this connector is says up front that it is read-only and needs a key and a proxy
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/settings/connections/twitter/connection-twitter.spec.ts :: ConnectionTwitter honesty about what this connector is states the cost of pressing Test before it is pressed
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/settings/connections/twitter/connection-twitter.spec.ts :: ConnectionTwitter the proxy section says the connector will not work when no proxy is configured
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/settings/connections/twitter/connection-twitter.spec.ts :: ConnectionTwitter the proxy section surfaces a proxy domain-registration requirement as a setup step
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/settings/connections/twitter/connection-twitter.spec.ts :: ConnectionTwitter the saved-key note separates the retention date from the sentence before it
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/settings/connections/twitter/connection-twitter.spec.ts :: ConnectionTwitter the setup checklist asks for a proxy once the direct attempt has been seen to fail
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/settings/connections/twitter/connection-twitter.spec.ts :: ConnectionTwitter the setup checklist asks for a test once a key exists
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/settings/connections/twitter/connection-twitter.spec.ts :: ConnectionTwitter the setup checklist asks for consent once a usable proxy is configured
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/settings/connections/twitter/connection-twitter.spec.ts :: ConnectionTwitter the setup checklist starts by asking for a key
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/settings/connections/twitter/connection-twitter.spec.ts :: ConnectionTwitter the setup checklist warns when the chosen proxy cannot carry a key
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/settings/connections/twitter/connection-twitter.spec.ts :: ConnectionTwitter uses shared standalone actions while leaving the specialized provider picker separate
  reason: dead-code
  why: Built-in Twitter reading (TwitterAPI.io supplier, settings, follows, cache, Nitter links) was removed in favour of local connectors, owner decision 2026-12-18 (spec/generic-connector/sprint4.md).

- test: src/app/accounts/profile/profile.spec.ts :: self profile local actions uses the same header Back control for isTwitter, including loading and failure
  reason: renamed
  now: src/app/accounts/profile/profile.spec.ts :: self profile local actions uses the same header Back control for isConnector, including loading and failure
  why: Connector accounts took over the read-only foreign profile that Twitter used.

- test: src/app/connections/proxy-consent-store.spec.ts :: ShortenerProxyConsent facade revokeAll leaves the Twitter data consent alone
  reason: renamed
  now: src/app/connections/proxy-consent-store.spec.ts :: ShortenerProxyConsent facade revokeAll leaves other connectors' consent alone
  why: The Twitter consent subject is gone; Mataroa is the other subject now.

- test: src/app/connections/vault/vault-cross-device.spec.ts :: connection vault across devices lets a local Twitter connection fill an empty encrypted copy
  reason: replaced
  now: src/app/connections/vault/vault-cross-device.spec.ts :: connection vault across devices lets a local link shortener connection fill an empty encrypted copy
  why: Same keyed-map vault behaviour, exercised through the link shortener now that the Twitter key is retired (owner, 2026-12-18).

- test: src/app/connections/vault/vault-manifest.spec.ts :: the manifest is pinned to the registry vaults the eleven live credentials
  reason: renamed
  now: src/app/connections/vault/vault-manifest.spec.ts :: the manifest is pinned to the registry vaults the ten live credentials
  why: The Twitter key left the vault with built-in Twitter reading.

- test: src/app/design-system/consent-adoption.spec.ts :: Consent dialog adoption preserves disclosure and explicit consent for {"twitter":true,"own":false,"credential":true}
  reason: dead-code
  why: The Twitter consent dialog was deleted with built-in Twitter reading.

- test: src/app/design-system/consent-adoption.spec.ts :: Consent dialog adoption preserves disclosure and explicit consent for {"twitter":true,"own":true,"credential":true}
  reason: dead-code
  why: The Twitter consent dialog was deleted with built-in Twitter reading.

- test: src/app/feeds/lists/lists.spec.ts :: Lists hides Twitter with a shared key but no follows for this account
  reason: dead-code
  why: The Twitter accounts section of Feeds was removed with built-in Twitter reading.

- test: src/app/feeds/lists/lists.spec.ts :: Lists hides unconfigured Twitter and Bluesky categories even with saved Twitter follows
  reason: renamed
  now: src/app/feeds/lists/lists.spec.ts :: Lists hides unconfigured Bluesky categories
  why: Only the Bluesky half still exists.

- test: src/app/feeds/lists/lists.spec.ts :: Lists keeps Twitter accounts off the tags-only route
  reason: dead-code
  why: The Twitter accounts section of Feeds was removed with built-in Twitter reading.

- test: src/app/posts/copy-link/deep-link-page.spec.ts :: DeepLinkPage opens tweets and Twitter accounts by their global ids
  reason: replaced
  now: src/app/posts/copy-link/deep-link-page.spec.ts :: DeepLinkPage offers old Twitter links their original on x.com
  why: Old /twitter/ links now offer the post on x.com, since the app no longer reads Twitter (owner, 2026-12-18).

- test: src/app/posts/copy-link/deep-links.spec.ts :: deep links mirrors twitter.com for tweets and accounts
  reason: replaced
  now: src/app/posts/copy-link/deep-links.spec.ts :: deep links offers no link for connector posts and accounts, which only this browser can open
  why: The app no longer creates Twitter deep links; connector ids are local to one browser.

- test: src/app/posts/copy-link/shared-deep-link-journeys.spec.ts :: shared deep links opened in a fresh browser keeps a copied Twitter post link on its destination instead of Home
  reason: renamed
  now: src/app/posts/copy-link/shared-deep-link-journeys.spec.ts :: shared deep links opened in a fresh browser keeps a copied old Twitter post link on its destination instead of Home
  why: Twitter links are no longer generated, so the case is a literal old link.

- test: src/app/posts/copy-link/shared-deep-link-journeys.spec.ts :: shared deep links opened in a fresh browser keeps a copied Twitter profile link on its destination instead of Home
  reason: renamed
  now: src/app/posts/copy-link/shared-deep-link-journeys.spec.ts :: shared deep links opened in a fresh browser keeps a copied old Twitter profile link on its destination instead of Home
  why: Twitter links are no longer generated, so the case is a literal old link.

- test: src/app/posts/status-card/status-card.spec.ts :: StatusCard offers AI translation on a tweet, since the server cannot translate it
  reason: renamed
  now: src/app/posts/status-card/status-card.spec.ts :: StatusCard offers AI translation on a connector post, since the server cannot translate it
  why: Connector posts are the client-side-only provider now.

- test: src/app/posts/status-card/status-card.spec.ts :: StatusCard toggleBookmark: keeps a tweet local instead of 404ing the home server
  reason: renamed
  now: src/app/posts/status-card/status-card.spec.ts :: StatusCard toggleBookmark: keeps a connector post local instead of 404ing the home server
  why: Connector posts are the client-side-only provider now.

- test: src/app/reading/read/reader-core/reader-core.spec.ts :: ReaderCore paging a post chain names the configured Twitter mirror rather than calling Sotwe Nitter
  reason: replaced
  now: src/app/reading/read/reader-core/reader-core.spec.ts :: ReaderCore paging a post chain links a connector post to its original site unchanged
  why: Links are no longer rewritten to a Nitter mirror; x.com stays x.com (owner, 2026-12-18).

- test: src/app/reading/read/thread-loader.spec.ts :: ThreadLoader refreshing replies never polls Twitter, whose replies are paid per request
  reason: renamed
  now: src/app/reading/read/thread-loader.spec.ts :: ThreadLoader refreshing replies never polls a connector thread, which has no replies to fetch
  why: Connector threads took over the single-post thread that Twitter used.

- test: src/app/reading/thread/thread.spec.ts :: Thread does not offer "open in chat" for an account that exists only on Twitter
  reason: renamed
  now: src/app/reading/thread/thread.spec.ts :: Thread does not offer "open in chat" for an account that exists only behind a connector
  why: Connector accounts are the foreign-only accounts now.

## 2026-12-18: Standalone fixture cleanup

- test: sample the running Home client in Chromium
  reason: dead-code
  why: This standalone Playwright measurement collected a performance baseline for a deleted fixture harness.

## 2026-11-29: Existing locale test identities

- test: src/app/app.routes.spec.ts :: application routes gives every translated language an index at its folder, in that language
  reason: replaced
  now: src/app/app.routes.spec.ts :: application routes loads each registered tools index at its language folder
  why: The current route model distinguishes registered tools indexes from translated tool paths. The replacement checks each registered index's folder, language and lazy component; the adjacent tool-page test covers translated pages. This audit records the committed contract without changing routes or assertions.

- test: src/app/i18n/i18n.config.spec.ts :: Runtime translation URLs recognizes an explicitly pinned Hindi page without promoting Hindi in production
  reason: replaced
  now: src/app/i18n/i18n.config.spec.ts :: Runtime translation URLs makes Hindi available to both pinned pages and the production interface
  why: Hindi is already supported in production; the existing replacement checks availability and browser-language negotiation instead of the obsolete preview-only expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: TranslocoLocaleSync switches Arabic direction live and respects a public page language
  reason: renamed
  now: src/app/i18n/locale.spec.ts :: TranslocoLocaleSync switches ar direction live and respects a public page language
  why: The same RTL and pinned-page assertions now run parametrically for Arabic, Persian, Hebrew and Urdu; Arabic remains covered as ar.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers ar-EG for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers ar-EG on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers ar-SA for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers ar-SA on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers cs-CZ for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers cs-CZ on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers da-DK for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers da-DK on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers el-GR for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers el-GR on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers et-EE for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers et-EE on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers fi-FI for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers fi-FI on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers fil-PH for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers fil-PH on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers hu-HU for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers hu-HU on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers lt-LT for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers lt-LT on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers lv-LV for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers lv-LV on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers nb-NO for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers nb-NO on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers no-NO for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers no-NO on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers ro-RO for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers ro-RO on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers th-TH for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers th-TH on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers tl-PH for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers tl-PH on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/language/status-language.spec.ts :: reader language assessment covers every production and canary locale
  reason: replaced
  now: src/app/language/status-language.spec.ts :: reader language assessment identifies sample prose for every production and canary locale
  why: The existing test checks a corpus sample and successful language detection for each shipped/review locale, strengthening the former coverage check. This audit changes no language assertions.

## 2026-11-29: Urdu support audit

- test: src/lib/language-detection/language-analysis.spec.ts :: language analysis and explanations diagnoses unsupported writing: یہ اردو زبان کا متن ہے
  reason: replaced
  now: src/lib/language-detection/language-analysis.spec.ts :: language analysis and explanations explains established 'ur' prose: 'یہ اردو زبان کا متن ہے'
  why: The current detector and corpus support Urdu; this audit records the existing affirmative Urdu coverage in place of the obsolete unsupported-language case. No assertions were removed or weakened in this integration.
- test: src/lib/language-detection/language-detect-adversarial.spec.ts :: conservative language detection 'und': 'یہ اردو زبان کا متن ہے'
  reason: replaced
  now: src/lib/language-detection/language-detect-adversarial.spec.ts :: conservative language detection 'ur': 'یہ اردو زبان کا متن ہے'
  why: The corpus now expects Urdu rather than unknown for this text; the same adversarial test still runs and verifies the supported language. No assertions were removed or weakened in this integration.

## 2026-11-29: Apps menu label

- test: src/app/shell/shell.spec.ts :: Shell app-mode nav the switcher offers RSS from Mastodon and Mastodon from elsewhere
  reason: renamed
  now: src/app/shell/shell.spec.ts :: Shell app-mode nav the switcher is labelled Apps in every app mode
  why: The owner requested Apps as the menu label; the same mode-switching scenario checks the new label.

## 2026-11-27: Post ••• menu budget 11, Build filter for post, Private like by mode

- test: src/app/accounts/profile/menu-budget.spec.ts :: profile ••• menu budget stays within 10 options: someone you don't follow
  reason: renamed
  now: src/app/accounts/profile/menu-budget.spec.ts :: profile ••• menu budget stays within 11 options: someone you don't follow
  why: The owner raised the ••• menu budget from 10 to 11 options (2026-11-27); the count is in the test name.
- test: src/app/accounts/profile/menu-budget.spec.ts :: profile ••• menu budget stays within 10 options: someone you follow who follows you
  reason: renamed
  now: src/app/accounts/profile/menu-budget.spec.ts :: profile ••• menu budget stays within 11 options: someone you follow who follows you
  why: The owner raised the ••• menu budget from 10 to 11 options (2026-11-27); the count is in the test name.
- test: src/app/accounts/profile/menu-budget.spec.ts :: profile ••• menu budget stays within 10 options: your own profile
  reason: renamed
  now: src/app/accounts/profile/menu-budget.spec.ts :: profile ••• menu budget stays within 11 options: your own profile
  why: The owner raised the ••• menu budget from 10 to 11 options (2026-11-27); the count is in the test name.
- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 10 options: someone else's post
  reason: renamed
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options: someone else's post
  why: The owner raised the ••• menu budget from 10 to 11 options (2026-11-27); the count is in the test name.
- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 10 options: someone else's post with a recording
  reason: renamed
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options: someone else's post with a recording
  why: The owner raised the ••• menu budget from 10 to 11 options (2026-11-27); the count is in the test name.
- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 10 options: your own post
  reason: renamed
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options: your own post
  why: The owner raised the ••• menu budget from 10 to 11 options (2026-11-27); the count is in the test name.
- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 10 options: your own post with a recording
  reason: renamed
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options: your own post with a recording
  why: The owner raised the ••• menu budget from 10 to 11 options (2026-11-27); the count is in the test name.
- test: src/app/moderation/tag-filter-dialog/tag-mute-menu.spec.ts :: TagMuteMenu offers a single Mute tags row however many tags the post has
  reason: replaced
  now: src/app/moderation/tag-filter-dialog/post-filter-menu.spec.ts :: PostFilterMenu offers a single Build filter row however many tags the post has
  why: The owner asked (2026-11-27) to merge Mute tags and Filter this post into one Build filter for post row with Simple and Advanced modes.
- test: src/app/moderation/tag-filter-dialog/tag-mute-menu.spec.ts :: TagMuteMenu hands the picker each valid tag once, ignoring case
  reason: renamed
  now: src/app/moderation/tag-filter-dialog/post-filter-menu.spec.ts :: PostFilterMenu hands the Simple picker each valid tag once, ignoring case
  why: The tag picker is now the Simple mode of the merged filter row.
- test: src/app/posts/status-card/status-card.spec.ts :: StatusCard keeps private likes in the post menu and out of the toolbar with PA both off and on
  reason: replaced
  now: src/app/posts/status-card/status-card.spec.ts :: StatusCard puts Private like in the post menu in Pseudonymity mode and in More tools otherwise
  why: The owner asked (2026-11-27) for Private like in the ••• menu only in Pseudonymity mode, and in More tools otherwise.

## 2026-11-27: Video search sides, Bookmarks tabs, Watch header

- test: src/app/reading/bookmarks/bookmarks.spec.ts :: Bookmarks switches views with a toolbar, not a row of tabs
  reason: replaced
  now: src/app/reading/bookmarks/bookmarks.spec.ts :: Bookmarks switches sections with the underline tab strip, like All | By author below
  why: The owner asked (2026-11-27) for Bookmarks · Likes · History · Read Later to use the same tab strip as the views under it; toolbars are for actions inside a section.
- test: src/app/reading/videos/video-search-page.spec.ts :: VideoSearchPage searches fediverse posts from ?q= and points to the app for YouTube search
  reason: replaced
  now: src/app/reading/videos/video-search-page.spec.ts :: VideoSearchPage shows fediverse results alone, with a way to the YouTube ones
  now: src/app/reading/videos/video-search-page.spec.ts :: VideoSearchPage gives the YouTube side to the app on the web, saying so where the results go
  why: The owner asked (2026-11-27) for two search boxes and one result set at a time, so YouTube results are no longer stacked below the fold under the posts.
- test: src/app/reading/watch/watch.spec.ts :: Watch post access and reveal gates holds the full viewport while open and releases the app chrome on leaving
  reason: replaced
  now: src/app/reading/watch/watch.spec.ts :: Watch post access and reveal gates hides the rails while open, keeps the header and its menu, and lets go on leaving
  why: The owner asked (2026-11-27) for Watch to show its video app's top menu.

## 2026-11-27: YouTube and Fedi Video apps; watch-party replies

- test: src/app/platform/build/app-mode.spec.ts :: modeForUrl puts Watch in Video, wherever it was opened from
  reason: renamed
  now: src/app/platform/build/app-mode.spec.ts :: modeForUrl puts Watch in a video app, wherever it was opened from
  why: Video is now two apps, YouTube and Fedi Video.
- test: src/app/shell/mode-nav.spec.ts :: MODE_NAV marks exactly one Video tab current
  reason: renamed
  now: src/app/shell/mode-nav.spec.ts :: MODE_NAV marks exactly one YouTube tab current
  now: src/app/shell/mode-nav.spec.ts :: MODE_NAV marks exactly one Fedi Video tab current, sharing Search with YouTube
  why: Video's tabs are split between the two apps.
- test: src/app/shell/shell.spec.ts :: Shell app-mode nav adds Watch parties to the ... menu and drops Manage RSS feeds and Drafts
  reason: replaced
  now: src/app/shell/shell.spec.ts :: Shell app-mode nav leaves Videos, Watch parties, Manage RSS feeds and Drafts out of the ... menu
  why: The owner asked (2026-11-27) for Videos and Watch parties to leave the … menu; they are the YouTube and Fedi Video apps in the switcher.
- test: src/app/reading/watch/party-conversation.spec.ts :: Temporary party conversations chat room controls posts chat publicly with the show hashtag, and as a reply when replies are shown
  reason: replaced
  now: src/app/reading/watch/party-conversation.spec.ts :: Temporary party conversations chat room controls replies unlisted without the tag, and posts hashtag chat publicly with it
  why: The owner decided (2026-11-27) that party replies stay unlisted and untagged, since the post they answer gives the context.

## 2026-11-27: The sidebar panel follows pages by message, with actions on empty tabs

- test: src/app/shell/page-panel/page-panel.spec.ts :: PagePanel asks for a web page when given none, and makes no request
  reason: replaced
  now: src/app/shell/page-panel/page-panel.spec.ts :: PagePanel offers actions, not a sentence, beside a tab with no web page
  why: The owner asked (2026-11-27) for actions instead of the "Open a web page" sentence.

- test: src/app/shell/page-panel/page-panel.spec.ts :: PagePanel reads the page from the #fragment, which never reaches the server
  reason: replaced
  now: src/app/shell/page-panel/page-panel.spec.ts :: PagePanel in the Firefox extension sidebar follows each page in place, searching once per page
  why: GitHub Pages' 404 redirect turns the #fragment into ?spa=, so it did reach the server; the sidebar now sends the page by postMessage (owner approved 2026-11-27).

## 2026-11-27: Cancelling a shared post discards it

- test: src/app/shell/app-install/app-install.spec.ts :: ShareTarget closed unsent, hands what was in the box to Home so nothing is lost
  reason: replaced
  now: src/app/shell/app-install/app-install.spec.ts :: ShareTarget cancel discards the shared post, leaving Home's composer empty
  why: The owner decided (2026-11-27) that cancel means cancel; autosave is only for an accidental browser close.

## 2026-11-26: Shared pages open the composer in a dialog

- test: src/app/shell/app-install/app-install.spec.ts :: ShareTarget parks the shared link in an unsent post and goes Home without posting
  reason: replaced
  now: src/app/shell/app-install/app-install.spec.ts :: ShareTarget opens the shared text in a composer dialog, focused at the top, without posting
  now: src/app/shell/app-install/app-install.spec.ts :: ShareTarget closed unsent, hands what was in the box to Home so nothing is lost
  why: The owner asked (2026-11-26) for a shared page to open a focused composer dialog instead of Home's composer wherever Home was scrolled; closing unsent still parks the text in Home.

## 2026-11-26: Posts about a link searches when the link isn't trending

- test: src/app/feeds/link-timeline/link-timeline.spec.ts :: LinkTimeline explains a link the server is not trending instead of showing an error
  reason: replaced
  now: src/app/feeds/link-timeline/link-timeline.spec.ts :: LinkTimeline explains a link nobody found and offers a search for the site
  now: src/app/feeds/link-timeline/link-timeline.spec.ts :: LinkTimeline falls back to searching for the link when it is not trending
  why: A not-trending 404 now falls back to post search (owner request, 2026-11-26); the sentence shows only when search also finds nothing.

## 2026-11-26: Video Subscriptions are YouTube only

- test: src/app/reading/videos/video-items.spec.ts :: mergeFollowedPosts adds who shared an upload, and posts about other videos as their own items
  reason: dead-code
  why: The owner made Video's Subscriptions YouTube only (2026-11-26); fediverse video posts are the Posts tab's, so the merge that folded them in was removed.

- test: src/app/reading/videos/video-items.spec.ts :: mergeFollowedPosts reads a boost as the booster sharing the boosted video
  reason: dead-code
  why: Same removal: no fediverse posts are merged into Subscriptions any more.

- test: src/app/reading/videos/video-items.spec.ts :: mergeFollowedPosts marks Shorts from the feed
  reason: renamed
  now: src/app/reading/videos/video-items.spec.ts :: feedVideos marks Shorts from the feed
  why: It tests feedVideos, not the merge; it moved to a describe named for what it tests.

## 2026-11-26: Inbox views

- test: src/app/feeds/notifications/notifications.spec.ts :: Notifications collapses every like and boost into one row, with +N since the inbox was last read
  reason: replaced
  now: src/app/feeds/notifications/notifications.spec.ts :: Notifications shows likes and boosts in Stats post by post, with faces and +N since last read
  why: The owner split the Inbox into Conversations | Stats | Who | Stream (2026-11-26); likes and boosts are their own always-open Stats view with faces instead of one collapsed row.

## 2026-11-26: legacy starter kits and /follow/ retired

- test: src/app/discovery/starter-collection.spec.ts :: STARTER_COLLECTION ships ten themed kits whose account ids came from their home instances
  reason: replaced
  now: src/app/discovery/starter-collection.spec.ts :: STARTER_COLLECTION ships the Universal kit as the only one outside the catalogue
  why: The owner retired the ten hand-picked legacy kits (2026-11-26); the catalogue from mawkingbird_starters replaces them.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages describes a kit as an ordered list of only the people its page shows
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages keeps search descriptions within the snippet length
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages leaves out an account that has not consented to search listing: { discoverable: false }
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages leaves out an account that has not consented to search listing: { discoverable: null }
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages leaves out an account that has not consented to search listing: { discoverable: undefined }
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages leaves out an account that has not consented to search listing: { indexable: false }
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages leaves out an account that has not consented to search listing: { noindex: true }
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages lists an account that is discoverable and has not opted out of indexing
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages omits opted-out people from a published kit
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages publishes every bundled kit today, each with only consenting people
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages publishes no page for a kit that consent filtering leaves too small
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages turns profile HTML into a short plain-text bio
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

## 2026-11-26: Even more and a locked … menu

- test: src/app/shell/shell.spec.ts :: Shell account switching opens onboarding from the More menu and closes the menu
  reason: replaced
  now: src/app/shell/shell.spec.ts :: Shell account switching opens Even more from the … menu, closing the menu, and onboarding from there
  why: The owner moved Onboarding, Screen share and Observability out of the … menu into the Even more dialog (spec/sprint/explore-2026-11.md, Sprint 5); the test follows Onboarding there.

## 2026-11-25: podcast pages speak German

- test: src/app/public-pages/podcasts/podcast-pages.spec.ts :: Podcast pages routes the hub and every kit, each indexable
  reason: renamed
  now: src/app/public-pages/podcasts/podcast-pages.spec.ts :: Podcast pages routes every hub and topic, each indexable in its language
  why: There are two hubs now, and the test also checks each route's language and alternates.

- test: src/app/public-pages/podcasts/podcast-pages.spec.ts :: Podcast pages lists every kit on the hub, and every show on its kit, with room for search results
  reason: renamed
  now: src/app/public-pages/podcasts/podcast-pages.spec.ts :: Podcast pages lists every topic on its hub, and every show on its topic, with room for search results
  why: Same checks, run for each language instead of English alone.

- test: src/app/public-pages/podcasts/podcast-pages.spec.ts :: Podcast pages links every topic from the hub
  reason: renamed
  now: src/app/public-pages/podcasts/podcast-pages.spec.ts :: Podcast pages links every topic from the hub, and the YouTubers in its language
  why: The hub's footer link now depends on the language, so the test covers it too.

## Accepted before this check existed (2026-11-25)

Traced by hand when the manifest was refreshed: 23 tests removed by changes from
2026-11-21 to 2026-11-24. Listed in prose, because the manifest no longer has them.

- Renamed or rewritten with the behavior (8): the Watch queue entry, Watch's channel and
  creator links, share destinations, the repost and quote events of StatusCard, where a
  thread puts a new reply, the photo viewer's load-more arrow, and the diagnostics Back link.
- Chinese locales (7): `zh`, `zh-CN` and kin now select Simplified; `zh-Latn-TW` and
  nonsense fall back to English. The old tests said only "not Traditional".
- Profile archive paging (3): removed with the feature when Native profiles became live.
- Reply-guy thread walking (2): replaced by the owner's definition of 2026-11-21.
- Listen and Watch refusing another server's post (2): they open it now. Links with
  credentials, and non-https servers, are still refused.
- Search's media-only query (1): Mastodon refuses it, so Home is scanned instead.

## 2026-11-25: Mastodon content-warning guide

- test: src/app/moderation/mastodon-content-warnings/mastodon-content-warnings.spec.ts :: MastodonContentWarnings signed in, shows the switches instead of the pitch
  reason: replaced
  now: src/app/moderation/mastodon-content-warnings/mastodon-content-warnings.spec.ts :: MastodonContentWarnings signed in, keeps the Mastodon guide before the optional client switches
  why: The owner requested that sign-in keep the Mastodon website instructions first, with Mawkingbird controls explicitly optional below them.

- test: src/app/accounts/sign-in/login-bluesky/login-bluesky.spec.ts :: LoginBluesky sends an already signed-in visitor to Home
  reason: replaced
  now: src/app/accounts/sign-in/login-bluesky/login-bluesky.spec.ts :: LoginBluesky sends an already signed-in Bluesky visitor to Home
  why: Only a Bluesky identity satisfies an explicit Bluesky sign-in request. Mastodon and Anonymous visitors now get the form, with separate regression tests preserving their current identity until they choose to sign in.

## 2026-11-26: Native picture uploads

- test: src/app/platform/http/native-public-http.spec.ts :: says plainly that file uploads are not supported, and sends nothing
  reason: replaced
  now: src/app/platform/http/native-public-http.spec.ts :: explains unsupported video uploads and sends nothing
  why: Picture uploads are now supported. The refusal check remains for unsupported video; a new test verifies picture bytes and alt text use the dedicated authenticated command.

## 2026-11-26: reconcile previously committed Watch mode coverage

- test: src/app/platform/build/app-mode.spec.ts :: modeForUrl /watch keeps the current mode
  reason: replaced
  now: src/app/platform/build/app-mode.spec.ts :: modeForUrl puts Watch in Video, wherever it was opened from
  why: Commit 9a272b53f4 intentionally made Watch enter Video mode. The replacement tests both the plain and query-bearing URL; this records the prior change without deleting coverage.

- test: src/app/platform/build/app-mode.spec.ts :: modeForUrl /watch?youtube=abc keeps the current mode
  reason: replaced
  now: src/app/platform/build/app-mode.spec.ts :: modeForUrl puts Watch in Video, wherever it was opened from
  why: Same already-committed behavior change: the replacement explicitly asserts /watch?youtube=abc selects Video mode.

## 2026-11-27: language coverage

- test: src/lib/language-detection/language-analysis.spec.ts :: ruling languages out by their letters never rules out a Latin language by spelling without its word table
  reason: replaced
  now: src/lib/language-detection/language-analysis.spec.ts :: ruling languages out by their letters uses Icelandic word support before excluding it by spelling
  why: Icelandic now has a word table. The replacement checks exclusion on foreign spelling and preservation of actual Icelandic prose; the old no-table premise no longer applies.

## 2026-12-02: Lite account chooser

- test: src/app/lite/lite-pages.spec.ts :: Lite pages The shell says Lite is Mastodon-only for other accounts
  reason: replaced
  now: src/app/lite/lite-pages.spec.ts :: Lite pages offers the account chooser for an unsupported identity
  why: Commit 4ead8751ee replaced the Mastodon-only message with a working account chooser. The replacement checks its destination for the same unsupported identity.

## 2026-12-05: post action dialog

- test: src/app/posts/status-card/status-card.spec.ts :: StatusCard puts Private like in the post menu in Pseudonymity mode and in More tools otherwise
  reason: replaced
  now: src/app/posts/status-card/status-card.spec.ts :: StatusCard offers one private like in the action dialog in either privacy mode
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/status-card.spec.ts :: StatusCard keeps Post analytics in the post menu and Hide for 30 days in More tools
  reason: replaced
  now: src/app/posts/status-card/status-card.spec.ts :: StatusCard groups Post analytics and Hide for 30 days in the action dialog
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/status-card.spec.ts :: StatusCard ends the post menu with a close row that shuts it and returns focus to •••
  reason: replaced
  now: src/app/posts/status-card/status-card.spec.ts :: StatusCard closes the action dialog and returns focus to •••
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options: someone else's post
  reason: replaced
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget opens grouped actions: someone else's post
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options in Pseudonymity mode: someone else's post
  reason: replaced
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget opens grouped actions in Pseudonymity mode: someone else's post
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options: someone else's post with a recording
  reason: replaced
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget opens grouped actions: someone else's post with a recording
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options in Pseudonymity mode: someone else's post with a recording
  reason: replaced
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget opens grouped actions in Pseudonymity mode: someone else's post with a recording
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options: your own post
  reason: replaced
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget opens grouped actions: your own post
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options in Pseudonymity mode: your own post
  reason: replaced
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget opens grouped actions in Pseudonymity mode: your own post
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options: your own post with a recording
  reason: replaced
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget opens grouped actions: your own post with a recording
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options in Pseudonymity mode: your own post with a recording
  reason: replaced
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget opens grouped actions in Pseudonymity mode: your own post with a recording
  why: The ellipsis opens one grouped dialog directly.

- test: tests/bridge.test.mjs :: only matching public and quiet public original posts are projected
  reason: dead-code
  why: The private mirror projection was removed. Cache validation now checks owner and protection independently.

- test: tests/bridge.test.mjs :: one fixed host, no credentials or redirects, bounded responses and server cooldown
  reason: dead-code
  why: The private mirror HTTP client was withdrawn. A separate cache test still checks persistent cooldown across profiles.
