import { describe, expect, it } from 'vitest';
import { canonicalStatusKey } from '../../accounts/anonymous/anonymous-feed-corpus';
import { postDeepLink, postLoadTarget } from '../../posts/copy-link/deep-links';
import { listenParams } from '../../reading/radio-links';
import { watchParams, youtubeSource } from '../../reading/video-player/media-source';
import { Status } from './models';
import { blueskyPostRef, parseMisskeyRoute, postRouteId } from './post-reference';

describe('portable post references', () => {
  const viewer = 'https://mastodon.test';
  const note = (server: string) =>
    ({ id: 'mk:42', provider: 'misskey', providerRef: { server, noteId: '42' } }) as Status;

  it('keeps the issuer through a shared note, Watch and Listen', () => {
    const post = note('https://ONE.test/');
    const id = 'mk:42@one.test';
    expect(postDeepLink(post, viewer)).toBe('https://mawkingbird.com/statuses/' + id);
    expect(canonicalStatusKey(post)).not.toBe(canonicalStatusKey(note('https://two.test')));
    const video = youtubeSource('https://youtu.be/abcdefghijk')!;
    for (const params of [watchParams(post, video, viewer), listenParams(post, viewer, 'track')]) {
      expect(params['server']).toBe('https://one.test');
      expect(postLoadTarget(params, 'https://two.test')).toBe(id);
      expect(parseMisskeyRoute(params['post'])).toEqual({
        server: 'https://one.test',
        noteId: '42',
      });
    }
  });

  it('only upgrades an old media note with a matching signed issuer', () => {
    const old = { post: 'mk:42', server: 'https://one.test' };
    expect(postLoadTarget(old, viewer, 'https://one.test#me')).toBe('mk:42@one.test');
    expect(postLoadTarget(old, viewer, 'https://two.test#me')).toBeNull();
    expect(postLoadTarget(old, viewer)).toBeNull();
  });

  it('keeps the feed event distinct while opening the original AT URI across handle changes', () => {
    const uri = 'at://did:plc:one/app.bsky.feed.post/r1';
    const post = {
      provider: 'bluesky',
      id: 'bsky:' + uri,
      providerRef: { uri, cid: 'v1' },
      url: 'https://bsky.app/profile/old.test/post/r1',
    } as Status;
    const repost = {
      ...post,
      id: 'bsky:repost:did:plc:two:' + uri,
      reblog: post,
      providerRef: null,
    };
    expect(blueskyPostRef(post)).toEqual({ uri, cid: 'v1' });
    expect(canonicalStatusKey(repost)).toBe(
      canonicalStatusKey({ ...post, url: 'https://bsky.app/profile/new.test/post/r1' }),
    );
    expect(postRouteId(repost)).toBe(post.id);
    expect(repost.id).not.toBe(post.id);
    expect(
      watchParams(repost, youtubeSource('https://youtu.be/abcdefghijk')!, viewer)['post'],
    ).toBe(post.id);
  });

  it('keys connector posts by id even if a user changes handle', () => {
    const post = {
      provider: 'connector',
      id: 'cx:k1:p:123',
      providerRef: { connector: 'k1', badge: 'N', postId: '123', accountId: '1' },
      url: 'https://n.example/a/123',
    } as Status;
    expect(canonicalStatusKey(post)).toBe(
      canonicalStatusKey({ ...post, url: 'https://n.example/b/123' }),
    );
  });
});
