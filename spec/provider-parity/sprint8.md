# P8 · Opt-in Native Twitter in Home

## Decision and current state, 2026-12-18

Use a private, direct reader of selected public X accounts. No mirror, paid proxy, screen scraper, Nim runtime or personal Home. The experimental mirror from private commit `3283721` was removed. Its NASA result proved the rendering path only. Its ignored cache and selection file remain separate from the reader. Its account IDs belong to a different service and must never enter a direct cache.

## Local Nitter review

Read the sibling REFERENCE/nitter checkout at `145ca9e`. This is a source review, not evidence that its live requests work today. No implementation was copied.

| Reference | Responsibility | Private reader gap |
| --- | --- | --- |
| src/experimental/parser/session.nim, src/auth.nim | Load existing OAuth or cookie sessions and track availability and limits | No local sign-in or session lifecycle. A pasted secret does not implement either. |
| src/api.nim, src/apiutils.nim, src/tid.nim | Resolve a handle, fetch a timeline by ID and cursor, handle request metadata and upstream failures | PublicAccounts is a Rust trait without a network implementation. The earlier anonymous widget 429 tested a different path. |
| src/parser.nim, parseGraphTimeline at line 878 | Parse multiple response layouts, pins, modules, conversation entries and bottom cursors | Our decoder supports simple entries under data.user.result. It misses data.user_result.result.timeline_response and grouped records. The source may omit the owner ID we require. Never relax owner checks just to make a sample pass. |

## Next verification steps

1. Exercise the alternate timeline envelope with synthetic data. Reject unknown owner, protected accounts and unrelated posts. Separate unavailable, expired authorization, rate limit and empty success. Preserve a successor for filtered pages.
2. Establish a supported direct read path for this client. Keep any user consent and sign-in local. No browser cookie export, tokens in chat, credential-bearing fixtures, session pools or challenge bypass. Stop on authorization failure. No fallback supplier.
3. Start with one public handle and one page. Verify original post IDs, owner and timestamps, then test a continuation and restart. Use the [manual plan](../../test_plans/provider-parity-p8.md). Estimate a refresh budget before widening to 20 accounts. A synthetic 6,000-account cache test says nothing about live capacity.
4. Pick one refresh owner. The retained SQLite scheduler is a standalone Node experiment with an injected reader. Its raw-shaped fixture records are unsuitable for caching network responses. Prefer normalized Rust events before persistence. Keep local page positions independent from source cursors.

Seven offline cache tests and the existing compiled Windows Home, More, restart and thread smoke passed after removal. No Rust rebuild, host grant or web change. Direct live tests are pending.

## Prerequisites

Review P7.1 and P7.2. The staged Windows build passed with local samples. Prove a reliable permitted public account source before enabling live refresh. Leave unavailable builds and the existing commercial supplier unchanged.

## Work

1. Implement a bounded refresh worker in the private crate. Resolve selected public account handles to stable IDs, preserve the previous good data on partial failure and prioritize active accounts. Respect supplier quotas. Keep the existing connector experience unchanged.
2. Store a bounded account-scoped snapshot. Refresh writes to the store. Home paging only reads it. Deduplicate by stable tweet identity without collapsing separate social events. Never infer that an unseen tweet was deleted.
3. Reuse Status rendering, filtering, moderation, local saves, open-original actions and the merged Home selector. Show captured thread context only when actually available. Disable unavailable network writes. Do not route media through Plus.
4. Cancel on account changes, ignore late results and clear the appropriate local data on removal. Hiding the feature during an outage must preserve user choices. Review storage registry, Native command grants, design inventory, UI copy and test plans.

## Exit

Verify web isolation, unsupported host, empty and stale snapshots, offline recovery, cancellation, two identities, disconnect, restart and rollback. Scroll mixed Home without triggering remote reads or paid requests. Confirm no credential material in logs, exports or app storage. Record the owner canary result and any deferred thread or media gaps. Further automation and writes require separate decisions.
