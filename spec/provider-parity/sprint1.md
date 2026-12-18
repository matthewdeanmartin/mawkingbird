# P1 · Explicit feed page results

## Reproduction

A linked or primary Bluesky timeline returns a cursor and only reposts while hideReposts is enabled. The provider advances its cursor, filters everything and used to return []. Home marked the source empty. Hidden Misskey notes and duplicate author batches can have the same effect.

## Implementation

- connections/provider.ts defines FeedPage with items and hasMore. lastPage handles terminal results, including nonempty ones. Cursors stay private. A provider must advance a cursor or author queue before reporting more.
- feeds/feed-aggregator.ts consumes terminal items once, keeps window and oversized-page checks, isolates failures and shares a ten-second deadline across pages. Yield after four consecutive pages with no in-window items. Keep the source eligible next round.
- Migrate linked Bluesky, Misskey including visitor follows, anonymous Bluesky and Mastodon, RSS, Twitter and private follows. Preserve one-shot RSS and Twitter cost limits. Preserve Feed Doctor sampling and the separate anonymous streaming and list contracts.
- Keep signed-in Mastodon's homeTimelinePage path for P5. Keep nextPage() returning Status[] to existing screens.

## Acceptance

1. Exercise real Bluesky preference filtering through the registry. Page two appears even when all of page one is hidden.
2. Check hidden Misskey notes, repeated cursors, empty author batches with remaining authors, terminal items, timeouts, retry, window cutoffs, cancellation, errors and hard caps.
3. Check that an endless run of empty advancing pages yields, hasMore stays true and a later round can finish. Avoid extra probes of a finished supplier.
4. Canary owner check after Actions deploys the pushed revision. Refresh Home on a Bluesky-primary account with restrictive Following preferences, then check a merged account, scroll and refresh. Look for missing sources, duplicate posts and endless loading. Deterministic tests cover the exact filtered-page sequence.

## Handoff

Implemented 2026-12-18. All 232 tests in the 11 changed spec files passed via npm run test:subset. Scoped Angular lint, Prettier and npm run check:static passed. Heavy gates and canary deployment go to Actions. Match /canary/canary-commit.txt to the pushed revision before live verification.

The original estimate missed private follows and Feed Doctor. Private follows now expose empty batches to the aggregator. Independent author queues can cross the time window out of order. Keep these cases when unifying Mastodon in P5. Feed Doctor still samples arrays and can end its own sample early. Revisit if diagnostics disagree with Home.

Next is [P2](sprint2.md) after canary feedback. No network endpoint, storage or visible copy change is intended.

## Canary feedback, 2026-12-18

The owner reported a longer initial pause on accounts with Bluesky and repeated More actions. Mastodon-only accounts felt faster. P1 can now follow several filtered pages in a round, and forkJoin still waits for the slowest source. A timeout or four empty pages leaves that source eligible again. This is a plausible explanation. No timing trace yet confirms which case occurred.

Before P5, capture per-source latency, cursor progress without raw identifiers, in-window items, visible additions and stop reasons over several rounds. Distinguish an endless valid feed from repeated zero-progress rounds. Test a fast Mastodon source alongside a delayed Bluesky source and evaluate rendering healthy results before the slow one settles. Preserve stable ordering, cancellation and the user's place. Feed Doctor needs a wider review of what it detects, including sparse feeds with about twelve follows, stalled sources, timeouts and the difference between filtered and unavailable posts.
