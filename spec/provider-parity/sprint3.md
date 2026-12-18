# P3 · Post identity and thread loading

## Risks

A Misskey mk: ID drops its issuing server when reading/read/thread-loader.ts resolves against the active identity. A Bluesky AT URI is global but reading/videos/watch-queue.ts includes server context in the queue key. Twitter cache hydration can call back after navigation.

## Work

1. Add typed reference accessors adjacent to platform/api/models.ts. Keep Status and stored providerRef compatible. Carry local ID, issuer, author and original URL where applicable. Preserve AT URI and CID for Bluesky and the stable tweet ID for Twitter.
2. Distinguish canonical post, feed event, viewer state and recording keys. Audit accounts/anonymous/anonymous-feed-corpus.ts, posts/copy-link/deep-links.ts, Watch links and queue storage. Read old keys safely. Never send another instance's local ID as a write.
3. Extract thread readers one network at a time behind ThreadLoader. Keep thread ordering, public fallbacks, partial replies and lazy imports. Resolve author and server before lookup. Handle ambiguous legacy links safely.
4. Move Twitter hydration inside the cancellable subscription. Cancel stale reads on viewer changes and navigation, including a linked Bluesky identity switch.

## Exit

Test same note ID on two servers, identical AT URI from two origins, repost versus original, legacy saved links, account changes and a delayed Twitter hydration after navigating away. No stale write to the loader or extra paid lookup. Run the deep-link audit if routes change. Pass typed references and viewer rules to [P4](sprint4.md).
