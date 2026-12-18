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
