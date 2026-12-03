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

## Sprint B: Bluesky sign-in (done)

- Saved singles, playlists, the miniplayer and Radio mode already worked under a
  Bluesky sign-in (per-account storage uses the Bluesky DID).
- Find singles no longer tells a Bluesky user to sign in.
- Studio says "Studio posts to Mastodon. Sign in with a Mastodon account to use it."
  (`studio.mastodonOnly`), replacing `radio.signIn`, which is removed from every locale.

## Sprint C: Find singles on Bluesky (done)

- One **Bluesky** tab, shown when a Bluesky account is signed in or connected. It
  comes first on a Bluesky sign-in (and is where the page opens), and after the
  Mastodon sources otherwise. A select picks Home, an account, a hashtag, or a saved
  feed or list. A select, not four tabs: the page already had seven.
- One live call per page: `getTimeline`, `getAuthorFeed` (no replies), `searchPosts`
  for `#tag` (Bluesky has no hashtag timeline), `getFeed` or `getListFeed`. Saved
  feeds load through `BlueskyFeeds.load()` when that place is chosen.
- The native-audio filter is hidden on the Bluesky tab and turned off by a Bluesky
  scan: Bluesky has no attached audio.
- Native: every call is already in `bluesky.rs`.

## Sprint D: Bluesky music videos as audio (done, web only)

- `blueskyMusicVideos(post)`: a Bluesky music post's own HLS video. It joins scans,
  Singles and Play in Radio like an audio attachment, and is excluded by the
  native-audio filter.
- The player gives the audio element the playlist directly where the browser plays
  HLS (Safari), and otherwise through hls.js, loaded lazily as Watch does. Play waits
  for the stream to attach, so the start is not aborted.
- Native: hidden (no button, not in scans). The video CDN is another host and
  `connect-src` blocks hls.js. Row added to `spec/native-transport-gaps.md`.

## Evidence

- Light gates 2026-12-02: touched specs (100 files, 1132 tests), `make test-changed`
  (371 files, 5792 tests), prettier, eslint, `check:static`, `check:i18n`,
  `design:inventory-check` all pass.
- Light gates 2026-12-02 (C, D): reading, post card and Bluesky specs (180 files,
  2033 tests), prettier and eslint on the changed files, `check:static` steps,
  `design:inventory-check`. `check:i18n` Rule 2b fails only on 7 new Radio keys
  waiting for translation.
- Live test plan: [test_plans/radio-bluesky-ab.md](../../test_plans/radio-bluesky-ab.md).
