# Lite and offline: mobile reading reliability

Worktree: `mawkingbird-lite-and-offline`, branch `codex/lite-and-offline`, based on
`b942609757`. The owner subsequently authorized integration into local main,
commit message `lite work`, and heavy gates/bundle repairs in main after the
composer bot finished. No push is authorized.

## Confirmed owner direction

- Lite is an offered fallback for poor connectivity; never force the switch.
- Prioritize cached reading over offline writing. Preserve existing outbox behavior.
- Mobile web is the target. PWA installation and desktop-specific work are excluded.
- Add automated tests, including Playwright. Owner testing will be organic over the
  coming months, not a required manual acceptance gate.
- Preserve the later live-by-default corrections in `low-bandwidth-offline.md`.
- Restore the pages already loaded and the reading position, within a bounded
  cache. No prefetch. Fresh posts should be offered without moving the reader.
- First scope: Home, visited threads/profiles, reload recovery and account isolation.
- Targeted production builds and browser tests are authorized where necessary;
  unrelated heavy suites are not.

## First fixes and evidence

- Four new LiteStore regression tests failed before the fix: deferred work after
  an account switch and late page, thread and disk-cache answers could populate
  the new account's remembered posts. Held reads now capture their account owner
  before asynchronous work and check it before starting or accepting results.
- A new component regression failed before the fix: a failed context refresh
  replaced already-loaded thread replies with an empty conversation. Failures now
  retain the conversation and expose the existing Retry status.
- Lite saves loaded Home/profile windows, cursors and post/viewport anchors in
  the existing account-scoped read cache. A window retains up to 200 posts around
  the anchor, with a cursor corresponding to the last retained post; pending
  new posts are separately bounded to 200. Visited thread and profile values are
  saved too. Entries share the existing 25 MB eviction budget and per-account
  cleanup. No new database or browser-storage key, and no content prefetch.
- Scroll/visibility/navigation checkpoints save progress before a tab is discarded.
  Feed restoration waits for the saved content to render before restoring its offset.
- Browser tests reproduced an offline banner covering the bottom Load more control.
  Lite now reserves bottom space while that banner is shown.
- Browser tests reproduced offline startup failures: build hashes may contain
  lowercase letters, hyphens and underscores, and boot/locale resources loaded
  before worker registration were never saved. The worker now recognizes those
  hashes and saves the already-used shell resources along with loaded chunks.
- New Playwright entry point: `cd ui && npm run test:lite:browser`. Requires a
  production `build:mockingbird` first. Uses Chromium at a touch/mobile viewport
  and a real local HTTP fixture, with the production worker and IndexedDB.
  Covers thread refresh failure, Home offline reload with three loaded pages and
  exact reading offset, refresh without duplicate displayed posts, failed older-page
  loading, account isolation with overlapping IDs, and reopening visited threads
  and profiles offline. Added to the existing client-build workflow after its
  production build and Chromium installation; no extra build job.

## Verification, 2026-11-29

- 74 focused unit/component tests passed (Lite directory, read cache, worker).
- Five Playwright mobile Chromium scenarios passed together, 37.2 seconds while
  the final light checks were running. No request fulfillment mocks API responses;
  an actual local server allows browser offline mode to cut off the network.
- Static checks, scoped ESLint, design inventory and `git diff --check` passed.
- Production build passed, including existing startup and Lite bundle budgets.
  The final worker hash adjustment was copied directly from `public/sw.js` into
  that build for browser testing: this asset ships unchanged, so recompiling Angular
  for the worker-only correction was unnecessary. Final defensive snapshot validation
  was covered by the focused TypeScript/unit run.
- Full application tests, other browser suites, Native builds and integration gates
  remain with Actions. No tests removed and no formatting gate added to CI.

## Practical scope

Durable post-offset restoration applies to Home/profile feed windows. Thread text
and replies reopen from disk; a separate deep thread scroll-position feature was
not added. Reconnection coverage explicitly refreshes the visible feed and checks
the fresh-post offer; it does not claim a new automatic reconnect polling feature.
The full app's live-read policy and existing outbox behavior are unchanged.
Chromium fixtures establish automated evidence, not a real-phone field trial.
The owner will provide organic feedback while using the app; no manual test gate.

## Validation environment

Node 26.13.1 is isolated in OS temporary storage; the machine default is unchanged.
Tests use `NODE_OPTIONS=--no-experimental-webstorage` so jsdom owns browser storage,
and a worktree-specific `MAWKINGBIRD_ARTIFACTS` directory in OS temp. Gate logs live
in this worktree's ignored `log/` directory.

No tests removed. No Native source or endpoints changed. No field trial claimed.
