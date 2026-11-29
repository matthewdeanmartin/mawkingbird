import { TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryReadCacheStore, READ_CACHE_STORE, ReadCache } from '../platform/offline/read-cache';
import { accountScopeSuffix } from '../platform/session/account-scope';
import { LiteStore } from './lite-store';

const post = (id: string) => ({
  id,
  content: 'private text',
  account: { id: 'author', acct: 'alice' },
});

describe('Lite asynchronous reads', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('mastodon_mock_token', 'reader-a');
    TestBed.configureTestingModule({
      providers: [{ provide: READ_CACHE_STORE, useValue: new MemoryReadCacheStore() }],
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('does not start a deferred read after the account changes', async () => {
    const store = TestBed.inject(LiteStore);
    const load = vi.fn(() => of({ items: [post('private-a')] }));
    store.pagedState('home', load);
    localStorage.setItem('mastodon_mock_token', 'reader-b');
    await Promise.resolve();
    expect(load).not.toHaveBeenCalled();
    expect(store.knownStatus('private-a')).toBeNull();
  });

  it('does not remember a late page under another account', async () => {
    const store = TestBed.inject(LiteStore);
    const response = new Subject<{ items: ReturnType<typeof post>[] }>();
    const load = vi.fn(() => response);
    store.pagedState('home', load);
    await vi.waitFor(() => expect(load).toHaveBeenCalledOnce());
    localStorage.setItem('mastodon_mock_token', 'reader-b');
    response.next({ items: [post('private-a')] });
    response.complete();
    expect(store.knownStatus('private-a')).toBeNull();
    expect(store.knownAccount('author')).toBeNull();
  });

  it('does not remember a late thread under another account', async () => {
    const store = TestBed.inject(LiteStore);
    const response = new Subject<ReturnType<typeof post>>();
    const load = vi.fn(() => response);
    store.valueState('status:private-a', load);
    await vi.waitFor(() => expect(load).toHaveBeenCalledOnce());
    localStorage.setItem('mastodon_mock_token', 'reader-b');
    response.next(post('private-a'));
    response.complete();
    expect(store.knownStatus('private-a')).toBeNull();
  });

  it('does not expose an account cache read that finishes after an account switch', async () => {
    const cache = TestBed.inject(ReadCache);
    await cache.save(accountScopeSuffix(), '/api/v1/timelines/home', [post('private-a')], null);
    const saved = await cache.get(accountScopeSuffix(), '/api/v1/timelines/home');
    let finish!: (value: typeof saved) => void;
    vi.spyOn(cache, 'peekFirstPage').mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const store = TestBed.inject(LiteStore);
    const load = vi.fn(() => of({ items: [] }));
    store.pagedState('home', load, '/api/v1/timelines/home');
    await vi.waitFor(() => expect(cache.peekFirstPage).toHaveBeenCalledOnce());
    localStorage.setItem('mastodon_mock_token', 'reader-b');
    finish(saved);
    await Promise.resolve();
    expect(store.knownStatus('private-a')).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });
});
