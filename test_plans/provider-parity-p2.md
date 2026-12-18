# Watch parity P2

Use [the reported Watch link](https://mawkingbird.com/canary/watch?post=bsky:at:%2F%2Fdid:plc:o72ypk5c474zqklkukaphuy3%2Fapp.bsky.feed.post%2F3n4nukkwxck2x&server=https:%2F%2Fmastodon.social&youtube=RIGOIVIPWAE) for layout only. Check [the canary revision](https://mawkingbird.com/canary/canary-commit.txt) first. For sending, use a post you control on a test account.

## Steps

1. At 820 × 950, load the YouTube player. Check that the full author card, text and actions follow the player and precede chat. Scroll normally without a second scroll inside the video column. Repeat at 390 × 844 and 1280 × 800.
2. Open a Bluesky video post signed out. Check that Bluesky sign-in returns to Watch. With Bluesky primary, check the two-line inline public reply field and Send. A hashtag query must not trigger a Mastodon read under that identity.
3. On your own test post, submit a short reply. Verify the network, parent and thread root. Check that the reply appears once and the field clears. On a closed thread expect a restriction message. Over 300 graphemes disables Send. A failed send should retain the text.
4. Repeat with Bluesky linked to Mastodon. Switch linked identities on the same video and check viewer-specific actions. In a combined party, distinguish the public Bluesky reply from Mastodon hashtag chat. Confirm the Mastodon-only reply still works.
5. In Native, open a Bluesky HLS attachment. After any warning, expect Open original instead of a stalled player. Check a direct YouTube link, Native comments and a playable MP4 separately. On web, keep HLS playback and consent gates.

## Findings · 2026-12-18

Windows, shot-scraper, Chromium headless, signed out. At 820 × 950 on pre-P2 canary, loading the player hid the source card inside the first grid row. Local P2 showed the complete card at all three sizes. This checked layout only. Live sending, identity switching, actual media playback and the Native host remain unverified.
