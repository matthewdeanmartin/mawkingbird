import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { offlineCopyReady } from './offline-copy-ready.mjs';

function fixture(scope = 'https://mawkingbird.com/') {
  const tag = new URL(scope).pathname.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'root';
  const english = `i18n/hashed/en.${'a'.repeat(64)}.json`;
  const shell = new Set(['__shell__', `${scope}boot.js`]);
  const dictionaries = new Set([scope + english]);
  const build = new Set([`${scope}main-ABCDEFGH.js`, `${scope}styles-ABCDEFGH.css`]);
  const stores = new Map([
    [`mawkingbird-${tag}-shell`, shell],
    [`mawkingbird-dictionaries:${scope}`, dictionaries],
    [`mawkingbird-${tag}-build`, build],
  ]);
  // No dictionary resource entry: a reload served from Cache Storage makes none.
  const resources = [...build].map((name) => ({ name }));
  const navigator = { serviceWorker: { controller: {} } };
  const context = vm.createContext({
    URL,
    navigator,
    document: { baseURI: scope },
    performance: { getEntriesByType: () => resources },
    caches: { open: async (name) => ({ match: async (key) => stores.get(name)?.has(key) }) },
  });
  const ready = () =>
    vm.runInContext(`(${offlineCopyReady.toString()})(${JSON.stringify(english)})`, context);
  return { ready, shell, dictionaries, build, resources, navigator, english, scope };
}

test('accepts the current dictionary cache on initial visits and reloads in each deployment', async () => {
  for (const scope of ['https://mawkingbird.com/', 'https://mawkingbird.com/canary/']) {
    assert.equal(await fixture(scope).ready(), true);
  }
});

test('rejects missing dictionaries, legacy shell copies and a different content hash', async () => {
  const f = fixture();
  f.dictionaries.clear();
  assert.equal(await f.ready(), false);
  f.shell.add(`${f.scope}i18n/en.json`);
  assert.equal(await f.ready(), false);
  f.dictionaries.add(f.scope + f.english.replace('a'.repeat(64), 'b'.repeat(64)));
  assert.equal(await f.ready(), false);
});

test('still requires worker control, shell, boot and every loaded build file', async () => {
  for (const missing of ['controller', 'shell', 'boot', 'script', 'stylesheet', 'resources']) {
    const f = fixture();
    if (missing === 'controller') f.navigator.serviceWorker.controller = null;
    if (missing === 'shell') f.shell.delete('__shell__');
    if (missing === 'boot') f.shell.delete(`${f.scope}boot.js`);
    if (missing === 'script') f.build.delete(`${f.scope}main-ABCDEFGH.js`);
    if (missing === 'stylesheet') f.build.delete(`${f.scope}styles-ABCDEFGH.css`);
    if (missing === 'resources') f.resources.length = 0;
    assert.equal(await f.ready(), false, missing);
  }
});
