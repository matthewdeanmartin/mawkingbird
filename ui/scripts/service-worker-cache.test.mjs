import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

test('startup saves missing legacy shell files once and never refetches loader-owned dictionaries', async () => {
  const handlers = {};
  const saved = new Map();
  const fetched = [];
  class Worker {}
  const worker = new Worker();
  Object.assign(worker, {
    ServiceWorkerGlobalScope: Worker,
    registration: { scope: 'https://mawkingbird.com/' },
    location: { origin: 'https://mawkingbird.com' },
    addEventListener: (name, handler) => {
      handlers[name] = handler;
    },
    caches: {
      open: async () => ({
        match: async (key) => saved.get(key),
        put: async (key, response) => {
          saved.set(key, response);
        },
        keys: async () => [...saved.keys()],
      }),
    },
  });
  vm.runInNewContext(readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), {
    self: worker,
    URL,
    fetch: async (url) => {
      fetched.push(url);
      return new Response('{}');
    },
  });
  const legacy = 'https://mawkingbird.com/i18n/en.json?v=legacy';
  const hashed = 'https://mawkingbird.com/i18n/hashed/en.abc.json';
  async function saveLoaded() {
    const pending = [];
    handlers.message({
      data: { type: 'save-loaded', urls: [legacy, hashed] },
      waitUntil: (p) => pending.push(p),
    });
    await Promise.all(pending);
  }
  await saveLoaded();
  assert.deepEqual(fetched, [legacy]);
  await saveLoaded();
  assert.deepEqual(fetched, [legacy]);
});
