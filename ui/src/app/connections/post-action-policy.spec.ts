import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Status } from '../platform/api/models';
import { Auth } from '../platform/session/auth';
import { LocalModeration } from '../moderation/local-moderation';
import { BlueskySession } from './bluesky/bluesky-session';
import { PostActionPolicy, actionCaps } from './post-action-policy';

describe('PostActionPolicy', () => {
  const uri = 'at://did:plc:author/app.bsky.feed.post/1';
  const ref = { uri, cid: 'cid', replyRoot: { uri, cid: 'cid' } };
  const post = { id: '1', account: { acct: 'author', id: '2' }, visibility: 'public' } as Status;
  const bsky = { ...post, id: 'bsky:' + uri, provider: 'bluesky', providerRef: ref } as Status;
  let policy: PostActionPolicy;
  let auth: Auth;
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting()],
    });
    policy = TestBed.inject(PostActionPolicy);
    auth = TestBed.inject(Auth);
  });
  it('separates anonymous Mastodon access from a linked Bluesky account', () => {
    auth.enterAnonymous();
    expect(policy.forPost(post).reply).toBe('login-mastodon');
    expect(policy.forPost(bsky).favourite).toBe('login-bluesky');
    TestBed.inject(BlueskySession).session.set({
      handle: 'me.test',
      did: 'did:plc:me',
      service: 'https://bsky.social',
      accessJwt: 'a',
      refreshJwt: 'r',
    });
    expect(actionCaps(policy.forPost(bsky))).toEqual({
      reply: true,
      favourite: true,
      reblog: true,
    });
    expect(policy.forPost({ ...bsky, providerRef: { ...ref, replyDisabled: true } })).toEqual({
      reply: 'closed',
      favourite: 'available',
      reblog: 'available',
    });
    expect(policy.forPost({ ...bsky, providerRef: { uri, cid: 'cid' } }).reply).toBe(
      'missing-reference',
    );
    expect(policy.forPost(post).favourite).toBe('login-mastodon');
  });
  it('keeps private replies and likes separate from new boosts', () => {
    auth.token.set('token');
    const direct = { ...post, visibility: 'direct' };
    expect(policy.forPost(direct)).toEqual({
      reply: 'available',
      favourite: 'available',
      reblog: 'restricted-visibility',
    });
    expect(policy.forPost({ ...direct, reblogged: true }).reblog).toBe('available');
  });
  it('does not present an unsupported action as a login problem', () => {
    auth.enterAnonymous();
    for (const provider of ['rss', 'paste', 'connector', 'blog'] as const) {
      expect(policy.forPost({ ...post, provider })).toEqual({
        reply: 'unsupported',
        favourite: 'unsupported',
        reblog: 'unsupported',
      });
    }
    expect(policy.forPost({ ...post, id: 'local:1' })).toEqual({
      reply: 'available',
      favourite: 'unsupported',
      reblog: 'unsupported',
    });
  });
  it('checks the relationship even when a credential exists', () => {
    auth.token.set('token');
    vi.spyOn(TestBed.inject(LocalModeration), 'isBlocked').mockReturnValue(true);
    expect(policy.forPost(post)).toEqual({
      reply: 'blocked',
      favourite: 'blocked',
      reblog: 'blocked',
    });
  });
});
