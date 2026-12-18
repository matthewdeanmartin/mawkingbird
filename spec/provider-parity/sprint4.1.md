# P4.1 · Full-client browser journeys

Pause provider refactoring before P5. A user should be able to start in one screen, act on a real post shape, and find the expected state on the next screen or after reopening the app.

## What was missing

The Radio browser script already exercises discovery, playlist editing, widgets and the dock. Lite has mobile reading and OAuth flows. Design stories exercise video links and feed controls. The missing coverage was the handoff between full-client screens, especially when a second network supplies the post.

| Start | What the reader does | What the journey checks |
| --- | --- | --- |
| Home | Favourite, read replies, undo in Thread, return and boost | Same post, correct write sequence |
| Home with two bookmark providers | Choose Mastodon, open the thread and remove the bookmark | The on-demand chooser opens both times and the native action goes to Mastodon |
| Mixed Home | Read past filtered Bluesky replies, open a film, return to a Mastodon thread | Following continues to the next cursor and both networks remain usable |
| Home audio | Play in Radio, switch to Listen, save and reopen a single | Real media time advances and the same recording plays after reload |
| Two Home recordings | Save both, make a playlist, reload and advance | Order survives and the audio source changes |
| External single | Save a Spotify link and play from Singles | Listen opens without offering continuous queue controls |
| Home video | Queue two films, watch the first, reply, reload the queue and advance | Correct Mastodon parent and visibility, second film opens |
| Attached video | Play and pause in Watch, then go back | Chromium decodes a local WebM and the originating post remains available |
| Public Bluesky video | Read the description and follow sign-in | Correct network and return destination, no post sent |
| Linked Bluesky on tablet | Read the entire description, reply inline and like | No vertical clipping, correct acting handle, OAuth account, parent, root and subject |
| Restricted Bluesky video | Open its thread and like the post | No reply composer, like still works |
| Shared Misskey posts | Open two communities with the same note ID, read replies and go back | The correct community answers each time without account credentials |

## Running the gate

From `ui/` after dependency installation, use a root-base production build. Git Bash on Windows needs `MSYS_NO_PATHCONV=1` before the build command.

```sh
npm run build:mockingbird -- --base-href /
npx playwright install chromium
npm run test:journeys:browser
```

The client-build workflow reuses the standalone build and Chromium installation. For one journey append `-- -g "playlist"`. For a stability check append `-- --repeat-each=2`. Each test starts with fresh browser storage. Failure traces and screenshots go to the OS temp directory under `mawkingbird/provider-journeys`.

`ui/scripts/provider-journeys.browser.mjs` drives the UI. `journey-fixture.mjs` serves the compiled client and intercepts HTTP and WebSocket traffic. The linked account uses the OAuth SDK's IndexedDB store and a synthetic signing key. The WAV and WebM are generated locally. YouTube and Spotify checks cover the handoff to their players. Live streaming, real login, Native transport and cross-browser playback remain outside this gate.

## Surprises and handoff

Local verification on 2026-12-18 passed the root production build, all 12 journeys twice with zero retries (24 passes in 47.9 seconds), 231 StatusCard and bookmark tests, six feed refinement browser cases, scoped Angular lint, Prettier, design inventory and static checks. The new workflow step still needs its first hosted run. Full suites and Native builds remain with Actions.

- P4 reached 2,141.52 kB in canary against Lite's 2,140 kB cap. StatusCard also ships in Lite. Deferring the bookmark-provider dialog required separating its type import so Angular could split the code. The local root build now measures 2,137.70 kB. Keep the existing budget.
- A synthetic token without a corresponding saved session produced two storage scopes for singles after a reload. The journeys seed the complete saved account. Investigate token-only migration separately before drawing conclusions about real accounts.
- A filled heart can appear before the provider accepts a like. The suite checks the outgoing record as well as the UI. The filtered-page journey verifies cursor use but does not measure the latency reported in P1.
- Stop after P4.1. Confirm the next canary build and browser gate before starting [P5](sprint5.md).
