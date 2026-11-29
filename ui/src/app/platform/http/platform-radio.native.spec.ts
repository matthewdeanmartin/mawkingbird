import { afterEach, expect, it, vi } from 'vitest';
import { catalogueFetch, supportsRadioEmbed, openRadioSource } from './platform-radio.native';

afterEach(() => vi.unstubAllGlobals());
it('returns catalogue records and preserves a provider rate limit through the native command', async () => {
  const invoke = vi
    .fn()
    .mockResolvedValueOnce({ status: 200, headers: {}, body: '{"results":[{"id":"bird"}]}' })
    .mockResolvedValueOnce({ status: 429, headers: { 'retry-after': '30' }, body: '{}' });
  vi.stubGlobal('__TAURI__', { core: { invoke } });
  const url = 'https://api.openverse.org/v1/audio/?q=bird&page_size=20&page=1';
  expect(await (await catalogueFetch(url, 20000)).json()).toEqual({ results: [{ id: 'bird' }] });
  expect(invoke).toHaveBeenCalledWith('public_mastodon_get', { url });
  const busy = await catalogueFetch(url, 20000);
  expect(busy.status).toBe(429);
  expect(busy.headers.get('retry-after')).toBe('30');
});

it('keeps the approved YouTube Music frame and opens other provider links through the OS', async () => {
  const invoke = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('__TAURI__', { core: { invoke } });
  expect(supportsRadioEmbed('youtube-music')).toBe(true);
  for (const id of [
    'soundcloud',
    'mixcloud',
    'spotify',
    'bandcamp',
    'deezer',
    'apple-music',
    'apple-podcasts',
    'amazon-music',
    'internet-archive',
    'tidal',
    'audio-com',
  ]) {
    expect(supportsRadioEmbed(id)).toBe(false);
  }
  const url = 'https://soundcloud.com/artist/song';
  await openRadioSource(url);
  expect(invoke).toHaveBeenCalledWith('open_external', { url });
});
