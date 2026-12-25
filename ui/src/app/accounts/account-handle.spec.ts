import { describe, expect, it } from 'vitest';
import { Account } from '../platform/api/models';
import { displayHandle, qualifiedHandle } from './account-handle';

function account(over: Partial<Account>): Account {
  return { id: '1', username: 'alice', acct: 'alice', url: '', ...over } as Account;
}

describe('qualifiedHandle', () => {
  it('passes through an already-qualified handle', () => {
    expect(qualifiedHandle(account({ acct: 'alice@other.social' }))).toBe('alice@other.social');
  });

  it('qualifies a bare local handle from the profile URL', () => {
    // A bare acct only means something next to the server that issued it, so
    // the host has to be attached before the handle can travel.
    expect(qualifiedHandle(account({ acct: 'alice', url: 'https://mastodon.social/@alice' }))).toBe(
      'alice@mastodon.social',
    );
  });

  it('strips a leading @', () => {
    expect(qualifiedHandle(account({ acct: '@bob@x.example' }))).toBe('bob@x.example');
  });

  it('returns null when there is no host to borrow, rather than guessing', () => {
    // A wrong handle would send a lookup to the wrong person — worse than none.
    expect(qualifiedHandle(account({ acct: 'alice', url: '' }))).toBeNull();
    expect(qualifiedHandle(account({ acct: 'alice', url: 'not a url' }))).toBeNull();
  });

  it('returns null for an empty acct', () => {
    expect(qualifiedHandle(account({ acct: '', url: 'https://x.example/@a' }))).toBeNull();
  });
});

describe('displayHandle', () => {
  it('names the server for accounts on your own server', () => {
    const on = (host: string) =>
      displayHandle(account({ acct: 'johndoe', url: `https://${host}/@johndoe` }));
    expect(['a.social', 'b.social', 'c.social'].map(on)).toEqual([
      'johndoe@a.social',
      'johndoe@b.social',
      'johndoe@c.social',
    ]);
  });

  it('leaves remote handles alone', () => {
    expect(displayHandle(account({ acct: 'bob@x.example' }), 'a.social')).toBe('bob@x.example');
  });

  it('falls back to the given server, then to the bare name', () => {
    expect(displayHandle(account({ url: '' }), 'a.social')).toBe('alice@a.social');
    expect(displayHandle(account({ url: '' }))).toBe('alice');
  });

  it('never adds a host to Bluesky or other non-Mastodon accounts', () => {
    const bsky = account({
      id: 'bsky:did:plc:1',
      acct: 'alice.bsky.social',
      url: 'https://bsky.app/profile/alice.bsky.social',
    });
    expect(displayHandle(bsky, 'bsky.social')).toBe('alice.bsky.social');
    expect(displayHandle(account({ id: 'anonymous', acct: 'a.social' }), 'a.social')).toBe(
      'a.social',
    );
  });
});
