import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Auth } from '../../platform/session/auth';
import { Server } from '../../platform/http/server';
import { FollowTrust } from '../../accounts/follow-trust';
import { TrustedAccounts } from '../../accounts/trusted-accounts';
import { Playback } from '../video-player/playback';
import { AnonymousPublicApi } from '../../accounts/anonymous/anonymous-public-api';
import { Status } from '../../platform/api/models';
import { RadioPlayer } from './radio-player';
import { accountScopeSuffix } from '../../platform/session/account-scope';
import { RadioPlaylists } from './radio-playlists';
import { BlueskyApi } from '../../connections/bluesky/bluesky-api';
import { BskyPostView, BskyThreadNode } from '../../connections/bluesky/bluesky-types';

describe('Radio playlists', () => {
  const api = { getStatus: vi.fn(), getContext: vi.fn() };
  const bluesky = { resolveHandle: vi.fn(), getPostThread: vi.fn() };
  let lists: RadioPlaylists;
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        { provide: Auth, useValue: { kind: signal('mastodon'), token: signal('test') } },
        { provide: Server, useValue: { baseUrl: signal('https://home.example') } },
        { provide: FollowTrust, useValue: { revision: signal(0) } },
        {
          provide: TrustedAccounts,
          useValue: { cwExpanded: () => false, sensitiveShown: () => false },
        },
        { provide: Playback, useValue: { register: () => () => undefined, started: vi.fn() } },
        { provide: AnonymousPublicApi, useValue: api },
        { provide: BlueskyApi, useValue: bluesky },
      ],
    });
    lists = TestBed.inject(RadioPlaylists);
  });
  it('accepts native, SoundCloud, Mixcloud and YouTube Music while rejecting inline-only and unsafe URLs', () => {
    for (const url of [
      'https://audio.example/song.mp3',
      'https://soundcloud.com/artist/song',
      'https://mixcloud.com/artist/mix/',
      'https://music.youtube.com/watch?v=z71d3cWLwsw',
    ]) {
      expect(lists.fromUrl(url)).toHaveLength(1);
    }
    for (const url of [
      'https://open.spotify.com/track/abc',
      // A bare YouTube link carries no hint that it is music.
      'https://youtu.be/z71d3cWLwsw',
      'javascript:alert(1)',
      'https://soundcloud.com.evil.example/artist/song',
    ]) {
      expect(lists.fromUrl(url)).toEqual([]);
    }
  });
  it('imports Wikimedia file pages as their files and Library of Congress items through the API', async () => {
    const fetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            item: { title: 'Song' },
            resources: [{ audio: 'https://tile.loc.gov/a/default.mp3' }],
          }),
        ),
    );
    vi.stubGlobal('fetch', fetch);
    try {
      const [file] = lists.fromUrl('https://commons.wikimedia.org/wiki/File:Sea_shanty.ogg');
      expect(file.media.url).toBe(
        'https://commons.wikimedia.org/wiki/Special:FilePath/Sea_shanty.ogg',
      );
      expect(lists.fromUrl('https://en.wikipedia.org/wiki/Sea_shanty.ogg')).toEqual([]);
      const result = await lists.importUrls(['https://www.loc.gov/item/jukebox-19856/']);
      expect(result.skipped).toBe(0);
      expect(result.tracks.map((track) => track.media.url)).toEqual([
        'https://tile.loc.gov/a/default.mp3',
      ]);
      expect(result.tracks[0].media.description).toBe('Song');
      expect(fetch).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it('saves multiple named playlists locally, reloads order and deletes only the selected playlist', () => {
    const tracks = [
      ...lists.fromUrl('https://audio.example/two.mp3'),
      ...lists.fromUrl('https://audio.example/one.mp3'),
    ];
    lists.save('Shanties', tracks);
    lists.save('Mix', lists.fromUrl('https://mixcloud.com/artist/mix/'));
    const id = lists.saved()[0].id;
    lists.saved.set([]);
    lists.refresh();
    expect(lists.saved().map((p) => p.name)).toEqual(['Shanties', 'Mix']);
    expect(lists.saved()[0].tracks.map((t) => t.media.url)).toEqual(tracks.map((t) => t.media.url));
    lists.remove(id);
    expect(lists.saved().map((p) => p.name)).toEqual(['Mix']);
  });
  it('imports every supported link from a self-reply thread and excludes other authors and branches through them', async () => {
    const post = (id: string, parent: string | null, author = 'artist'): Status =>
      ({
        id,
        in_reply_to_id: parent,
        account: { id: author, acct: author },
        visibility: 'public',
        media_attachments: [],
        content: `<a href="https://soundcloud.com/artist/${id}">Track</a><a href="https://mixcloud.com/artist/${id}/">Mix</a>`,
      }) as unknown as Status;
    api.getStatus.mockReturnValue(of(post('1', null)));
    api.getContext.mockReturnValue(
      of({
        ancestors: [],
        descendants: [post('2', '1'), post('3', '1', 'other'), post('4', '2'), post('5', '3')],
      }),
    );
    const result = await lists.importUrls(['https://sea.example/@artist/1'], true);
    expect(result.tracks.map((t) => t.post.id)).toEqual(['1', '1', '2', '2', '4', '4']);
    expect(result.skipped).toBe(0);
  });
  describe('Bluesky posts', () => {
    const bskyPost = (rkey: string, parent: string | null, author = 'singer'): BskyPostView =>
      ({
        uri: `at://did:plc:${author}/app.bsky.feed.post/${rkey}`,
        cid: `cid-${rkey}`,
        author: { did: `did:plc:${author}`, handle: `${author}.bsky.social` },
        record: {
          $type: 'app.bsky.feed.post',
          text: 'Track',
          createdAt: '2026-12-01T10:00:00.000Z',
          facets: [
            {
              index: { byteStart: 0, byteEnd: 5 },
              features: [
                {
                  $type: 'app.bsky.richtext.facet#link',
                  uri: `https://soundcloud.com/artist/${rkey}`,
                },
              ],
            },
          ],
          ...(parent
            ? {
                reply: {
                  root: { uri: 'at://did:plc:singer/app.bsky.feed.post/1', cid: 'cid-1' },
                  parent: { uri: `at://did:plc:singer/app.bsky.feed.post/${parent}`, cid: 'x' },
                },
              }
            : {}),
        },
        indexedAt: '2026-12-01T10:00:00.000Z',
      }) as BskyPostView;
    const node = (post: BskyPostView, replies: BskyThreadNode[] = []): BskyThreadNode => ({
      post,
      replies,
    });

    it('reads a playlist thread posted on Bluesky, self-replies only', async () => {
      bluesky.resolveHandle.mockReturnValue(of({ did: 'did:plc:singer' }));
      bluesky.getPostThread.mockReturnValue(
        of({
          thread: node(bskyPost('1', null), [
            node(bskyPost('2', '1'), [node(bskyPost('3', '2'))]),
            node(bskyPost('9', '1', 'stranger')),
          ]),
        }),
      );
      const result = await lists.importUrls(
        ['https://bsky.app/profile/singer.bsky.social/post/1'],
        true,
      );
      expect(bluesky.getPostThread).toHaveBeenCalledWith(
        'at://did:plc:singer/app.bsky.feed.post/1',
        201,
      );
      expect(result.tracks.map((track) => track.external?.url)).toEqual([
        'https://soundcloud.com/artist/1',
        'https://soundcloud.com/artist/2',
        'https://soundcloud.com/artist/3',
      ]);
      expect(result.skipped).toBe(0);
    });

    it('plays a Bluesky post linked from a Mastodon playlist reply, and a pasted one', async () => {
      bluesky.getPostThread.mockReturnValue(of({ thread: node(bskyPost('7', null)) }));
      api.getStatus.mockReturnValue(
        of({
          id: 'm1',
          in_reply_to_id: null,
          account: { id: 'artist', acct: 'artist' },
          visibility: 'public',
          media_attachments: [],
          content:
            '<p>1. Song <a href="https://bsky.app/profile/did:plc:singer/post/7">link</a></p>',
        } as unknown as Status),
      );
      api.getContext.mockReturnValue(of({ ancestors: [], descendants: [] }));
      const shared = await lists.importUrls(['https://sea.example/@artist/1'], true);
      expect(shared.tracks.map((track) => track.post.id)).toEqual([
        'bsky:at://did:plc:singer/app.bsky.feed.post/7',
      ]);
      const pasted = await lists.importUrls(['https://bsky.app/profile/did:plc:singer/post/7']);
      expect(pasted.tracks).toHaveLength(1);
      expect(bluesky.getPostThread).toHaveBeenLastCalledWith(
        'at://did:plc:singer/app.bsky.feed.post/7',
        0,
      );
    });
  });

  it('retains playable imports when another URL fails and does not autoplay', async () => {
    api.getStatus.mockReturnValue(throwError(() => new Error('gone')));
    const result = await lists.importUrls([
      'https://sea.example/@artist/9',
      'https://audio.example/song.mp3',
    ]);
    expect(result.tracks).toHaveLength(1);
    expect(result.skipped).toBe(1);
    expect(TestBed.inject(RadioPlayer).active()).toBe(false);
  });

  it('keeps a page-only track already stored in a playlist, marked rather than lost', () => {
    const player = TestBed.inject(RadioPlayer);
    const spotify = {
      id: 's',
      url: 'https://sea.example/@singer/s',
      visibility: 'public',
      account: { id: 'a', acct: 'singer' },
      content: '<a href="https://open.spotify.com/track/abc123">Spotify</a>',
      media_attachments: [],
    } as unknown as Status;
    const [track] = player.singleTracks(spotify);
    // An adopted thread can carry one; playing the playlist skips it.
    const id = lists.create('Thread', [track])!;
    lists.saved.set([]);
    lists.refresh();
    expect(
      lists
        .saved()
        .find((row) => row.id === id)!
        .tracks.map((item) => item.key),
    ).toEqual([track.key]);
  });

  it('reads a playlist stored with Studio’s retired authored flag as an ordinary one', () => {
    localStorage.setItem(
      'mockingbird_radio_playlists' + accountScopeSuffix(),
      JSON.stringify([{ id: 'old', name: 'Old', tracks: [], authored: true }]),
    );
    lists.refresh();
    expect(lists.saved()[0]).toEqual({ id: 'old', name: 'Old', tracks: [] });
  });
});
