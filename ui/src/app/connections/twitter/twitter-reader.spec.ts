import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, Subject, Observable } from 'rxjs';
import { describe, it, expect, vi } from 'vitest';
import { Status } from '../../platform/api/models';
import { TwitterApi } from './twitter-api';
import { TwitterCache } from './twitter-cache';
import { TwitterFeed } from './twitter-feed';
import { TwitterProvider } from './twitter-provider';
import {
  TWITTER_READER,
  TwitterReader,
  TwitterReads,
  TwitterSessionScope,
  TwitterPage,
} from './twitter-reader';

const post = { id: 'twitter:17', account: { username: 'bird' } } as Status;
const follow = { username: 'bird', displayName: 'Bird', addedAt: 1, enabled: true };
const page = { statuses: [post], cursor: null, hasMore: false, skipped: 0 };

function session(reader: TwitterReader, viewer = 'one') {
  TestBed.resetTestingModule();
  const scope = new TwitterSessionScope('fixture', viewer);
  const paid = vi.fn(() => {
    throw new Error('unexpected legacy access');
  });
  TestBed.configureTestingModule({
    providers: [
      { provide: TWITTER_READER, useValue: { reader, scope } },
      { provide: TwitterApi, useFactory: paid },
      { provide: TwitterCache, useFactory: paid },
    ],
  });
  return { scope, paid, feed: TestBed.inject(TwitterFeed), reads: TestBed.inject(TwitterReads) };
}

describe('Twitter reader isolation', () => {
  it('reads one saved Home snapshot without a key or local follows', async () => {
    const savedHome = vi.fn(() => of({ statuses: [post], observedAt: 1, complete: false }));
    const { paid, scope } = session({ savedHome });
    const provider = TestBed.inject(TwitterProvider);
    expect(provider.linked()).toBe(true);
    expect(await firstValueFrom(provider.fetchPage())).toEqual({ items: [post], hasMore: false });
    expect(await firstValueFrom(provider.fetchPage())).toEqual({ items: [], hasMore: false });
    expect(savedHome).toHaveBeenCalledOnce();
    scope.close();
    expect(provider.linked()).toBe(false);
    expect(paid).not.toHaveBeenCalled();
  });

  it('does not fill missing operations from the paid reader', async () => {
    const { feed, reads, paid } = session({});
    for (const result of [
      reads.getProfile('bird'),
      reads.getPost('17'),
      reads.getReplies('17'),
      reads.search('bird'),
    ]) {
      await expect(firstValueFrom(result as Observable<unknown>)).rejects.toMatchObject({
        code: 'UNSUPPORTED_TWITTER_READ',
      });
    }
    await expect(firstValueFrom(feed.timeline(follow))).rejects.toMatchObject({
      code: 'UNSUPPORTED_TWITTER_READ',
    });
    expect(paid).not.toHaveBeenCalled();
  });

  it('cancels replies when the viewer disconnects and rejects a queued read', () => {
    const late = new Subject<TwitterPage>();
    const getReplies = vi.fn(() => late);
    const { reads, scope, paid } = session({ getReplies });
    const next = vi.fn();
    const queued = reads.getReplies('18');
    const active = reads.getReplies('17').subscribe(next);
    expect(late.observed).toBe(true);
    scope.close();
    queued.subscribe(next);
    late.next(page);
    expect(active.closed).toBe(true);
    expect(next).not.toHaveBeenCalled();
    expect(getReplies).toHaveBeenCalledOnce();
    expect(paid).not.toHaveBeenCalled();
  });

  it('keeps private timelines in one viewer session and rejects late responses after disconnect', async () => {
    const late = new Subject<TwitterPage>();
    const getUserPosts = vi.fn().mockReturnValueOnce(of(page)).mockReturnValue(late);
    const first = session({ getUserPosts });
    await firstValueFrom(first.feed.timeline(follow));
    expect(first.feed.findCached(post.id)).toEqual(post);
    const next = vi.fn();
    first.feed.timeline(follow, true).subscribe(next);
    await first.feed.hydrated;
    expect(late.observed).toBe(true);
    first.scope.close();
    late.next(page);
    expect(next).not.toHaveBeenCalled();
    expect(first.feed.findCached(post.id)).toBeNull();
    expect(first.paid).not.toHaveBeenCalled();
    const second = session({}, 'two');
    expect(await firstValueFrom(second.feed.cached('bird'))).toEqual([]);
    await second.feed.clear();
    expect(second.paid).not.toHaveBeenCalled();
  });
});
