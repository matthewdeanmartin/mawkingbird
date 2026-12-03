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

## Sprint E: loose ends (done, 2026-12-03)

1. Pasted Bluesky post links (Find singles > Links) load through `RadioPostLoader`.
2. Shared playlists keep Bluesky tracks: a reply linking a `bsky.app` post is fetched,
   and a playlist thread posted on Bluesky reads (`getPostThread`, depth 201, self-replies).
3. When the last track in the queue cannot play, the player stops with "This recording
   could not be played." (`radio.unplayable`) instead of offering Next.
4. A Bluesky 429 waits until `ratelimit-reset`, not a flat minute.
5. Signed out, Find singles has a Bluesky tab that scans one account (public AppView).
   It stays hidden for a Mastodon account that never connected Bluesky.

## Sprint F: Studio, Share and playlist threads on Bluesky (done, 2026-12-03)

Owner, 2026-12-03: the design is stable enough to support both networks.

- `RadioAccounts` says where Radio can post: Mastodon (the sign-in, or a Bluesky
  sign-in's Mastodon connector) and Bluesky (the sign-in, or a Mastodon sign-in's
  connector), the account's own network first.
- **Playlist threads on Bluesky.** The root's record key is derived from the playlist,
  so its address and player link go in the first post: one write, no edit. Replies
  chain from it; each quotes the original post when it is on Bluesky and quoting is
  allowed, and otherwise carries a shortened link facet. Text fits 300 graphemes.
  Bluesky posts cannot be edited, so the plan only adds and deletes: renames do not
  reach a posted thread (Share says so). Every key is derived, so a retry finds the
  record it already wrote and progress resumes.
- **Share** offers the thread for either network; with both connected, a select
  chooses where it goes (default: the account's own network). Visibility applies to
  Mastodon only. A Bluesky track's post link is labelled "The Bluesky post".
- **Playlists**: Find my playlist threads reads Bluesky too (author feed, 10 pages);
  adopting keeps at-uris and CIDs. Shared playlist links, the link field and the
  account lookup accept Bluesky (`name.bsky.social`, DIDs). Shared Bluesky playlist
  links open signed out.
- **Studio**: Bluesky cannot host audio files, so Studio posts through Mastodon. A
  Bluesky sign-in with a Mastodon connector uses Studio fully; without one it offers
  Connect Mastodon.
- Adapter: Bluesky replies carry `in_reply_to_account_id` (from the parent's at-uri),
  as Mastodon's do.
- Native: `createRecord`, `deleteRecord`, `getAuthorFeed`, `getPostThread` are all in
  `bluesky.rs`.
- Replaced strings (old keys removed from every locale): `share.format.thread`,
  `share.signInThread`, `radio.publishThread`, `playlist.deleteConfirm`,
  `playlists.findLead`, `playlists.accountHint`.

## Evidence

- Light gates 2026-12-02: touched specs (100 files, 1132 tests), `make test-changed`
  (371 files, 5792 tests), prettier, eslint, `check:static`, `check:i18n`,
  `design:inventory-check` all pass.
- Light gates 2026-12-02 (C, D): reading, post card and Bluesky specs (180 files,
  2033 tests), prettier and eslint on the changed files, `check:static` steps,
  `design:inventory-check`. `check:i18n` Rule 2b fails only on 7 new Radio keys
  waiting for translation.
- Live test plan: [test_plans/radio-bluesky-ab.md](../../test_plans/radio-bluesky-ab.md).
- Light gates 2026-12-03 (E, F): `make test-changed` (204 files, 4386 tests), prettier
  and eslint on the changed files, every `check:static` step but `check:i18n` (15 new
  Radio keys waiting for translation), `design:inventory-check`, deep-link audit, help
  site check and build.
