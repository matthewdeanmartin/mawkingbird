# Backlog grooming

Open the existing local viewer with `make -C spec open`. Its home page reads
`spec/backlog.json`; Markdown remains the detailed design and evidence library.
The viewer has no cloud service, account, write API or database.

The release target agreed on 2026-11-29 is a useful web and Native client that
can be left alone for six months. Native matters because direct local fetching
avoids owner-funded CORS service dependence. Preserve partial features that
provide value. Only recommend hiding a feature when its missing implementation
leaves no useful workflow. No features are hidden by this audit.

## Review a feature, not every document

Each catalogue item has a stable id, app area, status, attention level, summary,
remaining work, reviewed date, verification boundary, document links and source
evidence. Multiple items may cite one mixed roadmap. One item may group many
completed integration records. The first screen is **Needs your decision**;
choose **Release concern** to see candidates for readiness work. Filters are
kept in the URL so a view can be bookmarked.

- **Basically done:** the scoped implementation has evidence; extras are not
  automatic obligations. This is not a fresh live-test pass.
- **Needs live testing:** implementation exists but relevant acceptance is not
  recorded. Keep automated and manual evidence distinct.
- **Unfinished:** useful work exists with a concrete remaining gap.
- **Evolved:** later work changed or superseded the original scope. Read the
  summary before interpreting old checkboxes.
- **Parked:** already deferred or inactive by a recorded decision.
- **Suggested retirement:** a recommendation awaiting the owner. Never promote
  it to **Retired** without an explicit decision.
- **Reference:** historical evidence, not an active promise.
- **Needs review:** evidence is insufficient to classify confidently.

“Release concern” means investigate before unattended publication, not that
every historical issue is reproduced or every optional feature must be built.
Never infer abandonment from age, completion from filenames, or deployment from
old “pushed/uncommitted” prose. Check the current source, including
`../mawkingbird_native` for host behavior. Do not edit the generated `native/`.

## Keep it current

At a sprint stop, update only affected catalogue entries: what changed, what
remains, evidence and date. Record an owner decision in the entry before moving
it out of the decision queue. Keep links to superseded documents. New Markdown
not assigned to a feature appears under **Documents awaiting classification**;
it never silently inherits a done status.

Run the lightweight viewer checks:

```sh
uv run --no-project --no-build --with Markdown==3.7 python -X utf8 -m unittest discover -s spec -p 'test_*.py'
node --test spec/backlog.test.mjs
```

Run `make -C spec build` to regenerate the disposable local site. This is a small
Markdown renderer, not the Angular/SEO/Native build gate. No heavy gate or
publishing action is implied. Missing historical source paths are labelled in
the viewer rather than guessed or presented as current evidence.

Permanent manual procedures belong in `test_plans/`, operational instructions in
`ops/`, user help in `docs/`, and plans/evidence in `spec/`. Append dated test runs;
do not delete a procedure after completing it. The catalogue is curated through
source edits; browser controls filter it but do not save status changes.
