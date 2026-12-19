import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { purgeRetiredData } from './retired-keys';

const HANDLE = 'native-twitter:' + 'a'.repeat(43);

describe('purgeRetiredData', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    delete (window as unknown as { __TAURI__?: unknown }).__TAURI__;
    vi.unstubAllGlobals();
  });

  it('deletes built-in Twitter data and leaves everything else', async () => {
    localStorage.setItem('mockingbird_twitter', '{}');
    localStorage.setItem('mockingbird_twitter_usage', '{}');
    localStorage.setItem('mockingbird_nitter_host', 'nitter.example');
    localStorage.setItem('mockingbird_twitter_follows', '[]');
    localStorage.setItem('mockingbird_twitter_follows@https://a.example:1', '[]');
    localStorage.setItem('mockingbird_twitter_keys', '{"twitterapi-io":{"token":"k"}}');
    localStorage.setItem('mockingbird_twitter_archive_handoff', 'keep');
    localStorage.setItem('mockingbird_connectors', 'keep');
    const deleteDb = vi.fn();
    vi.stubGlobal('indexedDB', { deleteDatabase: deleteDb });

    purgeRetiredData();
    await Promise.resolve();

    expect(Object.keys(localStorage).sort()).toEqual([
      'mockingbird_connectors',
      'mockingbird_twitter_archive_handoff',
    ]);
    expect(deleteDb).toHaveBeenCalledWith('mockingbird_twitter');
  });

  it('asks Native to delete the keychain entry before forgetting the reference', async () => {
    const invoke = vi.fn().mockResolvedValue(undefined);
    (window as unknown as { __TAURI__: unknown }).__TAURI__ = { core: { invoke } };
    localStorage.setItem('mockingbird_twitter_keys', JSON.stringify({ a: { token: HANDLE } }));

    purgeRetiredData();
    await vi.waitFor(() => expect(localStorage.getItem('mockingbird_twitter_keys')).toBeNull());
    expect(invoke).toHaveBeenCalledWith('forget_social_account', { handle: HANDLE });
  });

  it('keeps the reference when Native could not delete the key', async () => {
    const invoke = vi.fn().mockRejectedValue(new Error('locked'));
    (window as unknown as { __TAURI__: unknown }).__TAURI__ = { core: { invoke } };
    localStorage.setItem('mockingbird_twitter_keys', JSON.stringify({ a: { token: HANDLE } }));

    purgeRetiredData();
    await vi.waitFor(() => expect(invoke).toHaveBeenCalled());
    await Promise.resolve();
    expect(localStorage.getItem('mockingbird_twitter_keys')).not.toBeNull();
  });
});
