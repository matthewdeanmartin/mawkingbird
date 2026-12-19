# C4 · Remove built-in Twitter from the public app

## Work

1. Delete `connections/twitter/` (TwitterAPI.io supplier, transport, pacer, usage, cache, follows, import, consent dialog, settings) and its 12 consumers' references. Remove the `twitter` ProviderId, the `connector-twitter` flag and its Home and settings entries.
2. Native: remove `twitter_connect`, `twitter_request` and `twitter_forget` and their key storage. Upgrades must delete the stored TwitterAPI.io key.
3. Retire the storage and IndexedDB keys in the storage registry. Delete stored data on upgrade. Declare removed tests in `ui/test-removals.md`.
4. Decide `nitter.ts` (x.com link rewriting in other networks' posts) with the owner before deleting it.
5. Unbird stays. Check it does not import from `connections/twitter/`.

## Exit

`check:static` (knip finds no orphans), scoped tests of the touched consumers, Lite budget recorded before and after.

## Implementation, 2026-12-18

- Deleted `ui/src/app/connections/twitter/` (the TwitterAPI.io supplier, transport, pacer, usage, cache, follows, import, consent dialog and Nitter rewriter) and `settings/connections/twitter/`. Owner, 2026-12-18: x.com links stay x.com, with no Nitter rewriting.
- The `twitter` ProviderId, the `connector-twitter` flag, the catalog card and route, the Feeds section, the Home warnings, the observability spend section and the vault entry are all gone. The profile, thread and Watch branches that Twitter used now serve connectors. Old `/twitter/…` deep links still land on their page, which now offers the original on x.com.
- Upgrade cleanup: `platform/storage/retired-keys.ts` runs at startup. It deletes the old localStorage keys, every account's follows and the `mockingbird_twitter` IndexedDB database. In Native it first asks `forget_social_account` to delete the keychain entry, and the host now allows that for `native-twitter:` handles. The registry keeps classifying the keys (LEGACY_KEYS) so an export taken before the cleanup still excludes them.
- Native: `twitter.rs` and its three commands are removed.
- Unbird, archive import, setup "movers" hints and the share-to-Twitter intent are untouched.
- 282 removed or renamed tests are declared in `ui/test-removals.md`. Three Bluesky tests in `shared-deep-link-journeys.spec.ts` had been failing since P6 (their Auth mock lacked `identityKey`) and are fixed. 186 orphaned Twitter translation keys were pruned from 56 locale files. Core screens reuse existing translated keys, so no new translation is needed.

Verified: 5,537 tests across 453 affected suites, scoped ESLint, `check:static` against the private host, design inventory and reconciliation, the deep-link audit, and the help-site test and check. Left to Actions: full CI, the production build, Lite and browser suites. The first push's Lite failure (`lite-reading.browser.mjs:885`) passed on re-run, so it was flaky.
