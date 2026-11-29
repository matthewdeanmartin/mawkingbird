# Release-readiness review, 2026-11-29

The owner wants to publish web and Native and leave them alone for six months.
The task is dependable everyday use, not parity with every competitor. Native
is an important alternative to funding hosted CORS traffic. Useful partial
features stay. Retirement recommendations require an owner decision.

The feature catalogue in `backlog.json` is the current assessment layer. The
viewer groups all earlier specification Markdown into 32 feature families;
some mixed roadmaps belong to more than one family. Permanent test procedures
have moved to [test_plans](../test_plans/README.md).

## Concrete findings

| Area | Current evidence | Consequence |
| --- | --- | --- |
| Misskey basics | [API](../ui/src/app/connections/misskey/misskey-api.ts) and [private host](../../mawkingbird_native/src-tauri/src/misskey.rs) implement core reads and social writes. | The old roadmap opening substantially understates completion. |
| Misskey Native attachments | The client sends FormData to `drive/files/create`; the Native JSON interceptor does not carry multipart files and Rust excludes that operation (including a rejection test). | A concrete missing everyday desktop capability, not an optional parity ambition. |
| Misskey Native translation | Client uses `notes/translate`; the host allow-list excludes it. | Server translation cannot use this Native request path. Other translation engines have separate behavior; do not claim all translation is broken. |
| Misskey live feeds | [Native platform HTTP](../ui/src/app/platform/http/platform-http.native.ts) supplies bounded polling, selected by the streaming service. | WebSocket prohibition alone is not a missing-feature finding. The fallback exists. |
| Misskey bookmark moves | [Move handler](../ui/src/app/reading/bookmarks/bookmarks.ts) special-cases anonymous and Bluesky, then calls Mastodon unbookmark. | The older comments audit still identifies a concrete provider mismatch. Fix and test the source removal before calling this workflow complete. |
| Blog | The pitch says nothing built; [sprint evidence](sprint/blog-2026-11.md) checks all ten sprints and code contains reading/writing/cross-post modules. | Reclassify the pitch; do not rebuild it. |
| Forum and Radio | Later sprint evidence and current feature modules implement useful first versions and revised UX. | Preserve those versions; distinguish proposed extensions. |
| Pending account setup | Current [state](../ui/src/app/accounts/setup/setup-state.ts) describes intro drafts and server writes explicitly. | The old audit's wording is partly superseded; do not claim queued profile replay is implemented. |
| Plus | The feature flag is test-only; the old paywall plan says production is inactive. | No billing activation is needed for this grooming task. Hosted cost exposure still needs its own review. |

## Recommended disposition

Treat Native capability gaps, core network acceptance, unreliable-network
delivery and provider-specific moderation as release concerns. Keep growth
experiments, expanded parity, synchronized Watch rooms and new learner tools
separate. The catalogue proposes retiring or parking ambitions; it does not
implement those decisions or remove any app feature.

The old owner-task page includes dated push requests, troubleshooting and
dictionary upkeep assumptions. It is historical input, not a current queue of
orders. Verify ongoing upkeep against actual tooling and requirements before
promising six months without intervention. This review does not establish
current production health, Cloudflare charges, traffic capacity, credential
expiry or live third-party compatibility.

## Evidence boundary

This is a source-and-document reconciliation. All existing spec Markdown was
inventoried and grouped; implementation records and relevant source were
sampled by feature, with a closer trace of Misskey through the actual sibling
host. It is not a line-by-line certification of every feature, a complete
endpoint parity audit, or a new execution of the permanent manual plans.
“Basically done” describes recorded scope, not deployment or fresh acceptance.

Follow [the grooming runbook](../ops/BACKLOG_GROOMING.md) to keep the catalogue
current. No app fixes, release, commit or push are part of this change.
