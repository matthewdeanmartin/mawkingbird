# Provider parity and Native Twitter

Reviewed 2026-12-18. Start here after a handoff. The owner uses Mawkingbird daily. Keep existing accounts, routes, saves, preferences and mixed timelines usable throughout.

## Outcome

A developer adding a screen can ask what the reader can do with a post without knowing how each network authenticates, pages or writes. A reader can use Bluesky or Misskey as their primary network without inheriting surprising Mastodon defaults. Twitter gets a replaceable read path if a desktop experiment proves viable.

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
| [P7](sprint7.md) | Measured Native browser feasibility decision | P6 for integration, isolated investigation can run earlier |
| [P8](sprint8.md) | Opt-in, read-only Twitter in merged Home | Positive P7 decision |

P1, P2 and P3 shipped to canary in `1b0f7f64a4`, `f675edce6b` and `558b2e8bf5`. P4 pushed as `d11a492b56` but exceeded the Lite budget. P4.1 shipped the budget fix and browser suite as `d5d40d1263`. All five workflows passed. [P5](sprint5.md) reached canary as `64fb22bbfe`. Client validation failed on the Watch queue reload. [P6](sprint6.md) includes a stronger navigation and persistence check alongside the local Twitter reader changes. Stop for owner review of the [P7 proposal](sprint7.md#proposal-for-review) before any experiment. Each sprint needs its own authorization for Git operations. Feed Doctor still needs a separate investigation.

## Boundaries to preserve

- Keep the existing Mastodon-shaped Status view model. Add typed accessors around providerRef incrementally. Distinguish a post's origin, the acting identity, the playback resource and the data supplier.
- Leave protocols and cursors with adapters. Keep ordering, fairness, budgets and partial failures with the aggregator. Keep optional code lazy.
- Prefer small optional readers and actions. An unavailable action needs a reason or a suitable sign-in path. Respect moderation and build policy.
- Use Radio's isContinuous and recordingId as examples. A recording can have several social contexts. Singles remain useful without continuous playback. YouTube can keep its own discovery UI.
- Keep ordinary reads live. Treat metered suppliers and expensive browser observations separately. Never trigger browser navigation from scrolling.
- Work in ui/src/app unless a sprint explicitly involves the private host. Read AGENTS.md and applicable skills first. Never edit generated native/. Preserve the frozen sibling fork.

## Handoff and verification

Open the current sprint file, inspect git status and check the previous canary outcome. Paths below the UI are relative to ui/src/app. Use focused fixture tests for linked and primary Bluesky, Mastodon, Misskey, anonymous readers and relevant read-only sources. Assert unavailable actions as well as successful ones. Add permanent account-based procedures in test_plans/ using the live-test-plan skill when needed.

Run scoped light gates per AGENTS.md, log under log/, and leave heavy gates to Actions unless requested. Record gates, remaining risks and the next decision in the sprint handoff. P1's push is authorized. Do not assume later pushes are authorized.
