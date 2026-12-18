# C2 · Web app pairs a connector and reads its timeline

## Work

1. `connections/connector/`: `connector-types.ts` (proto JSON shapes), `connector-client.ts` (Connect unary over fetch with the bearer token, timeouts, error mapping), `connector-adapter.ts` (connector post → Status, `cx:` ids, escaped text, linkified URLs and hashtags, media, reposts and quotes) and `connector-store.ts` (paired connectors in a registered storage key).
2. `ProviderId` gains `connector`. Read-only capabilities, client-side only, like RSS. The badge comes from the connector's `GetInfo`.
3. `ConnectorProvider` implements `FeedProvider` and pages `GetTimeline`. It is linked only when at least one connector is paired and enabled, so an unpaired app sends no requests. Behind a `connector-generic` feature flag.
4. A Connections settings section: add (URL and token), test (`GetInfo`), enable or disable, remove. Error states name the cause: unreachable, refused token, blocked by CORS, wrong protocol version.

## Exit

Fixture specs for the client, adapter, store and provider, including unpaired = zero requests, refused token, malformed posts dropped, and `unimplemented`. Scoped lint, `check:static` and design inventory. Run against `make connector-example` in `ng serve` by hand.

## Implementation, 2026-12-18

Paths below are under `ui/src/app`.

- `connections/connector/`: `connector-types.ts`, `connector-client.ts` (plain `fetch`, no cookies or redirects, 15 s timeout, 8 MB cap, failure classes), `connector-adapter.ts` (`cx:<key>:p:<id>` and `cx:<key>:u:<id>`; escaped text, https-only links and media, one level of reposts and quotes, protected authors dropped), `connector-store.ts` (`mockingbird_connectors`, secret, browser-wide, loopback-only addresses), `connector-timeline.ts`, `connector-pager.ts`, `connector-provider.ts`, `connector-presence.ts` and `connector-ref.ts`.
- Startup cost: the registry and status card reach only the provider shell, the presence signal and the ref, about 1.5 kB minified. The store, client, adapter and pager load on the first Home page with a connector paired. Lite had 2.3 kB of headroom at P6. This needs a measured build (Actions). If it is over, C4's Twitter removal frees far more.
- `ProviderId` gains `connector`: read-only, client-side only, counts shown read-only, `🔌 <badge>` on cards, its own Home visibility pref and source chip, and the `cx:` prefix in author moderation. No thread or profile links until C3.
- Flag `connector-generic`, production like every connector, unavailable in Native until C3 (`isFeatureAvailableInBuild`, row in `spec/native-transport-gaps.md`, reviewed entry in `ui/scripts/native-transport-inventory.json`).
- Settings → Connections → Connectors (`/settings/connections/connectors`): pair (address and token), list with Show in Home, Check and Remove, and errors that name the cause. Catalog card 🔌 Connectors. Design inventory and reconciliation updated.

Verified: 23 new specs, 521 tests across the 31 touched suites, scoped ESLint, `check:static`, `check:i18n`, design inventory, deep-link audit and Markdown check. Left to Actions: full CI, production build and Lite budget, browser suites. Not done: a by-hand run of `ng serve` against `make connector-example`.
