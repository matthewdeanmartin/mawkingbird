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

## Main integration and bundle repair, 2026-11-29

- Integrated after the owner's confirmation that the composer bot had finished.
  Main merge commit: `e8204b8e4c`, message `lite work`, no co-signature or push.
  Subsequent gate repairs are in the main checkout; the documentation bot's
  `ops/`, `docs/` and help-navigation changes are left alone.
- Both production builds pass. Public startup fell from 933,635 to 905,014 bytes;
  Lite's total fell from 2,139.51 to 2,110.89 kB. Limits remain 1 MB and
  2,140,000 bytes. Startup still exceeds the separate 900 kB warning threshold.
- Moved 195 developer classification explanations to test-only storage-registry
  notes. Verified every explanation and runtime classification against the committed
  version; all match exactly. The existing explanation test still checks every key,
  and now also rejects orphan explanations. The bundle gate rejects these notes
  or Lite reading modules entering default startup. Six bundle-report tests pass.
- Five production mobile Chromium journeys pass in main (28.6 seconds). Scoped
  storage/isolation/setup tests: 70 pass. Copy/disclosure/connection tests: 124 pass.
  Static checks and scoped lint pass after repairs.
- Full application run: all 11,784 tests pass; coverage is 78.56% statements,
  74.86% branches, 71.03% functions and 81.19% lines, all above their floors.
  The subsequent manifest audit passes against that same green report; no full
  suite rerun was needed for audit-ledger edits. Manifests were generated by the
  passing audit tools, never edited by hand.
- Updated stale copy assertions without removing disclosure or behavior checks.
  Account-setup routing tests now supply a local verification response instead of
  making real HTTP requests, which caused five 30-second timeouts in the full run.
- The library gate passes 385 tests. Its removal audit records two existing Urdu
  expectation replacements: unsupported-writing and unknown-language cases now
  assert supported Urdu. The existing Apps-label test rename is also declared in
  `ui/test-removals.md`. These are replacements/renames, not deleted coverage.
- The full manifest also reconciles 20 existing locale-test identities: 16
  browser-locale cases now assert production support, Hindi is production-enabled,
  Arabic direction became a four-language parameterized test, tool indexes are
  checked against their explicit registry, and language coverage now checks actual
  prose detection. Each old identity, running replacement and reason is recorded
  individually. Total reconciled identities across both manifests: 23.
- Production dependency audit remains red: 14 high findings from Zod 3 in the
  Bluesky dependency chain (GHSA-mrhx-c7xc-m3w5). Current upstream packages still
  require Zod 3; the advisory's patched release is Zod 4.6.6. No incompatible major
  override, audit suppression or budget increase was used.
- Remaining suites left to their normal Actions/occasional workflow: full design
  verification, broad browser/deep-link suites, SEO, integration and Native builds.
  No deployment, push or additional commit followed these main-checkout repairs.

## Default-experience boundary review

This is source inspection plus the production bundle report, not a new desktop
browser journey. For a reader who never chooses Lite:

- The new visible entry is inside the Apps dropdown. No automatic switch, install
  prompt, alternate feed layout or Lite scroll-restoration handler was added to the
  full app. Lite reading modules stay lazy; only the existing `lite-mode.ts` helper
  appears in startup (3,704 minified bytes). Settings preloading does not preload Lite.
- The existing slow-connection offer is not restricted to mobile. It requires a
  Mastodon session, a currently bad measurement and two complete bad minute buckets,
  and respects dismissal. A slow server can still produce poor measurements on a
  fast connection; this remains a possible unwanted desktop prompt, not a new
  automatic-mode policy.
- A deliberate Lite choice persists in sessionStorage for that tab, including
  reloads and potentially browser-restored tabs. The Full app action clears it.
  Ordinary full-app links with Lite twins redirect only while that choice is on.
- Offline shell caching already runs across the production web app. This change
  fixes its hashed-file matching and saves already-loaded boot/locale assets after
  registration, so full-app visits can also incur those background asset requests
  and Cache Storage writes. Navigations and unhashed assets remain network-first;
  hashed assets are immutable/cache-first. API requests pass through the worker.
- The existing global read-cache interceptor still saves selected reads and uses
  the live network while online, with disclosed fallback on qualifying failures.
  That behavior predates this pass. New Lite snapshots do not change it or prefetch
  content. After using Lite, its snapshots share the existing 25 MB read-cache
  budget, so eviction can affect other saved copies, never the live response policy.

The remaining product boundary to consider separately is whether desktop should
ever receive the automatic Lite offer. This pass preserves the agreed offer-and-choose
behavior rather than silently changing it during the review.
