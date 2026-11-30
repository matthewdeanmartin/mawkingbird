# Dictionary downloads across visits and releases

Build: deployed /test/ or /canary/. No accounts needed. Use a normal browser and a phone browser.

## Setup

Use DevTools Network with Preserve log on and Disable cache **off**. Filter requests by `i18n/`.
Start with cleared site data in a disposable browser profile. Record transferred bytes, not just decoded resource size.

Automated tests cover stable per-language hashes, generated build wiring, persistent reuse, concurrent loads, version misses, bounded storage, storage denial/quota failures, malformed saved entries, removed-file fallback, Native local paths and startup refetch prevention.

## Steps

- [ ] Open the app in English. Expect one successful hashed English dictionary download and a dictionary Cache Storage entry; wait ten seconds and expect no startup duplicate.
- [ ] Navigate within the app and reload twice. Expect no additional dictionary transfers.
- [ ] Close the tab, reopen the app after more than ten minutes, then after four hours. Expect no additional dictionary transfers while the dictionary is unchanged.
- [ ] Choose German. Expect only the newly requested language to download; English may already be saved. Choose English and German again and expect no dictionary transfers.
- [ ] Repeat on a phone with network throttling. Expect language switching to reuse saved bytes and no unselected languages to download.
- [ ] Deploy a build that changes no dictionaries. Expect the same filenames and no new dictionary transfers.
- [ ] Deploy a build that changes only English text. Expect one new English dictionary download; the German filename remains unchanged.
- [ ] Keep an old tab open across deployment, then request a language whose old hashed asset was removed. Expect a 404 followed by the current unhashed dictionary; that fallback must not be saved under the old hash. Reload and expect the current hashed URL.
- [ ] Deny persistent storage in a browser that supports doing so. Expect translations to load normally through HTTP.
- [ ] Open Native. Expect dictionaries to load from the application bundle without any website request.

## Findings

2026-11-29: Automated checks recorded in `spec/sprint/dictionary-bandwidth-cache.md`. Deployed-browser checks pending.
