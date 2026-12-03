# Radio and Bluesky: play Bluesky posts in Radio

Build: /test/ preview or /canary/ with this change. Accounts: a Bluesky test account
(Bluesky sign-in), and a Mastodon test account with the Bluesky connector on.

Automated tests already cover: Bluesky link parsing, the Play in Radio and Save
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

## Findings
(Owner fills this in.)
