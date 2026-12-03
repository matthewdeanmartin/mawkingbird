import { describe, expect, it } from 'vitest';
import { blueskyPostRef, playablePostUrl, radioAccount, radioPostRef } from './radio-links';

describe('portable Radio links', () => {
  it('reads a portable post reference from a shared link', () => {
    const post = 'https://sea.example/@singer/123';
    const link = new URL(
      `https://mawkingbird.com/playlists/shared?post=${encodeURIComponent(post)}`,
    );
    expect(radioPostRef(link.searchParams.get('post'))).toEqual({
      server: 'https://sea.example',
      id: '123',
      originalUrl: post,
    });
  });
  it.each([
    'https://sea.example/users/singer/statuses/123',
    'https://sea.example/web/statuses/123',
  ])('accepts Mastodon permalink %s', (url) => {
    expect(radioPostRef(url)?.id).toBe('123');
  });
  it.each([
    'javascript:alert(1)',
    'https://user:pass@sea.example/@singer/123',
    'https://sea.example/@singer',
    'https://sea.example/@singer/123/more',
    'http://sea.example/@singer/123',
  ])('rejects non-public or unsupported reference %s', (url) =>
    expect(radioPostRef(url)).toBeNull(),
  );
  it('requires a portable qualified account', () => {
    expect(radioAccount('@singer@sea.example')).toEqual({
      acct: 'singer@sea.example',
      server: 'https://sea.example',
    });
    expect(radioAccount('singer')).toBeNull();
    expect(radioAccount('singer@sea.example/path')).toBeNull();
  });

  it('reads a Bluesky post link by handle or DID', () => {
    expect(blueskyPostRef('https://bsky.app/profile/singer.bsky.social/post/3kq2abc')).toEqual({
      actor: 'singer.bsky.social',
      rkey: '3kq2abc',
      originalUrl: 'https://bsky.app/profile/singer.bsky.social/post/3kq2abc',
    });
    expect(blueskyPostRef('https://bsky.app/profile/did:plc:abc123/post/3kq2abc/')?.actor).toBe(
      'did:plc:abc123',
    );
    expect(blueskyPostRef('https://bsky.app/profile/singer.bsky.social')).toBeNull();
    expect(blueskyPostRef('https://evil.example/profile/a.b/post/3kq')).toBeNull();
    expect(blueskyPostRef('http://bsky.app/profile/a.bsky.social/post/3kq')).toBeNull();
  });

  it('plays a post by its Mastodon or Bluesky link, and nothing else', () => {
    expect(playablePostUrl('https://sea.example/@singer/123?x=1')).toBe(
      'https://sea.example/@singer/123',
    );
    expect(playablePostUrl('https://bsky.app/profile/a.bsky.social/post/3kq')).toBe(
      'https://bsky.app/profile/a.bsky.social/post/3kq',
    );
    expect(playablePostUrl('https://example.com/blog/post')).toBeNull();
    expect(playablePostUrl(null)).toBeNull();
  });
});
