import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryReadCacheStore, READ_CACHE_STORE, ReadCache } from '../platform/offline/read-cache';
import { accountScopeSuffix } from '../platform/session/account-scope';
import {
  LiteReadingCache,
  MAX_READING_POSTS,
  readingWindow,
  readingKey,
} from './lite-reading-cache';
import { LiteStore } from './lite-store';

describe('Lite reading recovery', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
  });

  function start(memory = new MemoryReadCacheStore()) {
    TestBed.configureTestingModule({
      providers: [{ provide: READ_CACHE_STORE, useValue: memory }],
    });
    return TestBed.inject(LiteStore);
  }

  it('restores the loaded window, cursor and exact reading anchor without another request', async () => {
    localStorage.setItem('mastodon_mock_token', 'reader-a');
    const memory = new MemoryReadCacheStore();
    const store = start(memory);
    const load = vi.fn((cursor?: string) =>
      of({
        items: (cursor ? ['2', '1'] : ['4', '3']).map((id) => ({ id })),
        cursor: cursor ? '1' : '3',
      }),
    );
    const state = store.pagedState('home', load);
    await vi.waitFor(() => expect(state().items).toHaveLength(2));
    store.more(state, load);
    state.update((s) => ({ ...s, anchorId: '2', anchorOffset: -23 }));
    store.savePlace(state);
    await vi.waitFor(() => expect(memory.entries.size).toBe(1));
    TestBed.resetTestingModule();
    const reopened = start(memory);
    const freshLoad = vi.fn(() => of({ items: [] }));
    const restored = reopened.pagedState('home', freshLoad);
    await vi.waitFor(() => expect(restored().items).toHaveLength(4));
    expect(restored()).toMatchObject({
      cursor: '1',
      anchorId: '2',
      anchorOffset: -23,
      fromSaved: true,
    });
    expect(freshLoad).not.toHaveBeenCalled();
  });

  it('bounds the restored window around the anchor and resumes from its own cursor', async () => {
    localStorage.setItem('mastodon_mock_token', 'reader-a');
    const store = start();
    const state = store.pagedState('home', () =>
      of({
        items: Array.from({ length: 600 }, (_, i) => ({ id: String(600 - i) })),
        cursor: '1',
      }),
    );
    await vi.waitFor(() => expect(state().items).toHaveLength(600));
    state.update((s) => ({ ...s, anchorId: '300', anchorOffset: 20 }));
    store.savePlace(state);
    const saved = await TestBed.inject(LiteReadingCache).page<{ id: string }>(
      accountScopeSuffix(),
      'home',
    );
    expect(saved?.items).toHaveLength(MAX_READING_POSTS);
    expect(saved?.items.some((item) => item.id === '300')).toBe(true);
    expect(saved?.cursor).toBe(saved?.items.at(-1)?.id);
    expect(saved?.done).toBe(false);
  });

  it('resumes an offline Bluesky window with the opaque cursor for its last complete page', async () => {
    const store = start();
    const items = Array.from({ length: 260 }, (_, index) => ({ id: 'post-' + index }));
    const boundaries = Object.fromEntries(
      items.filter((_, index) => index % 20 === 19).map(({ id }) => [id, 'after:' + id]),
    );
    const state = store.pagedState('home', () => of({ items, cursor: 'end' }));
    await vi.waitFor(() => expect(state().items).toHaveLength(260));
    const saved = readingWindow({ ...state(), anchorId: 'post-117', pageEnds: boundaries });
    expect(saved.items).toContainEqual({ id: 'post-117' });
    expect(saved.items.at(-1)?.id).toBe('post-199');
    expect(saved.cursor).toBe('after:post-199');
    expect(saved.done).toBe(false);
  });

  it('keeps snapshots scoped and removes them with the existing sign-out cleanup', async () => {
    localStorage.setItem('mastodon_mock_token', 'reader-a');
    start();
    const a = accountScopeSuffix();
    const reading = TestBed.inject(LiteReadingCache);
    reading.saveValue(a, 'status:1', {
      value: { id: 'private' },
      loading: false,
      failed: false,
      loadedAt: 1,
      fromSaved: false,
    });
    localStorage.setItem('mastodon_mock_token', 'reader-b');
    expect(await reading.value(accountScopeSuffix(), 'status:1')).toBeNull();
    expect((await reading.value(a, 'status:1'))?.value).toEqual({ id: 'private' });
    await TestBed.inject(ReadCache).forgetScope(a);
    expect(await reading.value(a, 'status:1')).toBeNull();
  });

  it('ignores damaged snapshots and excludes search and writing', async () => {
    localStorage.setItem('mastodon_mock_token', 'reader-a');
    start();
    const cache = TestBed.inject(ReadCache);
    await cache.save(accountScopeSuffix(), readingKey('home')!, { unexpected: true }, null);
    expect(await TestBed.inject(LiteReadingCache).page(accountScopeSuffix(), 'home')).toBeNull();
    expect(readingKey('search:private query')).toBeNull();
    expect(readingKey('write')).toBeNull();
  });
});
