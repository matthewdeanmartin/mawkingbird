# European community starter packs

Imported ten additional community starter packs into the local catalogue, after
the owner authorized broader language discovery. Existing topic kits and Feed
Builder exports were preserved. Slovenian's previously imported 12-member pack
remains available. No commit, push or deployment.

| Language | Members |
| --- | ---: |
| Slovak | 15 |
| Portuguese | 15 |
| Bulgarian | 13 |
| Latvian | 15 |
| Greek | 14 |
| Hungarian | 15 |
| Norwegian Bokmål | 15 |
| Lithuanian | 15 |
| Catalan | 13 |
| Esperanto | 15 |

Romanian did not reach the ten-member minimum and was not imported. Every new
pack above contains people; the owner's allowance for up to two suitable
institutions was not needed. Eligibility concerns actual language use worldwide,
not residence. Existing UI locales were used; no new locale was registered.

The bundle is `ui/src/app/discovery/starter-catalog.generated.json`, using
`catalog-<language>-community-voices` identifiers. Added missing native starter
controls to `starter-pack-ui.json`, reused existing translations, and regenerated
the legacy catalogue locale-coverage report. There are now 139 catalogue packs
across 30 catalogue languages, in addition to existing Feed Builder editions.

Only selected public member handles/display profiles were imported. Candidate
and rejection notes, raw posts, social-graph lists, model receipts and account-level
QA remain in the private source repository. This note intentionally contains no
candidate identities. The source report is
`mawkingbird_starters/spec/feed-builder/language-community-network-2026-11-29.md`.

Passed source evidence/export validation, catalogue schema/import and locale/
placeholder checks, two importer/coverage tests, 21 focused starter UI tests,
i18n extraction/check, formatting and whitespace checks. No tests removed. Heavy
builds/browser suites remain for the owner's later CI run. No new endpoints,
Native changes or public SEO pages were added.
