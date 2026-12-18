# P6 · Separate Twitter from its data supplier

## Paging constraint from P5

A pager can stop after one native page per round and still receive another call on More. A one-shot supplier must return a terminal page and enforce its spend limit inside the supplier. Test repeated More with another active source, timeout cancellation and a fresh visit with a warm cache.

## Work

1. Trace connections/twitter/twitter-api.ts, twitter-feed.ts, twitter-cache.ts, twitter-source.ts, twitter-settings.ts, twitter-provider.ts and reading/read/thread-loader.ts. Inventory direct consumers, paid operations and existing consent checks.
2. Define a small TwitterReader for available operations. Model a followed account timeline separately from an observed Home timeline. Profile, single post, search and replies can be unavailable. Keep TwitterAPI.io headers, prices, keys, pacing and response guards in the existing supplier.
3. Route reads through the interface without changing request counts. Keep local follows, cost warnings, pause behavior, stale fallback and the P1 terminal cache page. Ensure a missing operation makes no paid fallback request.
4. Define a cache namespace for supplier and viewer before accepting private observations. Existing handle-indexed entries belong only to the legacy supplier. Preserve old follows and cache access for that source. Document disconnect, deletion and account-switch behavior.

## Exit

Run existing Twitter provider, settings, transport, thread and cache tests. Add a fake reader without API credentials, unsupported operations and late replies. Verify zero spend from repeated scrolling, unchanged cold-start budgets and no cross-reader cache access. No new supplier enabled. Give [P7](sprint7.md) a fixture and the narrowest useful host boundary.

## Implementation, 2026-12-18

P5 shipped to canary as `64fb22bbfe`. Hosted client validation stopped at the Watch queue browser journey. The test reloaded immediately after clicking an Angular link. It now asserts two queue entries before and after reload. This checks navigation separately from persistence.

### Where reads and costs live

- `connections/twitter/twitter-reader.ts` defines optional operations, the reader binding and the only production default, TwitterAPI.io. The saved Home operation reads a snapshot already available locally. A followed author's timeline is a separate operation. Unsupported reads cannot fall through to another supplier.
- `TwitterProvider` returns one terminal page. Paid Home requires enabled local follows and a usable key. It shows warm entries, buys at most three cold timelines per reset and pauses after two consecutive failures. More cannot pay again even after a timeout. `TwitterFeed` also serves the feed catalog, profile and manual connector refresh. It preserves stale reads, costs and refresh behavior.
- `ThreadLoader` waits for cache hydration, looks up a missing focus post and asks for replies only if supported. Profile and the connector's handle preview resolve through TwitterReads. Explicit balance checks and follow import (followings and last-post date) remain supplier-specific. Keep them separate from private sessions. No search UI added.
- The catalog in `twitter-source.ts` advertises a second unimplemented supplier. `TwitterSettings` resolves the active key. `TwitterTransport` checks the daily cap, then uses a scoped Native handle or a credentialed web proxy with explicit consent per source and proxy. The built-in Mawkingbird and Plus proxies reject TwitterAPI.io. Wire guards, usage, import pacing, prices and confirmations remain in their existing modules.
- Home now links to setup when Twitter follows are enabled but the key is unavailable. A configured key does not prove validity. Failure, revoked consent, hidden sources and a cache outside the feed window can all look like missing tweets. Saved timelines expire on hydration after 24 hours. A warm timeline does not refresh merely because Home is reopened. No live diagnosis or paid probe performed.

### Session boundary

Only the legacy binding can hydrate, update or delete handle-indexed IndexedDB entries and update shared follow metadata from timeline reads. A fixture session owns an in-memory map scoped by a new binding and injector for each supplier, viewer and sign-in. Use a new TwitterReads, TwitterFeed and TwitterProvider together. Never switch a binding in place. On disconnect call scope.close() before disposing the injector. This clears in-memory entries, ends pending subscriptions and blocks queued reads. Clearing private state leaves legacy follows and storage intact. Existing legacy clear and per-handle eviction stay available.

No private persistence is enabled. Before accepting real observations, audit every secondary copy including merged Home snapshots, thread preloads, saved cards, diagnostics, export and media caches. Disconnect must also remove those copies and end the host profile. Do not enable the fixture binding as a real account switch.

### Next decision

See [P7 decision](sprint7.md). Keep the paid connector available until a replacement has passed its reliability and permissions gates. Preserve local subscriptions and offer a separate explicit deletion path for old credentials and stored posts at retirement.

## Verification, 2026-12-18

Passed 554 tests in 21 suites, scoped Angular lint, Prettier, design inventory, static checks and production root build (Lite 2,137.70 kB of 2,140 kB). All 12 browser journeys passed twice with no retries, including the strengthened queue test. Full CI, hosted browser rerun, integration and Native builds remain with Actions. No live or paid Twitter requests were used. Suggested commit message is `P6: Isolate Twitter reads, surface missing setup and verify Watch queue navigation`.

Pushed as `52231769be`. All four hosted workflows passed, including client validation with the strengthened Watch queue journey, integration and canary deployment.
