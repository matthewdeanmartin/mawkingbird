import { afterEach, describe, expect, it, vi } from 'vitest';
import { isExpectedSessionError } from '@atproto/oauth-client-browser';
import {
  BlueskyNetworkError,
  BlueskyOAuthDatabase,
  sessionSafeFetch,
} from './bluesky-oauth-client';

describe('Bluesky OAuth database opening', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('does not start an unobserved database open during client construction', async () => {
    const open = vi.fn(() => {
      throw new Error('Storage denied');
    });
    vi.stubGlobal('indexedDB', { open });
    const database = new BlueskyOAuthDatabase('https://mawkingbird.com/oauth-client-metadata.json');
    const store = database.store('session');
    // Allow a premature constructor rejection to surface before any operation.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(open).not.toHaveBeenCalled();
    await expect(store.get('did:plc:me')).rejects.toThrow('Storage denied');
    await expect(store.del('did:plc:me')).rejects.toThrow('Storage denied');
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('propagates asynchronous opening failures to every waiting store operation', async () => {
    const request = { error: new Error('Database unavailable'), onerror: vi.fn() };
    const open = vi.fn(() => request);
    vi.stubGlobal('indexedDB', { open });
    const database = new BlueskyOAuthDatabase('https://mawkingbird.com/oauth-client-metadata.json');
    const sessionRead = expect(database.store('session').get('did:plc:me')).rejects.toThrow(
      'Database unavailable',
    );
    const stateDelete = expect(database.store('state').del('state-id')).rejects.toThrow(
      'Database unavailable',
    );
    request.onerror();
    await Promise.all([sessionRead, stateDelete]);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('opens once on demand and waits for a successful transaction to commit', async () => {
    const get = vi.fn(() => ({ result: undefined }));
    const tx = { objectStore: () => ({ get }), oncomplete: vi.fn() };
    const db = { transaction: vi.fn(() => tx), close: vi.fn(), onversionchange: vi.fn() };
    const request = { result: db, onsuccess: vi.fn() };
    const open = vi.fn(() => request);
    vi.stubGlobal('indexedDB', { open });
    const database = new BlueskyOAuthDatabase('test-client');
    const done = vi.fn();
    const first = database.store('session').get('did:plc:me').then(done);
    request.onsuccess();
    await Promise.resolve();
    expect(open).toHaveBeenCalledWith('mawkingbird-oauth:test-client', 1);
    expect(db.transaction).toHaveBeenCalledWith('session', 'readonly', { durability: 'strict' });
    expect(done).not.toHaveBeenCalled();
    tx.oncomplete();
    await first;
    expect(done).toHaveBeenCalledWith(undefined);
    const second = database.store('state').get('state-id');
    await Promise.resolve();
    tx.oncomplete();
    await expect(second).resolves.toBeUndefined();
    expect(open).toHaveBeenCalledTimes(1);
    db.onversionchange();
    expect(db.close).toHaveBeenCalledOnce();
  });
});

describe('Bluesky OAuth fetch', () => {
  it('turns a dropped request into an error that does not delete the session', async () => {
    const offline = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')));
    const failure = await sessionSafeFetch(offline)('https://bsky.social/oauth/token').catch(
      (error: unknown) => error,
    );
    expect(failure).toBeInstanceOf(BlueskyNetworkError);
    // The SDK deletes the stored session for a TypeError; a network failure must not be one.
    expect(failure).not.toBeInstanceOf(TypeError);
    expect(isExpectedSessionError(failure)).toBe(false);
  });

  it('passes answers and other errors through unchanged', async () => {
    const answer = new Response('{}', { status: 400 });
    await expect(sessionSafeFetch(() => Promise.resolve(answer))('https://x.test')).resolves.toBe(
      answer,
    );
    const abort = new DOMException('Aborted', 'AbortError');
    await expect(sessionSafeFetch(() => Promise.reject(abort))('https://x.test')).rejects.toBe(
      abort,
    );
  });
});
