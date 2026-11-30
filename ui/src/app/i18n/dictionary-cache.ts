import { Translation } from '@jsverse/transloco';

/** A bounded bandwidth cache, independent of the optional offline app shell. */
export class DictionaryCache {
  private readonly pending = new Map<string, Promise<Translation>>();

  load(
    url: string,
    base: string,
    fetchDictionary: () => Promise<Translation>,
  ): Promise<Translation> {
    const existing = this.pending.get(url);
    if (existing) return existing;
    const promise = this.readOrFetch(url, base, fetchDictionary).finally(() => {
      this.pending.delete(url);
    });
    this.pending.set(url, promise);
    return promise;
  }

  private async readOrFetch(
    url: string,
    base: string,
    fetchDictionary: () => Promise<Translation>,
  ): Promise<Translation> {
    let cache: Cache | undefined;
    try {
      // Full deployment URL isolates production, previews and other hosted subpaths.
      cache = await caches.open(`mawkingbird-dictionaries:${new URL('./', base).href}`);
      const hit = await cache.match(url);
      if (hit) return (await hit.json()) as Translation;
    } catch {
      // Unavailable storage or a damaged entry must not prevent translation loading.
    }
    const translation = await fetchDictionary();
    try {
      if (cache) {
        await cache.put(url, new Response(JSON.stringify(translation)));
        const keys = await cache.keys();
        // Retain a few languages and recent versions, without fetching anything ahead.
        for (const key of keys.slice(0, Math.max(0, keys.length - 12))) await cache.delete(key);
      }
    } catch {
      // Quota/private-mode failures still return the successfully fetched dictionary.
    }
    return translation;
  }
}
