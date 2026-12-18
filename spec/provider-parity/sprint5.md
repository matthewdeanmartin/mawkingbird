# P5 · Common Mastodon feed paging

## Work

First capture the [P1 canary baseline](sprint1.md#canary-feedback-2026-12-18). Compare time to first visible posts for fast Mastodon alone and alongside delayed Bluesky. Record per-round source latency, cursor movement, visible additions and stop reasons without raw identifiers. Reproduce repeated More with a stalled cursor and with valid, fully filtered pages. Retain both scenarios through the migration.

1. Characterize feeds/feed-aggregator.ts and feeds/home/home-paging-providers.ts. Preserve current Mastodon connector health, visibility and empty-selection recovery, primary-only behavior, feature flags and overlapping Home and Videos visits.
2. Wrap Api.homeTimelinePage in a visit-scoped adapter implementing P1's FeedPage. Keep nextMaxId private. Short nonempty pages can have successors. Preserve stalled cursor diagnostics. Avoid double registration alongside anonymous Mastodon and private follows.
3. Share source lifecycle, error isolation, deadline, ordering, quota and time-window logic. Compare the previous per-round Mastodon behavior with proposed quota filling before changing request counts. Keep the public nextPage() interface stable.
4. Delete replaced branches after equivalent coverage. Leave publishing, server-specific timelines and existing saved Status shapes alone.

## Exit

Compare identical fixtures for Mastodon only, mixed, foreign primary, anonymous, connector disabled and private follows. Verify request counts, diagnostics, ordering, duplicates, cancellation and no cross-visit cursor resets. Check feeds/home and reading/videos consumers. Carry the one-shot supplier constraint to [P6](sprint6.md).
