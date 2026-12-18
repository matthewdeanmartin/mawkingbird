# P2 · Watch parity

## Start with the report

Reproduce /watch with a Bluesky-primary account, a linked Bluesky account and anonymous access. Record the build, entry route, media kind, conversation mode and observed failure. The original report did not specify web or Native. Native HLS is a hypothesis. Separate a playback failure from an action or layout failure.

## Work

1. Trace reading/watch/watch.ts, watch-video-panel.ts, party-conversation.ts and its template. Watch already shares a player. Keep Bluesky's reply dialog and Mastodon's composer. Extract a small conversation option model describing read, reply, sign-in target and refresh availability for each source.
2. Build available modes from those options. A Bluesky thread should default to its replies. Label an available Mastodon party separately. Do not send a Bluesky hashtag request to a Mastodon endpoint by accident. Keep YouTube comments independently gated.
3. Inspect reading/video-player/media-source.ts and video-player.ts alongside reading/radio/radio-player.ts. Verify HLS manifests and segments against Native policy and spec/native-transport-gaps.md. Prefer a working external choice when playback is unavailable. Any new transport needs private-host review.
4. Preserve warning gates, moderation, queue position, playback consent and existing deep links. Reload viewer state when the linked identity changes. Hand off reference normalization to P3.

## Exit

Extend Watch, panel and party specs. Use a real adapted Bluesky video and test replies open, closed and signed out. Cover direct YouTube, a post linking to YouTube, a Mastodon party, non-playable media and account switching. Check mobile and desktop layouts. Use the repository UI, design and live-test skills as triggered. Record the reproduction result and outstanding runtime gaps before [P3](sprint3.md).
