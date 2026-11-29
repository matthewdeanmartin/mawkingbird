# mobile_for_i8n

Approved mobile-web roadmap for Mawkingbird Lite, 2026-11-29. Run light gates between sprints and stop for the owner to push after each pair. Comprehensive local checks wait until the end.

A reader on an English-heavy server should be able to find posts written in another language, decide how unfamiliar posts appear, and use the account they intended throughout a phone session. Changing the interface language changes menus and labels. Search criteria belong to the search.

## What prompted the work

- In a 375 px touch-browser check of the existing local build, Spanish and Arabic searches showed localized controls and a visible Translate action on an eligible English fixture post. Arabic used right-to-left layout. Lite Search offered one query field and a single page of mixed results. Filtering the first ten posts alone can miss a language entirely.
- Browser Back after searching for `aves` and then `trenes` restored the first URL while the field still said `trenes`.
- Shelf space for more settings is scarce on a phone. Lite has reader and data controls, while the interface-language picker and automatic translation settings live in the full app. The shared post card already supports manual translation and eligible automatic translation.
- The Lite profile displayed a name, handle and counts even when the account supplied a bio. Empty Inbox and Chat each displayed just a heading. The shell lacks an account switcher.
- First-account setup collects reading and posting languages. The separate onboarding cards ask about hiding posts and conditionally ask about automatic translation. The stored Hide preference starts off. The product requirement is an explicit three-way choice during onboarding.

## Delivery order

M1 and M2 shipped to Actions with 20 focused Search tests and 58 Settings and privacy tests passing locally. The protected Search label was translated into all 56 non-English locales. Both client builds on the first push stopped at the Lite budget, about 3.5 kB over 2,140 kB. [Client build run](https://github.com/matthewdeanmartin/mawkingbird/actions/runs/46316274231)

M3 and M4 passed client validation and Canary staging. Moving the report dialog behind its action brought the measured Canary Lite bundle to 2,132.12 kB. [Canary build and test deployment](https://github.com/matthewdeanmartin/mawkingbird/actions/runs/46318226628)

M5 and M6 are live on Canary at commit `4d4edc712f`. Profiles offer relationship and safety actions, Inbox supports follow requests and mentions, and Chat opens and replies to private conversations. The 12 new Lite labels were translated into all 56 non-English locales. After moving the image lightbox and quotes dialog behind their actions, the deployed build measured 2,130.54 kB against the 2,140 kB Lite limit. Client validation and deployment passed. M7 covers the remaining interface translations and the final review. [Canary deployment](https://github.com/matthewdeanmartin/mawkingbird/actions/runs/46320044747) · [Client validation](https://github.com/matthewdeanmartin/mawkingbird/actions/runs/46320044715)

B1 and B2 add the Bluesky-first phone journey. A 390 px Chromium run with only Bluesky identities used original-language search, posted and replied, acted on a profile, opened a mention, sent a private message and switched accounts. It recorded zero Mastodon API requests. The local Canary production build measured 2,123.35 kB against the 2,140 kB Lite limit. Real-account delivery is tracked in the [phone retest](../test_plans/bluesky-first-lite.md).

| Pair | Sprint | Phone journey |
| --- | --- | --- |
| 1 | M1 · Search and Back | Choose one original language before searching, facet loaded posts, open a result and go Back. |
| 1 | M2 · Lite Settings | Open the gear, change language, adjust reading basics and find account-scoped pseudonymity controls. |
| 2 | M3 · Onboarding and translation | Choose what happens to unfamiliar posts and change that choice later in Lite. |
| 2 | M4 · Account switching | Identify the active account and switch safely from a phone. |
| 3 | M5 · Profiles | Read a bio, follow someone or take a safety action directly from their profile. |
| 3 | M6 · Inbox and Chat | Act on a follow request, reply to a mention or start a direct conversation. |
| 4 | B1 · Bluesky-first reading | Enter Lite with a Bluesky account, switch accounts, page Home, search by original language and open a thread. |
| 4 | B2 · Bluesky-first interactions | Publish and reply, act on a profile, open a mention and send a private Bluesky Chat message. |
| Final | M7 · Interface translations | Translate the epic’s new and changed interface strings into all shipped UI languages. |

The Settings scope is language, existing everyday reading and data controls, and basic pseudonymity for the current account. Connector setup and bulk management are outside the epic. Search takes one original-language criterion per request. Combined language searches and a new exhaustive language catalogue are outside scope.

The prefilter offers the reader’s configured languages, with All languages as the initial view. Loaded-result facets can expose other languages encountered in a particular search. Existing readers keep their saved settings.

[Sprint tasks and acceptance checks](sprint/mobile_for_i8n.md) · [Existing Lite reading and account-isolation work](sprint/lite-and-offline-2026-11-29.md) · [Existing pseudonymity behavior](history/pseudonymity.md)
