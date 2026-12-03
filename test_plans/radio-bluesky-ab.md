# Radio and Bluesky: play Bluesky posts in Radio

Build: /test/ preview or /canary/ with this change. Accounts: a Bluesky test account
(Bluesky sign-in), and a Mastodon test account with the Bluesky connector on.

Automated tests already cover the Bluesky feed calls (mocked), the HLS hand-off (mocked hls.js), and: Bluesky link parsing, the Play in Radio and Save
single buttons on a Bluesky post card, fetching a Bluesky post when Radio opens
cold, and Bluesky hashtags counting for the music check. This plan checks the real
network and the real YouTube player.

## Setup
- Find (or post from a test account) a Bluesky post with a YouTube link that is
  not about music, and one tagged #nowplaying with a YouTube link.

## Steps
- [ ] 1. Sign in with Bluesky. Open the non-music YouTube post in Home. Expect
  **Play in Radio** and **Save single** under the post.
- [ ] 2. Press **Play in Radio**. Expect the miniplayer to open and the video's sound
  to play (allow YouTube if asked).
- [ ] 3. Reload the page while on `/radio?play=…` before it redirects (or paste a
  `/radio?play=https://bsky.app/profile/…/post/…` link into a new tab). Expect the
  same track to start, not "Could not open that post".
- [ ] 4. Press **Save single** on the #nowplaying post. Expect "Saved" on Singles.
  Reload Singles. Expect the single is still listed and plays.
- [ ] 5. Add that single to a new playlist, reload, play the playlist. Expect it plays.
- [ ] 6. Open Studio. Expect the Mastodon sign-in message, no error.
- [ ] 7. Sign in with the Mastodon account (Bluesky connector on). Find a Bluesky
  post in a mixed timeline with a YouTube link. Repeat step 2. Expect the same.
- [ ] 8. A Mastodon post with a non-music YouTube link: expect **Play in Radio** now
  shows and plays as audio.
- [ ] 9. Native (if a build is ready): repeat steps 2 and 3.

### Find singles on Bluesky
- [ ] 10. Signed in with Bluesky, open Singles > Find. Expect the **Bluesky** tab
  selected first, with "Look in" set to Home. Press **Find audio**. Expect posts with
  music links from your Bluesky home, and progress counting API calls.
- [ ] 11. Look in **Account**, enter a Bluesky handle that posts music. Expect only
  that account's posts, no replies.
- [ ] 12. Look in **Hashtag**, enter `nowplaying`. Expect matching Bluesky posts.
- [ ] 13. Look in **Feed or list**. Expect your saved feeds and lists by name; scan one.
- [ ] 14. Signed in with Mastodon and the Bluesky connector on: expect the Bluesky tab
  after the Mastodon tabs; Home on it scans Bluesky, not Mastodon.
- [ ] 15. Signed in with Mastodon and no Bluesky connection: expect no Bluesky tab.

### Bluesky music videos as audio (web only)
- [ ] 16. Find a Bluesky post tagged #music (or #nowplaying) with its own video. Expect
  **Play in Radio** under it. Press it. Expect the sound in the miniplayer, no picture.
  Check Chrome or Edge, Firefox, and Safari.
- [ ] 17. A Bluesky video post with no music tag: expect no Play in Radio.
- [ ] 18. Native: expect no Play in Radio on the post from step 16.

### Loose ends (Sprint E)
- [ ] 19. Find singles > Links: paste a `bsky.app` post link with a music link. Expect it listed.
- [ ] 20. Save a Bluesky single into a playlist, publish the playlist as a Mastodon thread,
  then open the thread's player link in a private window. Expect the Bluesky track present.
- [ ] 21. Play a single whose file is gone (or a Bluesky music video in a browser that
  can't play it). Expect "This recording could not be played." in the miniplayer.
- [ ] 22. Signed out, Singles > Find: expect a Bluesky tab asking for one account; scan one.

### Threads, Share and Studio on Bluesky (Sprint F) — use a test account, this posts
- [ ] 23. Bluesky sign-in: open a playlist with 3 tracks (one from a Bluesky post, one
  from a Mastodon post) > Share > A thread, one reply per track. Expect no visibility
  choice and the note that Bluesky posts can't be edited. Publish.
- [ ] 24. On bsky.app, expect the root with the name and a short Mawkingbird link, then
  replies: the Bluesky track's reply quotes its post; the Mastodon track's reply links it.
- [ ] 25. Open the root's Mawkingbird link signed out. Expect the playlist to load and play.
- [ ] 26. Remove the middle track, Share > Update thread. Expect two deletions and one new
  reply on bsky.app; rename the playlist and expect the thread unchanged.
- [ ] 27. Playlists > Find > Find my playlist threads: expect the thread (or another
  Bluesky self-reply thread with music) offered; adopt one.
- [ ] 28. Playlists > Find, account `name.bsky.social`: expect their Bluesky playlists.
- [ ] 29. Mastodon sign-in with the Bluesky connector: Share > thread shows "Post the
  thread on" with Mastodon and Bluesky.
- [ ] 30. Bluesky sign-in without a Mastodon connector: Studio shows Connect Mastodon.
  Connect one, return: Studio works and posts audio to that Mastodon account.

## Findings
(Owner fills this in.)
