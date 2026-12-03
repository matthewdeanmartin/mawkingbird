# Radio and Bluesky (2026-12)

Owner report (2026-12-02): a Bluesky post with a YouTube link had no single-play
button. Goal: Radio works with Bluesky posts in both setups: Bluesky sign-in
(Mastodon connector) and Mastodon sign-in (Bluesky connector).

Owner decisions (2026-12-02):
- A post's own button plays **any** YouTube link as a Single. Feed scans and Play all
  keep the music-only rule.
- Bluesky sign-in: play, keep and find. Studio and Share stay Mastodon-only for now.
- Mastodon sign-in with the Bluesky connector: Find singles gains Bluesky sources.
- A music post's own Bluesky video (HLS) plays as audio in Radio.

## Sprint A: Bluesky posts play (done)

- `reading/radio-links.ts`: `blueskyPostRef` and `playablePostUrl`. `radioPostRef`
  stays Mastodon-only (playlists and the public API depend on its shape).
- Post card, `RadioHandoff`, `/radio?play=` and `/singles?save=` accept Bluesky links.
- `RadioPostLoader` loads a linked post: the card's copy, else Mastodon's public API,
  else Bluesky's public AppView (`resolveHandle`, `getPostThread` depth 0).
- `youtubeAudio` (any link, picked post) beside `youtubeMusic` (music posts, scans).
  `RadioPlayer.tracks`, `singleTracks` and `singlesOf` use the any-link rule, so saved
  Singles and playlists survive a reload.
- Bluesky posts carry `tags` (hashtag facets plus outline tags). `musicPost` also reads
  link text, where the Bluesky adapter writes the link card's title. `card` stays
  unset: setting it would render link cards twice.
- Native: both Bluesky calls are already in `bluesky.rs`; no host change.

## Sprint B: Bluesky sign-in (partly done)

- Saved singles, playlists, the miniplayer and Radio mode already work under a
  Bluesky sign-in (per-account storage uses the Bluesky DID).
- Find singles no longer tells a Bluesky user to sign in.
- **Open:** Studio still says "Sign in with a Mastodon account to use Radio." A new
  string is blocked by `check:i18n` Rule 2b (every Radio key needs every locale).
  Waiting on the owner: translate one key now, or wait for a batch.

## Sprint C: Find singles on Bluesky (next)

Bluesky sources: home, an account, a hashtag search, saved feeds. Main sources on a
Bluesky sign-in; extra sources beside Mastodon's with the connector. Needs new
Radio strings, so the same Rule 2b question applies.

## Sprint D: Bluesky video on music posts as audio (next)

Reuse Watch's HLS path if possible.

## Evidence

- Light gates 2026-12-02: touched specs (100 files, 1132 tests), `make test-changed`
  (371 files, 5792 tests), prettier, eslint, `check:static`, `check:i18n`,
  `design:inventory-check` all pass.
- Live test plan: [test_plans/radio-bluesky-ab.md](../../test_plans/radio-bluesky-ab.md).
