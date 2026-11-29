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

M1 and M2 are implemented locally. The first sprint passed 20 Lite page tests, scoped lint, design inventory and i18n checks. The second passed 58 focused tests across Lite and full-app pseudonymity, static checks, scoped lint, design inventory and the deep-link audit. The new mobile browser scenario was discovered locally and awaits execution on the owner's push, along with the production build and bundle budget. The protected Search label was translated into all 56 non-English locales during M1.

| Pair | Sprint | Phone journey |
| --- | --- | --- |
| 1 | M1 · Search and Back | Choose one original language before searching, facet loaded posts, open a result and go Back. |
| 1 | M2 · Lite Settings | Open the gear, change language, adjust reading basics and find account-scoped pseudonymity controls. |
| 2 | M3 · Onboarding and translation | Choose what happens to unfamiliar posts and change that choice later in Lite. |
| 2 | M4 · Account switching | Identify the active account and switch safely from a phone. |
| 3 | M5 · Profiles | Read a bio, follow someone or take a safety action directly from their profile. |
| 3 | M6 · Inbox and Chat | Act on a follow request, reply to a mention or start a direct conversation. |
| Final | M7 · Interface translations | Translate the epic’s new and changed interface strings into all shipped UI languages. |

The Settings scope is language, existing everyday reading and data controls, and basic pseudonymity for the current account. Connector setup and bulk management are outside the epic. Search takes one original-language criterion per request. Combined language searches and a new exhaustive language catalogue are outside scope.

The prefilter offers the reader’s configured languages, with All languages as the initial view. Loaded-result facets can expose other languages encountered in a particular search. Existing readers keep their saved settings.

[Sprint tasks and acceptance checks](sprint/mobile_for_i8n.md) · [Existing Lite reading and account-isolation work](sprint/lite-and-offline-2026-11-29.md) · [Existing pseudonymity behavior](history/pseudonymity.md)
