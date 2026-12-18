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

## Local implementation, 2026-12-18

P3 pushed as `558b2e8bf5` on 2026-12-18. All four Actions jobs passed, including canary.

- Use `platform/api/post-reference.ts` for post identity. Keep the feed event ID for the timeline. Open the original post for reposts. The Watch queue recomputes keys from saved parameters. The same Bluesky AT URI counts once across home servers. CID stays available for writes. Playback recording IDs are unchanged.
- New public Misskey links carry `mk:<noteId>@<host>` in the existing status route. Public sharing supports HTTPS DNS hosts. Visitor Following needed issuer-aware deduplication before rendering, since equal note IDs from different servers were being dropped.
- Old bare thread links assume the active Misskey server on first open. There is no way to recover a lost issuer. The loader pins that public issuer across viewer switches. Older media links sometimes stored a Mastodon home server. Only upgrade a bare media note when its recorded server matches the signed-in Misskey identity. Otherwise the link is unavailable.
- `reading/read/social-thread-readers.ts` isolates Bluesky and Misskey behind ThreadLoader. Foreign Misskey reads use the existing three public note methods without credentials. Native already lists these methods. No new endpoint or host code. Mastodon resolution, RSS, local and metered Twitter reads retain their own paths.
- ThreadLoader watches the viewer and linked Bluesky DID. Watch and Listen defer to it for managed reads. Twitter cache hydration is cancellable. A viewer change clears the thread and requires an explicit reopen to spend again.

## Verification and P4 handoff

503 focused tests across 19 files and six feed design browser tests passed. Scoped Angular lint, Prettier, static checks, design inventory and the deep-link audit passed. Leave full suites, builds and Native validation to Actions. Live multi-account verification remains open.

For P4, reuse `localMisskeyRef` and `AnonymousCapabilities.canWriteNote`. Check the issuing server at dispatch too. Compare foreign-note profile links, moderation and local saves separately from reactions, replies and reposts. Account IDs are also server-local. Keep the Home latency and Feed Doctor investigation in the [P1 follow-up](sprint1.md#canary-feedback-2026-12-18).
