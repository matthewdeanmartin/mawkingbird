# P2 · Watch parity

## Start with the report

Reproduce /watch with a Bluesky-primary account, a linked Bluesky account and anonymous access. Record the build, entry route, media kind, conversation mode and observed failure. The original report did not specify web or Native. Native HLS is a hypothesis. Separate a playback failure from an action or layout failure.

## Work

1. Trace reading/watch/watch.ts, watch-video-panel.ts, party-conversation.ts and its template. Watch already shares a player. Per the owner's 2026-12-18 clarification, replace Bluesky's reply dialog with a two-row quick reply matching Mastodon chat. Extract a small conversation option model describing read, reply, sign-in target and refresh availability for each source.
2. Build available modes from those options. A Bluesky thread should default to its replies. Label an available Mastodon party separately. Do not send a Bluesky hashtag request to a Mastodon endpoint by accident. Keep YouTube comments independently gated.
3. Inspect reading/video-player/media-source.ts and video-player.ts alongside reading/radio/radio-player.ts. Verify HLS manifests and segments against Native policy and spec/native-transport-gaps.md. Prefer a working external choice when playback is unavailable. Any new transport needs private-host review.
4. Preserve warning gates, moderation, queue position, playback consent and existing deep links. Reload viewer state when the linked identity changes. Hand off reference normalization to P3.

## Exit

Extend Watch, panel and party specs. Use a real adapted Bluesky video and test replies open, closed and signed out. Cover direct YouTube, a post linking to YouTube, a Mastodon party, non-playable media and account switching. Check mobile and desktop layouts. Use the repository UI, design and live-test skills as triggered. Record the reproduction result and outstanding runtime gaps before [P3](sprint3.md).

## Implementation and handoff · 2026-12-18

The report concerned a YouTube Short shared on Bluesky. The player expanded inside a row capped at 42% of the available height. At 820 × 950 the card vanished into the stage's own scroll area. The stage now uses document flow. Wide screens retain a sticky conversation column. See the [reproduction and live checks](../../test_plans/provider-parity-p2.md).

watch-conversation.ts derives party modes and reply choices. Watch forwards ThreadLoader.canRefreshReplies and observes linked Bluesky identity changes. watch-bluesky-reply.ts shares the Mastodon chat layout, detects facets, sends through BlueskyApi.post and preserves the record key when retrying the same text. The existing full composer remains available elsewhere.

Native HLS is a separate limitation. Watch now offers the original instead of mounting an unsupported stream. This adds no endpoint or Rust change. Future inline support needs playlist and segment transport in the private host.

Light gates passed locally. The Watch and player subset covered 97 tests in five files. Scoped Angular lint, Prettier, i18n extraction and check, design inventory and static checks passed. Heavy gates remain with Actions.

Next, verify the signed-in flows on canary, then proceed to [P3](sprint3.md) on owner approval. Keep the [Home performance and Feed Doctor findings](sprint1.md#canary-feedback-2026-12-18) separate from Watch.
