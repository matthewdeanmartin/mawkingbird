import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AnonymousPublicApi } from '../../accounts/anonymous/anonymous-public-api';
import { FollowTrust } from '../../accounts/follow-trust';
import { TrustedAccounts } from '../../accounts/trusted-accounts';
import { adaptPost } from '../../connections/bluesky/bluesky-adapter';
import { BlueskyApi, tidFromSeed } from '../../connections/bluesky/bluesky-api';
import { BlueskySession } from '../../connections/bluesky/bluesky-session';
import { BskyPostView } from '../../connections/bluesky/bluesky-types';
import { Api } from '../../platform/api/api';
import { Status } from '../../platform/api/models';
import { Server } from '../../platform/http/server';
import { Auth } from '../../platform/session/auth';
import { Playback } from '../video-player/playback';
import { PlaylistPublisher } from './playlist-publisher';
import { RadioPlayer } from './radio-player';
import { RadioPlaylists } from './radio-playlists';

interface PostRecord {
  text: string;
  facets?: { index: { byteStart: number; byteEnd: number }; features: { uri?: string }[] }[];
  reply?: { root: { uri: string; cid: string }; parent: { uri: string; cid: string } };
  embed?: { $type: string; record: { uri: string; cid: string } };
}

function bskyPost(rkey: string, parent: string | null, link: string): BskyPostView {
  return {
    uri: `at://did:plc:me/app.bsky.feed.post/${rkey}`,
    cid: `cid-${rkey}`,
    author: { did: 'did:plc:me', handle: 'me.bsky.social' },
    record: {
      $type: 'app.bsky.feed.post',
      text: 'Song',
      createdAt: `2026-12-01T10:00:0${rkey.length}.000Z`,
      facets: [
        {
          index: { byteStart: 0, byteEnd: 4 },
          features: [{ $type: 'app.bsky.richtext.facet#link', uri: link }],
        },
      ],
      ...(parent
        ? {
            reply: {
              root: { uri: 'at://did:plc:me/app.bsky.feed.post/r', cid: 'cid-r' },
              parent: { uri: `at://did:plc:me/app.bsky.feed.post/${parent}`, cid: `cid-${parent}` },
            },
          }
        : {}),
    },
    indexedAt: '2026-12-01T10:00:00.000Z',
  } as BskyPostView;
}

describe('PlaylistPublisher on Bluesky', () => {
  let bluesky: Record<string, ReturnType<typeof vi.fn>>;
  let lists: RadioPlaylists;
  let publisher: PlaylistPublisher;
  let player: RadioPlayer;
  let posted: number;

  beforeEach(() => {
    localStorage.clear();
    posted = 0;
    bluesky = {
      post: vi.fn((_record: PostRecord, identity: { rkey: string }) =>
        of({ uri: `at://did:plc:me/app.bsky.feed.post/${identity.rkey}`, cid: `c${++posted}` }),
      ),
      deleteRecord: vi.fn(() => of({})),
      getAuthorFeed: vi.fn(() => of({ feed: [] })),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: Api, useValue: { verifyCredentials: vi.fn() } },
        { provide: BlueskyApi, useValue: bluesky },
        {
          provide: BlueskySession,
          useValue: { session: signal({ did: 'did:plc:me', handle: 'me.bsky.social' }) },
        },
        {
          provide: Auth,
          useValue: {
            kind: signal('bluesky'),
            token: signal(null),
            isAnonymous: false,
            isBlueskyPrimary: true,
          },
        },
        { provide: Server, useValue: { baseUrl: signal('') } },
        { provide: FollowTrust, useValue: { revision: signal(0) } },
        {
          provide: TrustedAccounts,
          useValue: { cwExpanded: () => false, sensitiveShown: () => false },
        },
        { provide: Playback, useValue: { register: () => () => undefined, started: vi.fn() } },
        { provide: AnonymousPublicApi, useValue: {} },
      ],
    });
    lists = TestBed.inject(RadioPlaylists);
    publisher = TestBed.inject(PlaylistPublisher);
    player = TestBed.inject(RadioPlayer);
  });

  const row = () => lists.saved()[0];
  const records = () => bluesky['post'].mock.calls.map((call) => call[0] as PostRecord);

  it('posts a root whose address is chosen first, then replies that quote Bluesky posts', async () => {
    const theirs = adaptPost({
      ...bskyPost('song', null, 'https://soundcloud.com/a/song'),
      author: { did: 'did:plc:singer', handle: 'singer.bsky.social' },
      uri: 'at://did:plc:singer/app.bsky.feed.post/song',
    });
    const mastodon = {
      id: '42',
      url: 'https://sea.example/@band/42',
      visibility: 'public',
      account: { acct: 'band@sea.example' },
      spoiler_text: '',
      sensitive: false,
      content: '<a href="https://soundcloud.com/band/tune">tune</a>',
      media_attachments: [],
    } as unknown as Status;
    const id = lists.save('Sea songs', [...player.tracks(theirs), ...player.tracks(mastodon)])!;
    const plan = publisher.plan(row(), 'bluesky');
    // No edit after posting: the root's address is known before it is written.
    expect(publisher.cost(plan)).toBe(3);
    expect(await publisher.publish(id, 'public', 'bluesky')).toBe(true);

    const rkey = tidFromSeed(`mb-playlist-${id}-root`);
    const url = `https://bsky.app/profile/me.bsky.social/post/${rkey}`;
    const [root, first, second] = records();
    expect(root.text).toContain('Sea songs');
    expect(root.text).not.toContain('https://');
    expect(root.facets?.[0].features[0].uri).toContain(
      `/playlists/shared?post=${encodeURIComponent(url)}`,
    );
    expect(bluesky['post'].mock.calls[0][1]).toMatchObject({ rkey });

    const rootRef = { uri: `at://did:plc:me/app.bsky.feed.post/${rkey}`, cid: 'c1' };
    expect(first.text).toBe('1. Song · @singer.bsky.social');
    expect(first.embed).toEqual({
      $type: 'app.bsky.embed.record',
      record: { uri: 'at://did:plc:singer/app.bsky.feed.post/song', cid: 'cid-song' },
    });
    expect(first.reply).toEqual({ root: rootRef, parent: rootRef });
    // A Mastodon post cannot be quoted from Bluesky: its reply links it.
    expect(second.embed).toBeUndefined();
    expect(second.text).toContain('@band@sea.example');
    expect(second.facets?.[0].features[0].uri).toBe('https://sea.example/@band/42');
    expect(second.reply?.parent.cid).toBe('c2');

    expect(row().published).toMatchObject({
      network: 'bluesky',
      rootId: rootRef.uri,
      rootCid: 'c1',
      url,
      entries: [{ cid: 'c2', quoted: true }, { cid: 'c3' }],
    });
    expect(publisher.cost(publisher.plan(row()))).toBe(0);
  });

  it('never edits a Bluesky thread: renames are ignored, removals delete and repost', async () => {
    const tracks = ['a', 'b', 'c'].flatMap((name) =>
      lists.fromUrl(`https://audio.example/${name}.mp3`),
    );
    const id = lists.save('Mix', tracks)!;
    await publisher.publish(id, 'public', 'bluesky');
    lists.update(id, (saved) => ({
      ...saved,
      name: 'Renamed',
      tracks: [saved.tracks[0], saved.tracks[2]],
    }));
    const plan = publisher.plan(row());
    expect(plan).toMatchObject({ network: 'bluesky', editRoot: false, edit: [], blocked: '' });
    expect(plan.remove).toHaveLength(2);
    expect(plan.post.map((item) => item.index)).toEqual([1]);
    bluesky['post'].mockClear();
    expect(await publisher.publish(id, 'public')).toBe(true);
    expect(bluesky['deleteRecord']).toHaveBeenCalledTimes(2);
    expect(records().map((record) => record.text)).toEqual(['2. c\naudio.example/c.mp3']);
    expect(row().published?.entries).toHaveLength(2);
  });

  it('keeps progress when Bluesky refuses a reply, and resumes from there', async () => {
    const id = lists.save(
      'Mix',
      ['a', 'b'].flatMap((name) => lists.fromUrl(`https://audio.example/${name}.mp3`)),
    )!;
    bluesky['post']
      .mockImplementationOnce((_r: PostRecord, identity: { rkey: string }) =>
        of({ uri: `at://did:plc:me/app.bsky.feed.post/${identity.rkey}`, cid: 'root' }),
      )
      .mockImplementationOnce(() => throwError(() => new Error('rate limited')));
    expect(await publisher.publish(id, 'public', 'bluesky')).toBe(false);
    expect(publisher.failed()).toBe(true);
    expect(row().published?.entries).toEqual([]);
    expect(await publisher.publish(id, 'public')).toBe(true);
    expect(row().published?.entries).toHaveLength(2);
  });

  it('finds and adopts a playlist thread the account posted on Bluesky', async () => {
    bluesky['getAuthorFeed'].mockReturnValue(
      of({
        feed: [
          { post: bskyPost('r', null, 'https://soundcloud.com/me/intro') },
          { post: bskyPost('x', 'r', 'https://soundcloud.com/me/one') },
          { post: bskyPost('xy', 'x', 'https://soundcloud.com/me/two') },
        ],
      }),
    );
    await publisher.find();
    expect(bluesky['getAuthorFeed']).toHaveBeenCalledWith(
      'did:plc:me',
      null,
      'posts_and_author_threads',
    );
    const [thread] = publisher.found()!;
    expect(thread.posts).toHaveLength(3);
    const id = await publisher.adopt(thread);
    expect(id).toBeTruthy();
    expect(row().published).toMatchObject({
      network: 'bluesky',
      rootId: 'at://did:plc:me/app.bsky.feed.post/r',
      rootCid: 'cid-r',
      entries: [
        { postId: 'at://did:plc:me/app.bsky.feed.post/r', cid: 'cid-r' },
        { postId: 'at://did:plc:me/app.bsky.feed.post/x', cid: 'cid-x' },
        { postId: 'at://did:plc:me/app.bsky.feed.post/xy', cid: 'cid-xy' },
      ],
    });
    // Found again, an adopted thread is not offered twice.
    await publisher.find();
    expect(publisher.found()).toEqual([]);
  });
});
