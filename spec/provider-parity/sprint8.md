# P8 · Opt-in Native Twitter in Home

## Prerequisites

Review P7 evidence and owner decision. Confirm the private host exposes only approved operations. Leave unavailable builds and the existing commercial supplier unchanged.

## Work

1. Implement the P6 reader behind Native capability detection and a reversible rollout flag. Explain the selected account, last refresh, incomplete coverage and disconnect behavior. Start with manual refresh only.
2. Store a bounded account-scoped snapshot. Refresh writes to the store. Home paging only reads it. Deduplicate by stable tweet identity without collapsing separate social events. Never infer that an unseen tweet was deleted.
3. Reuse Status rendering, filtering, moderation, local saves, open-original actions and the merged Home selector. Show captured thread context only when actually available. Disable unavailable network writes. Do not route media through Plus.
4. Cancel on account changes, ignore late results and clear the appropriate browser session and local data on removal. Hiding the feature during an outage must preserve user choices. Review storage registry, Native command grants, design inventory, UI copy and test plans.

## Exit

Verify web isolation, unsupported host, empty and stale snapshots, offline recovery, cancellation, two identities, disconnect, restart and rollback. Scroll mixed Home without generating browser activity or paid requests. Confirm no credential material in logs, exports or app storage. Record the owner canary result and any deferred thread or media gaps. Further automation and writes require separate decisions.
