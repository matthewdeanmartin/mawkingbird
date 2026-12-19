# Generic connector

Planned 2026-12-18. Start here after a handoff.

## Outcome

Mawkingbird reads posts from any social network through a **connector**: a small local server that someone writes for their network of choice. The public app ships the protocol, its documentation, an example connector and a conformance checker. It ships no network-specific connector. Without a paired connector the app behaves exactly as if the feature did not exist.

The owner's own Twitter connector lives in the private `mawkingbird_twitter` repo and is never redistributed. "If people want a Twitter connector, they'll have to vibe code their own."

This is client-side federation: the reader's client gathers posts from other networks. It is not server-to-server federation like ActivityPub.

## Decisions (owner, 2026-12-18)

- **Out-of-process connector, any language.** A connector is a local HTTP server. The contract is `connector/proto/mawkingbird/connector/v1/connector.proto`. The wire format is the [Connect protocol](https://connectrpc.com/docs/protocol): a unary call is `POST /<service>/<Method>` with a JSON body. Browsers, Rust and `curl` call it with no protobuf tooling. Go servers use connect-go, which also serves gRPC and gRPC-Web from the same handler.
- **Web and Native both work.** The web build calls `http://127.0.0.1:<port>` directly. Browsers allow plain HTTP to loopback from an HTTPS page. Native forwards through one narrow Rust command (C3).
- **Security posture is light by choice.** A pairing token (`Authorization: Bearer`) plus a CORS allowlist. The owner is not worried about local auth. Connectors answer the Chrome Private Network Access preflight. A Host-header check against DNS rebinding is recommended in the docs and done in the example, not required.
- **Read-only first.** Version 1 has info, timeline, account, account posts and single post. Writes come later as new RPCs behind new capabilities. Unadvertised RPCs answer `unimplemented`.
- **The connector owns the follow list.** The app asks for a merged timeline. The connector fetches, paces and caches in the background. The app never learns how the network authenticates or what it costs.
- **Remove built-in Twitter.** After the machinery works, delete TwitterAPI.io and the rest of `connections/twitter/` from the public app (C4). Unbird, importing your own archive, stays.
- **The private connector has two Twitter backends:** TwitterAPI.io (C5) and the GraphQL/cookie route translated from `REFERENCE/nitter` at `145ca9e` (C6). Running it as a Windows logon task is fine because it is never redistributed.

## Delivery order

| Sprint | Outcome | Repo |
| --- | --- | --- |
| [C1](sprint1.md) | The protocol, developer docs, an example Go connector and `connector-check` | mawkingbird `connector/` |
| [C2](sprint2.md) | The web app pairs a connector and shows its timeline in Home | mawkingbird `ui/` |
| [C3](sprint3.md) | Native forwards connector calls; help page; profile and single post | mawkingbird_native, mawkingbird |
| [C4](sprint4.md) | Built-in Twitter and TwitterAPI.io leave the public app | mawkingbird, mawkingbird_native |
| [C5](sprint5.md) | Private Twitter connector: server, cache, follow list, TwitterAPI.io backend, logon task | mawkingbird_twitter |
| [C6](sprint6.md) | GraphQL/cookie backend translated from Nitter | mawkingbird_twitter |

Work in pairs (C1+C2, C3+C4, C5+C6) and stop after each pair, per AGENTS.md.

C1 and C2 were pushed as `57bab098d9`, and Actions passed after re-running one flaky Lite browser test. C3, C4 and C5 were built on 2026-12-18 at the owner's request ("do next 3 sprints"). They are uncommitted in mawkingbird, mawkingbird_native and mawkingbird_twitter. Before pushing mawkingbird, run `make deploy-source` in mawkingbird_native so the `native/` mirror has `local_connector_call`. C6 is next.

## Boundaries to preserve

- No connector configured means no change: no requests, no menu rows, no Home chip, no bundle weight in the root or Lite chunks. Keep connector code lazy.
- Ids are namespaced `cx:<connectorKey>:<postId>` so they never collide with Mastodon ids in id-keyed caches. Connector posts are `serverKnowsStatus() == false`.
- Connector text is plain text. The app escapes it and builds links itself. A connector cannot inject HTML.
- Never edit generated `native/`. Every new network call needs the native-transport skill.
- Nothing about any specific network goes into the public protocol or docs. Twitter, X, Nitter and TwitterAPI.io are not mentioned in the public connector docs.
