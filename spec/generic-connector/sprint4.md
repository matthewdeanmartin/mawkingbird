# C4 · Remove built-in Twitter from the public app

## Work

1. Delete `connections/twitter/` (TwitterAPI.io supplier, transport, pacer, usage, cache, follows, import, consent dialog, settings) and its 12 consumers' references. Remove the `twitter` ProviderId, the `connector-twitter` flag and its Home and settings entries.
2. Native: remove `twitter_connect`, `twitter_request` and `twitter_forget` and their key storage. Upgrades must delete the stored TwitterAPI.io key.
3. Retire the storage and IndexedDB keys in the storage registry. Delete stored data on upgrade. Declare removed tests in `ui/test-removals.md`.
4. Decide `nitter.ts` (x.com link rewriting in other networks' posts) with the owner before deleting it.
5. Unbird stays. Check it does not import from `connections/twitter/`.

## Exit

`check:static` (knip finds no orphans), scoped tests of the touched consumers, Lite budget recorded before and after.
