# Provider parity and Native Twitter

Reviewed 2026-12-18. Start here after a handoff. The owner uses Mawkingbird daily. Keep existing accounts, routes, saves, preferences and mixed timelines usable throughout.

## Outcome

A developer adding a screen can ask what the reader can do with a post without knowing how each network authenticates, pages or writes. A reader can use Bluesky or Misskey as their primary network without inheriting surprising Mastodon defaults. A removable local Native build can merge public accounts through a separate private reader.

## Delivery order

| Sprint | User outcome | Dependency |
| --- | --- | --- |
| [P1](sprint1.md) | Home continues through filtered pages | First implementation |
| [P2](sprint2.md) | Watch offers appropriate conversations and playable media | Verify P1 in canary |
| [P3](sprint3.md) | Reopening posts preserves the issuing network and server | P2 scenarios |
| [P4](sprint4.md) | Shared interaction decisions across surfaces | P3 references |
| [P4.1](sprint4.1.md) | Browser journeys across Home, threads, Watch, Radio and Listen | P1–P4, before further refactoring |
| [P5](sprint5.md) | Mastodon participates in common feed paging | P1 contract |
| [P6](sprint6.md) | Twitter reads can change supplier without changing screens | P3 and P5 |
| [P7](sprint7.md) | Browser experiment retired | Decision recorded |
| [P7.1](sprint7.1.md) | Disposable local Native overlay | P6 |
| [P7.2](sprint7.2.md) | Structured public account data and local paging | P7.1 |
| [P8](sprint8.md) | Direct public account reader, transport unresolved | P7.2 |

P1, P2 and P3 shipped to canary in `1b0f7f64a4`, `f675edce6b` and `558b2e8bf5`. P4 pushed as `d11a492b56` but exceeded the Lite budget. P4.1 shipped the budget fix and browser suite as `d5d40d1263`. All five workflows passed. [P5](sprint5.md) reached canary as `64fb22bbfe`. Client validation failed on the Watch queue reload. [P6](sprint6.md) shipped the recovery link, supplier boundary and stronger queue test in `52231769be`. All four workflows passed. The owner retired the browser experiment. P7.1 and P7.2 passed the private Windows Native smoke and local scale tests in the separate mawkingbird_twitter checkout. No Nim, private tweets, personalized timeline, paid service changes or connector redesign. Private sprint commits are authorized. Hold all pushes and public commits. Feed Doctor still needs a separate investigation.

P8 is open. The third-party mirror was withdrawn. The private build reads local files only. See [P8](sprint8.md) for the direct acquisition review and [manual retest](../../test_plans/provider-parity-p8.md) for acceptance.

## Boundaries to preserve

- Keep the existing Mastodon-shaped Status view model. Add typed accessors around providerRef incrementally. Distinguish a post's origin, the acting identity, the playback resource and the data supplier.
- Leave protocols and cursors with adapters. Keep ordering, fairness, budgets and partial failures with the aggregator. Keep optional code lazy.
- Prefer small optional readers and actions. An unavailable action needs a reason or a suitable sign-in path. Respect moderation and build policy.
- Use Radio's isContinuous and recordingId as examples. A recording can have several social contexts. Singles remain useful without continuous playback. YouTube can keep its own discovery UI.
- Keep ordinary reads live. Keep metered operations and bulk account refresh separate from paging. More reads only the available local snapshot for this supplier.
- Work in ui/src/app unless a sprint explicitly involves the private host. Read AGENTS.md and applicable skills first. Never edit generated native/. Preserve the frozen sibling fork.

## Handoff and verification

Open the current sprint file, inspect git status and check the previous canary outcome. Paths below the UI are relative to ui/src/app. Use focused fixture tests for linked and primary Bluesky, Mastodon, Misskey, anonymous readers and relevant read-only sources. Assert unavailable actions as well as successful ones. Add permanent account-based procedures in test_plans/ using the live-test-plan skill when needed.

Run scoped light gates per AGENTS.md, log under log/, and leave heavy gates to Actions unless requested. Record gates, remaining risks and the next decision in the sprint handoff. P1's push is authorized. Do not assume later pushes are authorized.
