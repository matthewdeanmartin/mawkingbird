# P5 · Common Mastodon feed paging

## Work

First capture the [P1 canary baseline](sprint1.md#canary-feedback-2026-12-18). Compare time to first visible posts for fast Mastodon alone and alongside delayed Bluesky. Record per-round source latency, cursor movement, visible additions and stop reasons without raw identifiers. Reproduce repeated More with a stalled cursor and with valid, fully filtered pages. Retain both scenarios through the migration.

1. Characterize feeds/feed-aggregator.ts and feeds/home/home-paging-providers.ts. Preserve current Mastodon connector health, visibility and empty-selection recovery, primary-only behavior, feature flags and overlapping Home and Videos visits.
2. Wrap Api.homeTimelinePage in a visit-scoped adapter implementing P1's FeedPage. Keep nextMaxId private. Short nonempty pages can have successors. Preserve stalled cursor diagnostics. Avoid double registration alongside anonymous Mastodon and private follows.
3. Share source lifecycle, error isolation, deadline, ordering, quota and time-window logic. Compare the previous per-round Mastodon behavior with proposed quota filling before changing request counts. Keep the public nextPage() interface stable.
4. Delete replaced branches after equivalent coverage. Leave publishing, server-specific timelines and existing saved Status shapes alone.

## Exit

Compare identical fixtures for Mastodon only, mixed, foreign primary, anonymous, connector disabled and private follows. Verify request counts, diagnostics, ordering, duplicates, cancellation and no cross-visit cursor resets. Check feeds/home and reading/videos consumers. Carry the one-shot supplier constraint to [P6](sprint6.md).

## Implementation and measurements, 2026-12-18

Before migration, 34 aggregator tests passed including two new reproductions. With a fake clock, a 25 ms Mastodon response reached the subscriber at 25 ms alone and 2,000 ms alongside four consecutive filtered Bluesky pages of 500 ms each. The same timings remain after migration. These fixtures establish a mechanism for the reported pause. They do not measure the owner's account or prove a regression since P1.

- Keep one signed timeline request per round. A quota loop would immediately probe again on a three-post page with a next link. Linked and private feeds retain their 20-post target and the whole crossing page.
- `connections/mastodon/mastodon-home-pager.ts` owns cursor history. Repeated and cycling cursors stop. `FeedAggregator` checks session eligibility separately from the registry and uses a common loop for deadlines, errors, window filtering and ordering. Reset unsubscribes the previous round. A 10-second timeout leaves the affected source eligible for another round.
- A stalled timeline stopped after two calls while eight valid filtered Bluesky pages yielded twice. The third round recovered a post and reached the end. An unlimited stream of advancing filtered pages can still offer More. Avoid silently discarding older posts.
- Use `aggregator:source-round` for per-round elapsed time, source kind, page count, outcome and continuing eligibility. Compare page progress with `load:first-page-success` and `feed:merge.visibleAdded`. A full buffer can admit new rows with zero net growth. Only Mastodon reports cursor movement directly. Other pagers declare progress through hasMore.
- Home owns its pager set. Videos uses YoutubeFeeds separately. Two simultaneous Home visits cover the cursor isolation risk. Catch-up and Feed Doctor also use the aggregator.

Keep a single sorted result for callers using firstValueFrom. A progressive Home view needs a separate delivery path so late arrivals cannot move the reader's position or cause duplicate requests. Compare real traces before choosing that work. Feed Doctor still needs dedicated sparse-feed and failure coverage.

## Verification and next step

The Home component fixture confirmed the first rendered card at 25 ms alone and 2,000 ms with a delayed linked provider. The separate aggregator fixture exercises the four filtered pages. Both use controlled clocks.

Passed 216 tests in 11 focused suites covering the aggregator, authenticated Home, Bluesky Home, private follows, Home and Misskey, Feed Doctor, Catch-up, Videos, Home source selection and Just My Server. Scoped Angular lint, Prettier, static checks and design inventory passed. The pager adds one scanned file with no controls. Full tests, production budgets, browser journeys and integration remain for Actions.

Review the mixed Home diagnostics on canary after push. For [P6](sprint6.md), keep one-shot supplier protection independent of the per-round page limit. Suggested commit message is `P5: Share Home paging and isolate Mastodon cursors per visit`.
