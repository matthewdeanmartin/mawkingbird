# Slovenian community starter pack

Imported 12 reviewed Slovenian-speaking people from the sibling source catalogue
into the local app checkout. “Ljudje, ki pišejo slovensko” covers multiple topics;
residence and nationality do not affect eligibility. This is the owner's scoped
community rubric: ordinary public participants, at least ten distinct people,
grounded recent language use, and no blanket rejection for incorrect index flags.

Data lives in `ui/src/app/discovery/starter-catalog.generated.json`, under
`catalog-sl-community-voices`. Added all 38 Slovenian starter controls to
`starter-pack-ui.json` and regenerated `ops/engineering/starter-locale-coverage.md`.
Global interface dictionaries and locale registration needed no new translation.
No new network calls, public SEO pages or Native changes.

Full curation evidence and costs are summarized in the sibling
`mawkingbird_starters/spec/feed-builder/language-community-europe-2026-11-29.md`.
Private raw posts, rejected candidates and review receipts were not copied here.

Passed catalogue/import and locale coverage checks, two importer/coverage tests,
21 focused tests in `starter-collection.spec.ts`, `starter-pack-text.spec.ts` and
`bundled-starter-kits.spec.ts`, plus i18n extraction/check. Heavy gates remain for
the owner's later CI run. Existing packs, including Danish's Feed Builder edition,
remain. No commit, push or deployment.
