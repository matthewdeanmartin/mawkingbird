import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PageDiagnostics } from '../../platform/diagnostics/page-diagnostics';
import { AnonymousPublicApi } from '../../accounts/anonymous/anonymous-public-api';
import {
  adaptAnonymousAccount,
  adaptAnonymousStatus,
} from '../../accounts/anonymous/anonymous-mastodon-provider';
import { Api } from '../../platform/api/api';
import { Auth } from '../../platform/session/auth';
import { Status } from '../../platform/api/models';
import { FindSinglesPage } from './find-singles-page';
import { RadioPlaylists } from './radio-playlists';
import { SavedSingles } from './saved-singles';
import { SavedSearches } from '../../discovery/search/saved-searches';
import { emptySearch } from '../../discovery/search/mawkingbird-search';
import { serializeMastodonQuery } from '../../discovery/search/mastodon-query-serializer';
import { Playback } from '../video-player/playback';
import { TrustedAccounts } from '../../accounts/trusted-accounts';
import { FollowTrust } from '../../accounts/follow-trust';
import { BlueskyApi } from '../../connections/bluesky/bluesky-api';
import { BlueskyFeeds } from '../../connections/bluesky/bluesky-feeds';
import { BlueskySession } from '../../connections/bluesky/bluesky-session';
import { BskyPostView } from '../../connections/bluesky/bluesky-types';

describe('FindSinglesPage', () => {
  const audio = {
    id: 'audio',
    url: 'https://sea.example/@music/1',
    visibility: 'public',
    account: { acct: 'music' },
    media_attachments: [{ id: 'm', type: 'audio', url: 'https://audio.example/song.mp3' }],
  } as Status;
  const spotify = {
    ...audio,
    id: 'spotify',
    url: 'https://sea.example/@music/2',
    media_attachments: [],
    content: '<a href="https://open.spotify.com/track/abc123">Music</a>',
  } as Status;
  let api: {
    lookupAccount: ReturnType<typeof vi.fn>;
    getAccountStatuses: ReturnType<typeof vi.fn>;
    homeTimelinePage: ReturnType<typeof vi.fn>;
    listTimeline: ReturnType<typeof vi.fn>;
    lists: ReturnType<typeof vi.fn>;
    tagTimeline: ReturnType<typeof vi.fn>;
    search: ReturnType<typeof vi.fn>;
  };
  let auth: { isAnonymous: boolean; isBlueskyPrimary: boolean };

  beforeEach(() => {
    localStorage.clear();
    auth = { isAnonymous: false, isBlueskyPrimary: false };
    api = {
      lookupAccount: vi.fn(() => of({ id: 'account' })),
      getAccountStatuses: vi.fn((_: string, opts: { maxId?: string }) =>
        of(opts.maxId ? [] : [audio]),
      ),
      homeTimelinePage: vi.fn(() => of({ statuses: [audio], nextMaxId: null })),
      listTimeline: vi.fn((_: string, cursor?: string) => of(cursor ? [] : [audio])),
      lists: vi.fn(() => of([{ id: 'list', title: 'Music' }])),
      search: vi.fn(() => of({ accounts: [], hashtags: [], statuses: [] })),
      tagTimeline: vi.fn((_: string, cursor?: string) =>
        of(
          cursor
            ? []
            : [{ ...audio, id: 'tagged', content: '<a href="https://soundcloud.com/a/b">x</a>' }],
        ),
      ),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'singles/find', children: [] }]),
        { provide: Api, useValue: api },
        {
          provide: Auth,
          useValue: Object.assign(auth, { kind: signal('mastodon'), token: signal('test') }),
        },
        { provide: Playback, useValue: { register: () => () => undefined, started: vi.fn() } },
        {
          provide: TrustedAccounts,
          useValue: { cwExpanded: () => false, sensitiveShown: () => false },
        },
        { provide: FollowTrust, useValue: { revision: signal(0) } },
      ],
    });
  });

  it('automatically scans a shared account through the signed-in server, keeping nothing until asked', async () => {
    const publicLookup = vi.fn(() => throwError(() => new Error('origin blocks browser requests')));
    TestBed.overrideProvider(AnonymousPublicApi, { useValue: { lookupAccount: publicLookup } });
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: {
        snapshot: {},
        queryParamMap: of(convertToParamMap({ acct: 'MaQuest@djs.social' })),
      },
    });
    const fixture = TestBed.createComponent(FindSinglesPage);
    await fixture.componentInstance.scan.whenIdle();
    fixture.detectChanges();
    expect(api.lookupAccount).toHaveBeenCalledWith('MaQuest@djs.social');
    expect(publicLookup).not.toHaveBeenCalled();
    expect(fixture.componentInstance.player.resultTracks()).toHaveLength(1);
    expect(TestBed.inject(SavedSingles).items()).toEqual([]);
    expect(fixture.componentInstance.player.queue()).toEqual([]);
    expect(fixture.componentInstance.failed()).toBe(false);
  });

  it('logs an automatic lookup failure and gives a plain retry message', () => {
    const error = { status: 503, url: 'https://home.example/api/v1/accounts/lookup' };
    api.lookupAccount.mockReturnValue(throwError(() => error));
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: {
        snapshot: {},
        queryParamMap: of(convertToParamMap({ acct: 'music@sea.example' })),
      },
    });
    const diagnostics = vi.spyOn(TestBed.inject(PageDiagnostics), 'error');
    const fixture = TestBed.createComponent(FindSinglesPage);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Could not load audio. Try Find audio again.',
    );
    expect(diagnostics).toHaveBeenCalledWith('Radio', 'account-lookup:failed', error, {
      transport: 'signed-in',
      handle: 'music@sea.example',
    });
  });

  it('searches a hashtag, keeping link posts unless only native audio is wanted', async () => {
    const fixture = TestBed.createComponent(FindSinglesPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    page.chooseSource('tag');
    page.tag.set('#robotmusic');
    expect(page.searchReady()).toBe(true);
    page.discover();
    await page.scan.whenIdle();
    expect(api.tagTimeline).toHaveBeenCalledWith('robotmusic', undefined, 40, false);
    expect(page.scan.posts().map((post) => post.id)).toEqual(['tagged']);
    page.tag.set('not a tag!');
    expect(page.searchReady()).toBe(false);
  });

  it('reads a hashtag anonymously from the browsing server', async () => {
    auth.isAnonymous = true;
    const getTagTimeline = vi.fn(() => of([]));
    TestBed.overrideProvider(AnonymousPublicApi, { useValue: { getTagTimeline } });
    const fixture = TestBed.createComponent(FindSinglesPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    page.chooseSource('tag');
    page.tag.set('robotmusic');
    page.discover();
    await page.scan.whenIdle();
    expect(getTagTimeline).toHaveBeenCalledWith(
      expect.stringMatching(/^https:/),
      'robotmusic',
      undefined,
      40,
      false,
    );
    expect(api.tagTimeline).not.toHaveBeenCalled();
  });

  it('offers saved searches as their own choice and keeps only playable posts', async () => {
    const saved = TestBed.inject(SavedSearches);
    const hashtag = saved.save(
      'Robot music',
      { ...emptySearch('hashtags'), hashtag: { text: '#robotmusic' } },
      { instance: 'https://home.example', authenticated: true },
    );
    const posts = saved.save(
      'Banjo posts',
      { ...emptySearch('posts'), post: { words: 'banjo' } },
      { instance: 'https://home.example', authenticated: true },
    );
    saved.save('People', emptySearch('accounts'), { instance: '', authenticated: true });
    if (!hashtag.ok || !posts.ok) throw new Error('save failed');
    api.search.mockImplementation((_q: string, _type: string, options: { offset: number }) =>
      of({ accounts: [], hashtags: [], statuses: options.offset ? [] : [audio] }),
    );
    const fixture = TestBed.createComponent(FindSinglesPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    // Account searches cannot find posts, so they are not offered.
    expect(page.savedSearches().map((item) => item.name)).toEqual(['Banjo posts', 'Robot music']);
    expect(page.scopes().map((scope) => scope.value)).toContain('saved');
    page.chooseSource('saved');
    page.chooseSaved(hashtag.saved.id);
    page.discover();
    await page.scan.whenIdle();
    expect(api.tagTimeline).toHaveBeenCalledWith('robotmusic', undefined, 40, false);
    page.chooseSource('saved');
    page.chooseSaved(posts.saved.id);
    page.discover();
    await page.scan.whenIdle();
    // The same serialization the main Search screen sends.
    expect(api.search).toHaveBeenCalledWith(
      serializeMastodonQuery({ words: 'banjo' }),
      'statuses',
      { limit: 40, offset: 0 },
    );
    expect(page.scan.posts().map((post) => post.id)).toEqual(['audio']);
    for (const item of saved.all()) saved.delete(item.id);
  });

  it('shows the catalogue search in place of feed results for a catalogue source', () => {
    const fixture = TestBed.createComponent(FindSinglesPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    page.chooseSource('catalogue');
    fixture.detectChanges();
    expect(page.catalogueSource()).toBe(true);
    expect(fixture.nativeElement.querySelector('app-catalogue-panel')).toBeTruthy();
    // Inactive tab panels stay in the page, hidden; the visible one has no feed form.
    const visible = fixture.nativeElement.querySelector('[role="tabpanel"]:not([hidden])');
    expect(visible.querySelector('app-catalogue-panel')).toBeTruthy();
    expect(visible.textContent).not.toContain('Find audio');
  });

  it('resolves a shared account at its origin and paginates with raw server IDs', async () => {
    const accountRef = { server: 'https://sea.example', id: '17' };
    const publicApi = {
      lookupAccount: vi.fn(() =>
        of(
          adaptAnonymousAccount(
            { id: '17', acct: 'singer', username: 'singer' } as Status['account'],
            accountRef.server,
          ),
        ),
      ),
      getAccountStatuses: vi.fn((_: unknown, opts: { maxId?: string }) =>
        of(opts.maxId ? [] : [adaptAnonymousStatus({ ...audio, id: '123' }, accountRef.server)]),
      ),
    };
    auth.isAnonymous = true;
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: {
        snapshot: {},
        queryParamMap: of(convertToParamMap({ acct: 'singer@sea.example' })),
      },
    });
    TestBed.overrideProvider(AnonymousPublicApi, { useValue: publicApi });
    const fixture = TestBed.createComponent(FindSinglesPage);
    await fixture.componentInstance.scan.whenIdle();
    expect(publicApi.lookupAccount).toHaveBeenCalledWith('https://sea.example', 'singer');
    expect(publicApi.getAccountStatuses).toHaveBeenNthCalledWith(
      2,
      accountRef,
      expect.objectContaining({ maxId: '123' }),
    );
    expect(fixture.componentInstance.player.active()).toBe(false);
  });

  it('waits for an explicit action, resolves an account, and discovers its media', async () => {
    const fixture = TestBed.createComponent(FindSinglesPage);
    fixture.detectChanges();
    expect(api.lookupAccount).not.toHaveBeenCalled();
    expect(
      Array.from(
        fixture.nativeElement.querySelectorAll('[role="tab"]') as NodeListOf<HTMLElement>,
        (tab) => tab.textContent?.trim(),
      ),
    ).toEqual(['Account', 'Tags', 'Home', 'List', 'Catalogues', 'Links']);
    const page = fixture.componentInstance;
    page.handle.set('@music@server.example');
    page.discover();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(api.lookupAccount).toHaveBeenCalledWith('music@server.example');
    expect(api.getAccountStatuses).toHaveBeenNthCalledWith(1, 'account', {
      maxId: undefined,
      limit: 40,
      onlyMedia: false,
      excludeReblogs: true,
    });
    expect(page.scan.posts()).toEqual([audio]);
    expect(fixture.nativeElement.textContent).toContain('Reached the end');
    // A scan says how far it got and how many requests that took.
    expect(page.progress()).toBe('Scanned 1 posts in 2 API calls · 1 with music');
    // Results are compact rows to pick from, not full posts with reply and like.
    const result = fixture.nativeElement.querySelector('app-track-result') as HTMLElement;
    expect(result.textContent).toContain('Save single');
    expect(result.textContent).toContain('Open thread');
    expect(result.querySelector('[aria-label*="Reply" i], [aria-label*="Like" i]')).toBeNull();
  });

  it('finds external players by default and restricts every feed to native audio on request', async () => {
    const video = {
      ...spotify,
      id: 'video',
      url: 'https://sea.example/@music/3',
      content: '<a href="https://youtu.be/abcdefghijk">Video</a>',
    };
    const music = {
      ...spotify,
      id: 'music',
      url: 'https://sea.example/@music/4',
      content: '<a href="https://music.youtube.com/watch?v=z71d3cWLwsw">Sea shanty</a>',
    };
    api.homeTimelinePage.mockReturnValue(
      of({ statuses: [audio, spotify, video, music], nextMaxId: null }),
    );
    const fixture = TestBed.createComponent(FindSinglesPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    page.chooseSource('home');
    fixture.detectChanges();
    const nativeFilter = Array.from(
      fixture.nativeElement.querySelectorAll('mb-checkbox') as NodeListOf<HTMLElement>,
    ).find((checkbox) => checkbox.textContent?.includes('Only native Mastodon audio'))!;
    expect(nativeFilter.querySelector('input')!.checked).toBe(false);
    page.discover();
    await fixture.whenStable();
    expect(page.scan.posts()).toEqual([audio, spotify, music]);
    // Ticking the filter searches again at once.
    page.changeNativeOnly(true);
    expect(page.started()).toBe(true);
    await fixture.whenStable();
    expect(page.scan.posts()).toEqual([audio]);
    page.chooseSource('account');
    page.handle.set('music');
    page.discover();
    await fixture.whenStable();
    expect(api.getAccountStatuses).toHaveBeenCalledWith(
      'account',
      expect.objectContaining({ onlyMedia: true }),
    );
  });

  it('places scan continuation before the progress count', () => {
    const fixture = TestBed.createComponent(FindSinglesPage);
    fixture.componentInstance.started.set(true);
    fixture.componentInstance.scanReady.set(true);
    fixture.detectChanges();
    const more = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('Continue scanning'))!;
    const progress = fixture.nativeElement.querySelector('p.progress');
    expect(progress.textContent).toContain('Scanned');
    expect(more.compareDocumentPosition(progress) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('uses the home pagination cursor and loads lists only on selection', async () => {
    const fixture = TestBed.createComponent(FindSinglesPage);
    const page = fixture.componentInstance;
    expect(api.lists).not.toHaveBeenCalled();
    page.chooseSource('home');
    page.discover();
    await fixture.whenStable();
    expect(api.homeTimelinePage).toHaveBeenCalledWith(undefined);
    page.chooseSource('list');
    expect(page.lists()).toEqual([{ id: 'list', title: 'Music' }]);
    page.listId.set('list');
    page.discover();
    await fixture.whenStable();
    expect(api.listTimeline).toHaveBeenCalledWith('list', undefined, 40);
    expect(api.listTimeline).toHaveBeenCalledWith('list', 'audio', 40);
  });

  it('cancels account resolution when leaving and prevents anonymous API calls', () => {
    const pending = new Subject<{ id: string }>();
    api.lookupAccount.mockReturnValue(pending);
    const fixture = TestBed.createComponent(FindSinglesPage);
    fixture.componentInstance.handle.set('music');
    fixture.componentInstance.discover();
    fixture.destroy();
    expect(pending.observed).toBe(false);
    expect(api.getAccountStatuses).not.toHaveBeenCalled();
    auth.isAnonymous = true;
    const anonymous = TestBed.createComponent(FindSinglesPage);
    anonymous.detectChanges();
    expect(anonymous.componentInstance.scopes().map((scope) => scope.value)).not.toContain('home');
    anonymous.componentInstance.chooseSource('list');
    anonymous.componentInstance.discover();
    expect(api.lists).not.toHaveBeenCalled();
  });

  it('saves results as Singles, including players that only play on their own page', async () => {
    api.homeTimelinePage.mockReturnValue(of({ statuses: [audio, spotify], nextMaxId: null }));
    const fixture = TestBed.createComponent(FindSinglesPage);
    const page = fixture.componentInstance;
    page.chooseSource('home');
    page.discover();
    await fixture.whenStable();
    expect(page.canKeep(spotify)).toBe(true);
    page.keepResults();
    expect(page.message()).toBe('Saved 2 singles.');
    fixture.detectChanges();
    // The confirmation says where they went.
    const kept = fixture.nativeElement.querySelector('p.kept') as HTMLElement;
    expect(kept.querySelector('a')?.getAttribute('href')).toBe('/singles');
    expect(page.isKept(spotify)).toBe(true);
    // Pressed again, Saved takes the recording back out.
    page.keep(spotify);
    expect(page.isKept(spotify)).toBe(false);
    page.keep(spotify);
    expect(page.isKept(spotify)).toBe(true);
    expect(
      TestBed.inject(SavedSingles)
        .items()
        .map((item) => item.track.post.id),
    ).toEqual(['spotify', 'audio']);
    // Saving never changes what is playing.
    expect(page.player.queue()).toEqual([]);
  });

  it('adds only continuous recordings when finding for a playlist', async () => {
    const queryParamMap = new BehaviorSubject(convertToParamMap({}));
    TestBed.overrideProvider(ActivatedRoute, { useValue: { snapshot: {}, queryParamMap } });
    const playlists = TestBed.inject(RadioPlaylists);
    playlists.refresh();
    const id = playlists.create('Road trip')!;
    queryParamMap.next(convertToParamMap({ playlist: id }));
    api.homeTimelinePage.mockReturnValue(of({ statuses: [audio, spotify], nextMaxId: null }));
    const fixture = TestBed.createComponent(FindSinglesPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Add to Road trip');
    page.chooseSource('home');
    page.discover();
    await fixture.whenStable();
    expect(page.canKeep(spotify)).toBe(false);
    expect(page.keepLabel()).toBe('findSingles.addToPlaylist');
    page.keepResults();
    expect(page.message()).toBe('Added 1 to Road trip.');
    expect(playlists.saved()[0].tracks.map((track) => track.post.id)).toEqual(['audio']);
  });

  it('opens pasted links as results', async () => {
    const fixture = TestBed.createComponent(FindSinglesPage);
    const page = fixture.componentInstance;
    const importUrls = vi
      .spyOn(TestBed.inject(RadioPlaylists), 'importUrls')
      .mockResolvedValue({ tracks: page.player.tracks(audio), skipped: 1 });
    page.chooseSource('links');
    page.importText.set('see https://sea.example/@music/1 and https://nope.example/x');
    await page.openLinks();
    fixture.detectChanges();
    expect(importUrls).toHaveBeenCalledWith(
      ['https://sea.example/@music/1', 'https://nope.example/x'],
      true,
    );
    expect(page.results().map((post) => post.id)).toEqual(['audio']);
    expect(fixture.nativeElement.textContent).toContain('skipped: 1');
  });

  describe('on Bluesky', () => {
    const bskyPost = (rkey: string, text: string, link: string): BskyPostView =>
      ({
        uri: `at://did:plc:singer/app.bsky.feed.post/${rkey}`,
        cid: `cid-${rkey}`,
        author: { did: 'did:plc:singer', handle: 'singer.bsky.social' },
        record: {
          $type: 'app.bsky.feed.post',
          text,
          createdAt: '2026-12-01T10:00:00.000Z',
          facets: [
            {
              index: { byteStart: 0, byteEnd: new TextEncoder().encode(text).length },
              features: [{ $type: 'app.bsky.richtext.facet#link', uri: link }],
            },
          ],
        },
        indexedAt: '2026-12-01T10:00:00.000Z',
      }) as BskyPostView;
    const song = bskyPost('song', 'listen', 'https://soundcloud.com/singer/song');
    const plain = bskyPost('plain', 'hello', 'https://example.com/');
    let bluesky: Record<string, ReturnType<typeof vi.fn>>;

    beforeEach(() => {
      bluesky = {
        getTimeline: vi.fn((cursor: string | null) =>
          of(cursor ? { feed: [] } : { feed: [{ post: song }, { post: plain }], cursor: 'c2' }),
        ),
        getAuthorFeed: vi.fn(() => of({ feed: [{ post: song }] })),
        searchPosts: vi.fn(() => of({ posts: [song] })),
        getFeed: vi.fn(() => of({ feed: [{ post: song }] })),
        getListFeed: vi.fn(() => of({ feed: [{ post: song }] })),
      };
      TestBed.overrideProvider(BlueskyApi, { useValue: bluesky });
      TestBed.overrideProvider(BlueskySession, {
        useValue: { session: signal({ did: 'did:plc:me' }) },
      });
      TestBed.overrideProvider(BlueskyFeeds, {
        useValue: {
          load: () =>
            of([
              {
                uri: 'at://did:plc:x/app.bsky.feed.generator/jazz',
                kind: 'feed',
                displayName: 'Jazz',
              },
              {
                uri: 'at://did:plc:me/app.bsky.graph.list/band',
                kind: 'list',
                displayName: 'Band',
              },
            ]),
        },
      });
    });

    it('opens on Bluesky for a Bluesky sign-in and scans its home for music', async () => {
      auth.isBlueskyPrimary = true;
      Object.assign(auth, { isForeignPrimary: true });
      const fixture = TestBed.createComponent(FindSinglesPage);
      const page = fixture.componentInstance;
      fixture.detectChanges();
      expect(page.source()).toBe('bluesky');
      expect(page.scopes()[0].value).toBe('bluesky');
      expect(page.scopes().map((scope) => scope.value)).not.toContain('home');
      // Left on from a Mastodon search, the native-audio filter would hide every Bluesky post.
      page.player.nativeOnly.set(true);
      page.discover();
      await page.scan.whenIdle();
      expect(bluesky['getTimeline']).toHaveBeenCalledWith(null);
      expect(page.scan.posts().map((post) => post.id)).toEqual([
        'bsky:at://did:plc:singer/app.bsky.feed.post/song',
      ]);
      expect(api.homeTimelinePage).not.toHaveBeenCalled();
    });

    it('adds Bluesky beside the Mastodon sources and searches a hashtag there', async () => {
      const fixture = TestBed.createComponent(FindSinglesPage);
      const page = fixture.componentInstance;
      fixture.detectChanges();
      const values = page.scopes().map((scope) => scope.value);
      expect(values.indexOf('bluesky')).toBeGreaterThan(values.indexOf('home'));
      page.chooseSource('bluesky');
      page.chooseBlueskyScope('tag');
      page.blueskyTag.set('#nowplaying');
      expect(page.searchReady()).toBe(true);
      page.discover();
      await page.scan.whenIdle();
      expect(bluesky['searchPosts']).toHaveBeenCalledWith({ text: '#nowplaying' }, null);
      expect(page.scan.posts()).toHaveLength(1);
      page.blueskyTag.set('not a tag!');
      expect(page.searchReady()).toBe(false);
    });

    it('scans one account without replies, and a saved list through its own call', async () => {
      const fixture = TestBed.createComponent(FindSinglesPage);
      const page = fixture.componentInstance;
      fixture.detectChanges();
      page.chooseSource('bluesky');
      page.chooseBlueskyScope('account');
      expect(page.searchReady()).toBe(false);
      page.blueskyHandle.set('@singer.bsky.social');
      page.discover();
      await page.scan.whenIdle();
      expect(bluesky['getAuthorFeed']).toHaveBeenCalledWith(
        'singer.bsky.social',
        null,
        'posts_no_replies',
      );
      page.chooseBlueskyScope('feed');
      expect(page.feeds()?.map((feed) => feed.displayName)).toEqual(['Jazz', 'Band']);
      page.blueskyFeed.set('at://did:plc:me/app.bsky.graph.list/band');
      page.discover();
      await page.scan.whenIdle();
      expect(bluesky['getListFeed']).toHaveBeenCalledWith(
        'at://did:plc:me/app.bsky.graph.list/band',
        null,
      );
      expect(bluesky['getFeed']).not.toHaveBeenCalled();
    });

    it('lets a signed-out reader scan one Bluesky account through the public AppView', async () => {
      auth.isAnonymous = true;
      TestBed.overrideProvider(BlueskySession, { useValue: { session: signal(null) } });
      TestBed.overrideProvider(AnonymousPublicApi, { useValue: {} });
      const fixture = TestBed.createComponent(FindSinglesPage);
      const page = fixture.componentInstance;
      fixture.detectChanges();
      const scope = page.scopes().find((item) => item.value === 'bluesky');
      expect(scope?.hint).toBe('Everything one Bluesky account has posted.');
      page.chooseSource('bluesky');
      page.blueskyScope.set('home');
      expect(page.searchReady()).toBe(false);
      page.blueskyHandle.set('singer.bsky.social');
      expect(page.searchReady()).toBe(true);
      page.discover();
      await page.scan.whenIdle();
      expect(bluesky['getAuthorFeed']).toHaveBeenCalledWith(
        'singer.bsky.social',
        null,
        'posts_no_replies',
      );
      expect(bluesky['getTimeline']).not.toHaveBeenCalled();
    });

    it('offers no Bluesky source to a Mastodon account that never connected Bluesky', () => {
      TestBed.overrideProvider(BlueskySession, { useValue: { session: signal(null) } });
      const fixture = TestBed.createComponent(FindSinglesPage);
      fixture.detectChanges();
      expect(fixture.componentInstance.scopes().map((scope) => scope.value)).not.toContain(
        'bluesky',
      );
    });
  });
});
