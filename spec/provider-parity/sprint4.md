# P4 · Consistent post actions

## Work

1. Inventory connections/provider.ts, accounts/anonymous/anonymous-capabilities.ts, posts/status-card/status-card.ts and the P2 Watch decisions. Capture existing behavior in scenario tests before extracting policy.
2. Resolve each action using typed origin, viewer, relationship, post restrictions and build support. Distinguish available, sign-in required, unavailable with reason and unsupported. Keep local saves and share-by-link separate from network writes.
3. Migrate reply, like and repost one at a time. Reuse network-specific handlers, optimistic rollback and native terminology. Preserve Misskey reaction selection and Bluesky reply restrictions. Keep moderation routed through AuthorModeration.
4. Use the same decisions in StatusCard and Watch. Avoid eager imports of optional composers. Keep the correct acting identity visible when more than one network is linked.

## Exit

Run matched feed, thread and Watch scenarios with authorized, unlinked, anonymous, closed-reply and read-only posts. Verify correct sign-in destinations, no unauthorized requests, rollback on failure and no leaked state after switching accounts. Include relevant design stories. Record remaining screen-specific exceptions for later migration. Continue to [P5](sprint5.md).

## Local implementation, 2026-12-18

P4 pushed as `d11a492b56`. Integration and Native draft jobs passed. Client validation and canary stopped at the Lite budget. See [P4.1](sprint4.1.md) for the fix and the new browser gate.

Use `connections/post-action-policy.ts` for the original post displayed on screen. Each decision describes the action or why it is unavailable. `actionCaps` adapts the answers for controls that need booleans. `PROVIDER_CAPS` describes network support. The older `AnonymousCapabilities.statusCaps` lacks post context and cannot establish permission to write.

- StatusCard, Thread, Watch party chat and the profile photo viewer consume the policy. StatusActions checks again before dispatching favourites, Misskey reactions and reposts. The existing adapters and optimistic rollback remain. Keep local saves, share links and AuthorModeration independent.
- The old feed gate assumed that any signed-in user could write to Bluesky. Thread mounted its composer unconditionally. The linked DID now controls access even for an anonymous Mastodon reader. Both Bluesky reply forms show the acting handle. Closed replies leave other actions available. Missing record data does not imply an author restriction.
- The photo viewer had independent checks and could apply a late like to the next picture. Its updates now track the viewer and active picture. StatusCard resets pending actions on post or viewer changes. A delayed Mastodon origin resolution cannot hand its result to a new viewer.
- Both web and Native support the three actions for the existing writable networks. Checked the private host allow-lists for Mastodon status actions, Bluesky record creation/deletion and Misskey notes/reactions. No transport changes. Native can still reject a credential that needs reauthorization.

## Remaining boundaries

Local gates passed. The nine focused files covered 362 tests. All six feed refinement browser cases passed. Two adoption cases timed out waiting for the initial heading during a concurrent run. All eight passed with one worker and unchanged assertions and timeouts. Scoped Angular lint, Prettier, static checks and design inventory passed.

Watch keeps its compact Mastodon and Bluesky reply forms. Public Mastodon posts still require resolution before replying. Hashtag chat is separate from a post reply. The photo viewer still only composes Mastodon replies. Misskey uses its existing composer on cards and threads. Keep network-specific composers lazy where they are lazy today.

Live checks remain open for linked accounts on canary and Native. Check the handle above a Bluesky reply, switch accounts while a like is pending, and open the same read-only post in Home, Thread and Watch. Full builds and suites remain with Actions.

Start [P5](sprint5.md) with the [Home timing and cursor investigation](sprint1.md#canary-feedback-2026-12-18). Measure visible progress before changing how many pages each provider can request.
