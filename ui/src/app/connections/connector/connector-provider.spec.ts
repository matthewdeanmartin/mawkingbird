import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConnectorProvider } from './connector-provider';
import { ConnectorInfo, ConnectorStore } from './connector-store';

const info = (network: string): ConnectorInfo => ({
  name: network,
  network,
  badge: network,
  version: '1',
  capabilities: ['CAPABILITY_TIMELINE'],
});

function post(id: string, minutesAgo: number) {
  return {
    id,
    url: `https://n.example/${id}`,
    author: { id: 'a', handle: 'a' },
    createdAt: new Date(Date.UTC(2026, 11, 18, 12, 0) - minutesAgo * 60_000).toISOString(),
    text: id,
  };
}

/** A fake connector per port: pages of posts keyed by cursor. */
function fakeConnectors(
  pages: Record<string, Record<string, { posts: unknown[]; next?: string }>>,
) {
  const fetchSpy = vi.fn(async (url: string, init: RequestInit) => {
    const port = new URL(url).port;
    const cursor = (JSON.parse(init.body as string) as { cursor: string }).cursor;
    const page = pages[port]?.[cursor];
    if (!page) throw new TypeError('Failed to fetch');
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ posts: page.posts, nextCursor: page.next ?? '' }),
    };
  });
  vi.stubGlobal('fetch', fetchSpy);
  return fetchSpy;
}

describe('ConnectorProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('is unlinked and silent with nothing paired', async () => {
    const fetchSpy = fakeConnectors({});
    const provider = TestBed.inject(ConnectorProvider);
    expect(provider.linked()).toBe(false);
    provider.reset();
    expect(await firstValueFrom(provider.fetchPage())).toEqual({ items: [], hasMore: false });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('is unlinked when the only connector has no timeline or is turned off', () => {
    const store = TestBed.inject(ConnectorStore);
    const provider = TestBed.inject(ConnectorProvider);
    const c = store.pair('http://127.0.0.1:7001', 't', { ...info('A'), capabilities: [] });
    expect(provider.linked()).toBe(false);
    store.updateInfo(c.key, info('A'));
    expect(provider.linked()).toBe(true);
    store.setEnabled(c.key, false);
    expect(provider.linked()).toBe(false);
  });

  it('merges connectors newest first and pages each until its cursor ends', async () => {
    const fetchSpy = fakeConnectors({
      '7001': {
        '': { posts: [post('a1', 1), post('a2', 30)], next: 'a-2' },
        'a-2': { posts: [post('a3', 60)] },
      },
      '7002': { '': { posts: [post('b1', 10)] } },
    });
    const store = TestBed.inject(ConnectorStore);
    store.pair('http://127.0.0.1:7001', 't', info('A'));
    store.pair('http://127.0.0.1:7002', 't', info('B'));
    const provider = TestBed.inject(ConnectorProvider);
    provider.reset();

    const first = await firstValueFrom(provider.fetchPage());
    expect(first.items.map((s) => s.content)).toEqual(['<p>a1</p>', '<p>b1</p>', '<p>a2</p>']);
    expect(first.hasMore).toBe(true);

    const second = await firstValueFrom(provider.fetchPage());
    expect(second.items.map((s) => s.content)).toEqual(['<p>a3</p>']);
    expect(second.hasMore).toBe(false);
    expect(fetchSpy).toHaveBeenCalledTimes(3);

    expect(await firstValueFrom(provider.fetchPage())).toEqual({ items: [], hasMore: false });
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });

  it('drops a failing connector for the visit and reports it', async () => {
    const fetchSpy = fakeConnectors({
      '7002': { '': { posts: [post('b1', 1)], next: 'more' }, more: { posts: [] } },
    });
    const store = TestBed.inject(ConnectorStore);
    store.pair('http://127.0.0.1:7001', 't', info('Down'));
    store.pair('http://127.0.0.1:7002', 't', info('Up'));
    const provider = TestBed.inject(ConnectorProvider);
    provider.reset();

    const first = await firstValueFrom(provider.fetchPage());
    expect(first.items).toHaveLength(1);
    expect(provider.errors()).toEqual(['Down: Could not reach the connector.']);

    await firstValueFrom(provider.fetchPage());
    const portsCalled = fetchSpy.mock.calls.map(([url]) => new URL(url).port);
    expect(portsCalled.filter((p) => p === '7001')).toHaveLength(1);

    provider.reset();
    expect(provider.errors()).toEqual([]);
  });
});
