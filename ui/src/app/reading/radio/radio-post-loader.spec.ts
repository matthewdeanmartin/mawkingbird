import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AnonymousPublicApi } from '../../accounts/anonymous/anonymous-public-api';
import { BlueskyApi } from '../../connections/bluesky/bluesky-api';
import { BskyPostView } from '../../connections/bluesky/bluesky-types';
import { Status } from '../../platform/api/models';
import { RadioHandoff } from '../radio-handoff';
import { RadioPostLoader } from './radio-post-loader';

const bskyPost: BskyPostView = {
  uri: 'at://did:plc:singer/app.bsky.feed.post/3kq',
  cid: 'cid-1',
  author: { did: 'did:plc:singer', handle: 'singer.bsky.social' },
  record: {
    $type: 'app.bsky.feed.post',
    text: '#nowplaying',
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  indexedAt: '2026-12-01T10:00:00.000Z',
} as BskyPostView;

describe('RadioPostLoader', () => {
  let getStatus: ReturnType<typeof vi.fn>;
  let resolveHandle: ReturnType<typeof vi.fn>;
  let getPostThread: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    getStatus = vi.fn(() => of({ id: 'm1' } as Status));
    resolveHandle = vi.fn(() => of({ did: 'did:plc:singer' }));
    getPostThread = vi.fn(() => of({ thread: { post: bskyPost } }));
    TestBed.configureTestingModule({
      providers: [
        { provide: AnonymousPublicApi, useValue: { getStatus } },
        { provide: BlueskyApi, useValue: { resolveHandle, getPostThread } },
      ],
    });
  });

  it('takes the copy a post card handed over without fetching', async () => {
    const url = 'https://bsky.app/profile/singer.bsky.social/post/3kq';
    const offered = { id: 'bsky:x', url } as Status;
    TestBed.inject(RadioHandoff).offer(offered);
    expect(await TestBed.inject(RadioPostLoader).load(url)).toBe(offered);
    expect(getPostThread).not.toHaveBeenCalled();
  });

  it('fetches a Bluesky post by handle from the public AppView, post only', async () => {
    const post = await TestBed.inject(RadioPostLoader).load(
      'https://bsky.app/profile/singer.bsky.social/post/3kq',
    );
    expect(resolveHandle).toHaveBeenCalledWith('singer.bsky.social');
    expect(getPostThread).toHaveBeenCalledWith('at://did:plc:singer/app.bsky.feed.post/3kq', 0);
    expect(post?.provider).toBe('bluesky');
    expect(post?.id).toBe('bsky:at://did:plc:singer/app.bsky.feed.post/3kq');
    expect(getStatus).not.toHaveBeenCalled();
  });

  it('skips the handle lookup for a DID link and still reads Mastodon links', async () => {
    const loader = TestBed.inject(RadioPostLoader);
    await loader.load('https://bsky.app/profile/did:plc:singer/post/3kq');
    expect(resolveHandle).not.toHaveBeenCalled();
    expect((await loader.load('https://sea.example/@singer/123'))?.id).toBe('m1');
    expect(await loader.load('https://example.com/not-a-post')).toBeNull();
  });

  it('fails when Bluesky has no such post', async () => {
    getPostThread.mockReturnValue(of({ thread: { $type: 'app.bsky.feed.defs#notFoundPost' } }));
    await expect(
      TestBed.inject(RadioPostLoader).load('https://bsky.app/profile/did:plc:singer/post/3kq'),
    ).rejects.toThrow();
  });
});
