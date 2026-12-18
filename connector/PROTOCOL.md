# Mawkingbird connector protocol, version 1

A **connector** lets Mawkingbird read posts from a network it does not support itself. It is a small HTTP server that you run on your own computer. It fetches posts from the network however that network allows, and hands them to Mawkingbird in one common shape.

This is client-side federation. Your reader gathers posts from several networks. No server pushes anything to another server.

Mawkingbird ships no connectors for specific networks. You write the one you want, or use one somebody else wrote. This document is the whole contract. You can use any language that can serve HTTP and JSON.

## The parts

| Part | Where |
| --- | --- |
| The schema, authoritative | [`proto/mawkingbird/connector/v1/connector.proto`](proto/mawkingbird/connector/v1/connector.proto) |
| A complete example in Go | [`examples/fakefeed/`](examples/fakefeed/) |
| A conformance checker | [`cmd/connector-check/`](cmd/connector-check/) |
| HTTP rules as Go middleware | [`kit/`](kit/) |

## Transport

Mawkingbird speaks the [Connect protocol](https://connectrpc.com/docs/protocol) with JSON. For the calls in this version, that means:

- Every call is `POST http://127.0.0.1:<port>/mawkingbird.connector.v1.ConnectorService/<Method>`.
- The request has `Content-Type: application/json` and `Connect-Protocol-Version: 1`. The body is a JSON object, and may be `{}`.
- Success is HTTP 200 with a JSON object.
- An error is a non-200 status with a body like `{"code": "not_found", "message": "no such post"}`.

You do not need protobuf tooling. Field names in JSON are the lowerCamelCase form of the names in the schema: `next_cursor` becomes `nextCursor`. Enums are their names as strings, such as `"CAPABILITY_TIMELINE"`. Leave out fields you have no value for. Accept unknown fields in requests and ignore them, because later versions may add some.

In Go, [connect-go](https://connectrpc.com/docs/go/getting-started) generates the server from the schema. The same handler also serves gRPC and gRPC-Web. The example uses it.

| Error code | HTTP | When |
| --- | --- | --- |
| `unauthenticated` | 401 | Missing or wrong pairing token |
| `permission_denied` | 403 | Origin or Host not allowed |
| `invalid_argument` | 400 | Bad cursor, bad request |
| `not_found` | 404 | No such account or post |
| `unimplemented` | 501 | An RPC you do not advertise |
| `unavailable` | 503 | The network is unreachable or rate limited right now. Mawkingbird retries later |

## Running on the reader's computer

- **Listen on loopback only:** `127.0.0.1`. Never `0.0.0.0`.
- **Pairing token.** Generate a long random token and show it to the user once, at startup or in your settings. Every request except a CORS preflight must carry `Authorization: Bearer <token>`. Otherwise answer 401 `unauthenticated`. The user pastes the address and token into Mawkingbird under Settings → Connections.
- **CORS.** The web version of Mawkingbird calls your connector from its own origin. Allow only the origins the user configures, by default `https://mawkingbird.com` and `http://localhost:4200`. Never answer `*`. For an allowed `Origin`, send `Access-Control-Allow-Origin: <that origin>` and `Vary: Origin`. Answer a preflight (`OPTIONS`) without requiring the token, with:
  - `Access-Control-Allow-Methods: POST, GET, OPTIONS`
  - `Access-Control-Allow-Headers: Authorization, Content-Type, Connect-Protocol-Version, Connect-Timeout-Ms`
  - `Access-Control-Allow-Private-Network: true` when the request has `Access-Control-Request-Private-Network: true`. Chrome asks for this before a public website may reach your computer.
- **Requests with no `Origin` header** come from the desktop app or from tools like `curl`. Allow them. The token still applies.
- **Host check (recommended).** Refuse requests whose `Host` header is not `127.0.0.1:<port>` or `localhost:<port>`. This stops a website that points its own domain at 127.0.0.1 (DNS rebinding).

The desktop app calls `127.0.0.1` from its own process, so CORS does not apply to it. The web app calls it from the browser. Browsers allow a secure page to call plain `http://127.0.0.1`. They block other plain-HTTP hosts, including `.local` names, so do not offer one.

## Calls

### GetInfo: always implemented

```bash
curl -s http://127.0.0.1:7460/mawkingbird.connector.v1.ConnectorService/GetInfo \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -H 'Connect-Protocol-Version: 1' -d '{}'
```

```json
{
  "protocolVersion": 1,
  "name": "Garden Club connector",
  "version": "0.3.1",
  "network": "Garden Club",
  "badge": "Garden Club",
  "capabilities": ["CAPABILITY_TIMELINE", "CAPABILITY_ACCOUNT", "CAPABILITY_ACCOUNT_POSTS", "CAPABILITY_POST"]
}
```

`badge` is shown on every post card. Keep it to 16 characters or fewer. List only what you implement. Answer `unimplemented` for the rest. Mawkingbird hides features that a connector does not list.

### GetTimeline: `CAPABILITY_TIMELINE`

Request: `{"cursor": "", "limit": 20}`. Response: `{"posts": [Post…], "nextCursor": "…"}`.

These are recent posts from the accounts the connector follows, newest first. **The connector owns the follow list.** Mawkingbird never sends one. How the user chooses accounts is up to you: a config file, your own settings page, or the network's own follow list.

Mawkingbird calls this whenever Home opens or the reader scrolls. Serve it from your own cache, and fetch from the network in the background at a pace the network tolerates. A timeline call that waits on the network makes Home slow and can get the user rate-limited.

### GetAccount: `CAPABILITY_ACCOUNT`

Request: `{"id": "1001"}` or `{"handle": "alice"}`, exactly one. Response: `{"account": Account}`. Use `not_found` for an unknown account and `invalid_argument` when neither or both are set.

### ListAccountPosts: `CAPABILITY_ACCOUNT_POSTS`

Request: `{"accountId": "1001", "cursor": "", "limit": 20}`. Response: `{"posts": [Post…], "nextCursor": "…"}`. Every post's author is that account. Its reposts are posts whose author is the account and whose `repostOf` is the original.

### GetPost: `CAPABILITY_POST`

Request: `{"id": "500120"}`. Response: `{"post": Post}`.

## Shapes

See the schema for every field. The rules that matter:

- **Ids** are strings, stable and unique within your connector. Mawkingbird prefixes them internally, so they cannot collide with other networks' ids.
- **Times** are RFC 3339 in UTC: `"2026-12-18T09:30:00Z"`.
- **Text is plain text.** Never send HTML. Mawkingbird escapes everything, links `https` URLs and highlights `#hashtags` and `@mentions` itself. Text that looks like HTML is shown literally.
- **URLs** (post, profile, avatar, media) must be `https`.
- **Paging:** `nextCursor` is opaque to Mawkingbird and only has to mean something to you. An empty or missing `nextCursor` means the last page. A cursor must never repeat. Page by a stable position such as the oldest id seen, not an offset, so new posts arriving at the top do not shift later pages. `limit` 0 means your default. Never return more than 100.
- **Reposts:** the post's `author` is the person who reposted, and `repostOf` is the original post with its own author. **Quotes:** `quote` is the quoted post. Reposts and quotes nest one level.
- **Protected accounts:** set `protected: true`. Mawkingbird does not show their posts.
- **Counts** are optional. Leave them out rather than sending a guess.

## Check your connector

```bash
make connector-check URL=http://127.0.0.1:7460 TOKEN=yourtoken
# or, without make:
go run ./cmd/connector-check -url http://127.0.0.1:7460 -token yourtoken
```

It checks the token refusals, CORS for an allowed and a foreign origin, that `GetInfo` is honest about capabilities, that paging advances and stops, and that every post and account is well formed. Fix every `FAIL`. A `WARN` will work but may misbehave in some browsers.

## Versioning

This is version 1. Later versions add RPCs, fields and capabilities without changing the meaning of existing ones. A connector that speaks version 1 keeps working. Writes such as replies and likes will arrive as new capabilities.
