import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DictionaryCache } from './dictionary-cache';

describe('persistent dictionary bandwidth cache', () => {
  const base = 'https://mawkingbird.com/';
  const url = `${base}i18n/hashed/en.abc.json`;
  const stores = new Map<string, Map<string, Response>>();
  const open = vi.fn<(name: string) => Promise<Partial<Cache>>>();

  beforeEach(() => {
    stores.clear();
    open.mockReset().mockImplementation(async (name: string) => {
      const entries = stores.get(name) ?? new Map<string, Response>();
      stores.set(name, entries);
      return {
        match: async (key: string) => entries.get(key)?.clone(),
        put: async (key: string, value: Response) => {
          entries.set(key, value.clone());
        },
        keys: async () => [...entries.keys()],
        delete: async (key: string) => entries.delete(key),
      } as unknown as Cache;
    });
    vi.stubGlobal('caches', { open });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('reuses saved bytes across loader instances and elapsed days without any fetch', async () => {
    const fetch = vi.fn(async () => ({ hello: 'Hello' }));
    await new DictionaryCache().load(url, base, fetch);
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 30 * 86_400_000);
    expect(await new DictionaryCache().load(url, base, fetch)).toEqual({ hello: 'Hello' });
    expect(fetch).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });

  it('deduplicates concurrent loads and fetches only the requested language/version', async () => {
    const cache = new DictionaryCache();
    const fetch = vi.fn(async () => ({ hello: 'Hello' }));
    await Promise.all([cache.load(url, base, fetch), cache.load(url, base, fetch)]);
    expect(fetch).toHaveBeenCalledTimes(1);
    await cache.load(url.replace('abc', 'def'), base, fetch);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect([...stores.values()][0].size).toBe(2);
  });

  it('isolates deployment roots and bounds stored languages and versions', async () => {
    const cache = new DictionaryCache();
    for (let i = 0; i < 14; i++) await cache.load(`${url}?fixture=${i}`, base, async () => ({ i }));
    expect([...stores.values()][0].size).toBe(12);
    const preview = `${base}canary/`;
    await cache.load(`${preview}i18n/hashed/en.abc.json`, preview, async () => ({
      hello: 'Preview',
    }));
    expect(stores.size).toBe(2);
  });

  it('continues when storage is denied and does not turn a failed fetch into a cache hit', async () => {
    open.mockRejectedValueOnce(new Error('Storage denied'));
    expect(await new DictionaryCache().load(url, base, async () => ({ ok: true }))).toEqual({
      ok: true,
    });
    const cache = new DictionaryCache();
    await expect(
      cache.load(url, base, async () => {
        throw new Error('Offline');
      }),
    ).rejects.toThrow('Offline');
    expect(await cache.load(url, base, async () => ({ retried: true }))).toEqual({ retried: true });
  });

  it('replaces malformed saved JSON and survives a quota failure', async () => {
    const storage = await open(`mawkingbird-dictionaries:${base}`);
    await storage.put!(url, new Response('broken'));
    expect(await new DictionaryCache().load(url, base, async () => ({ repaired: true }))).toEqual({
      repaired: true,
    });
    open.mockResolvedValueOnce({
      match: async () => undefined,
      put: async () => {
        throw new Error('Quota');
      },
    });
    expect(await new DictionaryCache().load(url, base, async () => ({ ok: true }))).toEqual({
      ok: true,
    });
  });
});
