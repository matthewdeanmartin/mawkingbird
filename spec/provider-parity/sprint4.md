# P4 · Consistent post actions

## Work

1. Inventory connections/provider.ts, accounts/anonymous/anonymous-capabilities.ts, posts/status-card/status-card.ts and the P2 Watch decisions. Capture existing behavior in scenario tests before extracting policy.
2. Resolve each action using typed origin, viewer, relationship, post restrictions and build support. Distinguish available, sign-in required, unavailable with reason and unsupported. Keep local saves and share-by-link separate from network writes.
3. Migrate reply, like and repost one at a time. Reuse network-specific handlers, optimistic rollback and native terminology. Preserve Misskey reaction selection and Bluesky reply restrictions. Keep moderation routed through AuthorModeration.
4. Use the same decisions in StatusCard and Watch. Avoid eager imports of optional composers. Keep the correct acting identity visible when more than one network is linked.

## Exit

Run matched feed, thread and Watch scenarios with authorized, unlinked, anonymous, closed-reply and read-only posts. Verify correct sign-in destinations, no unauthorized requests, rollback on failure and no leaked state after switching accounts. Include relevant design stories. Record remaining screen-specific exceptions for later migration. Continue to [P5](sprint5.md).
