import { signal } from '@angular/core';
import { TwitterFeed } from '../../connections/twitter/twitter-feed';
import { TwitterApi } from '../../connections/twitter/twitter-api';
import { BlueskySession } from '../../connections/bluesky/bluesky-session';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ThreadLoader } from './thread-loader';
import { ThreadPreload } from './thread-preload';
import { Auth } from '../../platform/session/auth';
import { SearchServer } from '../../platform/http/search-server';
import { Status } from '../../platform/api/models';
import { anonymousStatusRouteRef } from '../../accounts/anonymous/anonymous-route-ref';
import { saveMisskeyIdentity } from '../../connections/misskey/misskey-identity-store';
import { BlueskyApi } from '../../connections/bluesky/bluesky-api';
import { AnonymousPublicApi } from '../../accounts/anonymous/anonymous-public-api';
import { of, throwError, Subject } from 'rxjs';

const ORIGINAL = 'https://graz.social/@publicvoit/117170026233980502';

const REMOTE = 'https://graz.social/api/v1/statuses/117170026233980502';

const REF = {
  server: 'https://graz.social',
  id: '117170026233980502',
  originalUrl: ORIGINAL,
};

function localStatus(id = 'local-9'): Status {
  return {
    id,
    in_reply_to_id: null,
    url: ORIGINAL,
    content: '<p>The post, in full</p>',
    account: { id: '7', username: 'publicvoit', acct: 'publicvoit@graz.social' },
  } as unknown as Status;
}

/**
 * A post on someone else's server, opened by a reader who does have a home
 * server of their own.
 *
 * The id says "read this from graz.social". Doing that literally means an
 * unauthenticated fetch, which quietly hides followers-only and unlisted posts
 * — a downgrade a signed-in reader never asked for. These ids reach a signed-in
 * session through history, bookmarks and the reader's library, so this is not
 * an edge case.
 */
describe('ThreadLoader resolving a remote post through the home server', () => {
  let httpMock: HttpTestingController;

  function setUp(options: { mastodonToken?: boolean; searchServer?: boolean } = {}): ThreadLoader {
    TestBed.configureTestingModule({
      providers: [
        ThreadLoader,
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        {
          provide: Auth,
          useValue: {
            identityKey: () => 'test',
            lacksMastodonToken: options.mastodonToken === false,
          },
        },
        { provide: SearchServer, useValue: { active: () => options.searchServer === true } },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    return TestBed.inject(ThreadLoader);
  }

  beforeEach(() => {
    localStorage.clear();
  });

  it('asks its own server to resolve the post, rather than fetching it unauthenticated', () => {
    const loader = setUp({ mastodonToken: true });
    loader.load(anonymousStatusRouteRef(REF));

    const search = httpMock.expectOne((r) => r.url === '/api/v2/search');
    expect(search.request.params.get('q')).toBe(ORIGINAL);
    expect(search.request.params.get('resolve')).toBe('true');
    // The whole point: no direct call to the remote server.
    httpMock.expectNone((r) => r.url.startsWith('https://graz.social'));

    search.flush({ accounts: [], statuses: [localStatus()], hashtags: [] });

    expect(loader.status()?.id).toBe('local-9');
    // A local copy is an ordinary status, not a read-only public one.
    expect(loader.isAnonymousPublic()).toBe(false);
  });

  it('loads the conversation with the local id, which sees replies the remote would not show', () => {
    const loader = setUp({ mastodonToken: true });
    loader.load(anonymousStatusRouteRef(REF));

    httpMock
      .expectOne((r) => r.url === '/api/v2/search')
      .flush({ accounts: [], statuses: [localStatus()], hashtags: [] });

    const context = httpMock.expectOne('/api/v1/statuses/local-9/context');
    context.flush({ ancestors: [], descendants: [localStatus('local-10')] });

    expect(loader.descendants()).toHaveLength(1);
  });

  it('falls back to the public fetch when our server does not know the post', () => {
    // Legitimate: a server may simply not federate with that instance. Falling
    // back is strictly better than an error.
    const loader = setUp({ mastodonToken: true });
    loader.load(anonymousStatusRouteRef(REF));

    httpMock
      .expectOne((r) => r.url === '/api/v2/search')
      .flush({ accounts: [], statuses: [], hashtags: [] });

    // The remote has no other address for it, so it is shown as the remote has
    // it, from the one read already made.
    httpMock.expectOne(REMOTE).flush(localStatus());
    httpMock.expectOne(`${REMOTE}/context`);
    httpMock.expectNone(REMOTE);
    expect(loader.isAnonymousPublic()).toBe(true);
    expect(loader.status()).not.toBeNull();
  });

  it('looks up the canonical address when the page address does not resolve', () => {
    const loader = setUp({ mastodonToken: true });
    loader.load(anonymousStatusRouteRef(REF));
    httpMock
      .expectOne((r) => r.url === '/api/v2/search')
      .flush({ accounts: [], statuses: [], hashtags: [] });
    const uri = 'https://graz.social/users/publicvoit/statuses/117170026233980502';
    httpMock.expectOne(REMOTE).flush({ ...localStatus(), uri });
    const second = httpMock.expectOne((r) => r.url === '/api/v2/search');
    expect(second.request.params.get('q')).toBe(uri);
    second.flush({ accounts: [], statuses: [localStatus()], hashtags: [] });
    expect(loader.status()?.id).toBe('local-9');
    expect(loader.isAnonymousPublic()).toBe(false);
  });

  it('resolves a link that carries only an id and its server', () => {
    const loader = setUp({ mastodonToken: true });
    loader.load(anonymousStatusRouteRef({ server: REF.server, id: REF.id }));
    httpMock.expectOne(REMOTE).flush(localStatus('117170026233980502'));
    const search = httpMock.expectOne((r) => r.url === '/api/v2/search');
    expect(search.request.params.get('q')).toBe(ORIGINAL);
    search.flush({ accounts: [], statuses: [localStatus()], hashtags: [] });
    expect(loader.status()?.id).toBe('local-9');
    expect(loader.publicOriginalUrl()).toBe(ORIGINAL);
  });

  it('falls back when the resolve request itself fails', () => {
    const loader = setUp({ mastodonToken: true });
    loader.load(anonymousStatusRouteRef(REF));

    httpMock
      .expectOne((r) => r.url === '/api/v2/search')
      .flush('nope', { status: 503, statusText: 'Service Unavailable' });

    // Two: the status and its context, which is what the public path does.
    expect(httpMock.match((r) => r.url.startsWith('https://graz.social')).length).toBeGreaterThan(
      0,
    );
    expect(loader.isAnonymousPublic()).toBe(true);
  });

  it('does not try to resolve without a Mastodon token', () => {
    // Anonymous and Bluesky-primary both land here: there is no home server
    // that could fetch on our behalf.
    const loader = setUp({ mastodonToken: false });
    loader.load(anonymousStatusRouteRef(REF));

    httpMock.expectNone((r) => r.url === '/api/v2/search');
    // Two: the status and its context, which is what the public path does.
    expect(httpMock.match((r) => r.url.startsWith('https://graz.social')).length).toBeGreaterThan(
      0,
    );
  });

  it('does not route a resolve through a separately chosen search server', () => {
    // That host is one we read anonymously by design; it is not ours to ask.
    const loader = setUp({ mastodonToken: true, searchServer: true });
    loader.load(anonymousStatusRouteRef(REF));

    httpMock.expectNone((r) => r.url === '/api/v2/search');
    // Two: the status and its context, which is what the public path does.
    expect(httpMock.match((r) => r.url.startsWith('https://graz.social')).length).toBeGreaterThan(
      0,
    );
  });

  it('reads the post directly when the id carries no original URL to resolve by', () => {
    // The feed-id form has no URL in it; there is nothing to hand the server.
    const loader = setUp({ mastodonToken: true });
    loader.load('anonymous-mastodon:graz.social:117170026233980502');

    httpMock.expectNone((r) => r.url === '/api/v2/search');
    // Two: the status and its context, which is what the public path does.
    expect(httpMock.match((r) => r.url.startsWith('https://graz.social')).length).toBeGreaterThan(
      0,
    );
  });
});

describe('ThreadLoader with a preloaded thread', () => {
  let httpMock: HttpTestingController;
  let loader: ThreadLoader;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ThreadLoader,
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        { provide: Auth, useValue: { identityKey: () => 'test', lacksMastodonToken: false } },
        { provide: SearchServer, useValue: { active: () => false } },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    loader = TestBed.inject(ThreadLoader);
  });

  it('shows what it was handed without asking any server', () => {
    const root = localStatus('1');
    const reply = { ...localStatus('2'), in_reply_to_id: '1' };
    TestBed.inject(ThreadPreload).offer('1', { status: root, ancestors: [], descendants: [reply] });
    loader.load('1');

    httpMock.expectNone(() => true);
    expect(loader.loading()).toBe(false);
    expect(loader.thread().map((post) => post.id)).toEqual(['1', '2']);
  });

  it('uses an offer once, and only for its own id', () => {
    const preload = TestBed.inject(ThreadPreload);
    preload.offer('1', { status: localStatus('1'), ancestors: [], descendants: [] });
    loader.load('9');
    httpMock.expectOne('/api/v1/statuses/9');
    loader.load('1');
    httpMock.expectOne('/api/v1/statuses/1');
  });
});

/** Watch keeps a thread open as a live chat and re-reads its replies on a timer. */
describe('ThreadLoader refreshing replies', () => {
  let httpMock: HttpTestingController;
  let loader: ThreadLoader;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ThreadLoader,
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        { provide: Auth, useValue: { identityKey: () => 'test', lacksMastodonToken: false } },
        { provide: SearchServer, useValue: { active: () => false } },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    loader = TestBed.inject(ThreadLoader);
  });

  it('re-reads the context quietly, keeping the post, and one request at a time', () => {
    loader.load('1');
    httpMock.expectOne('/api/v1/statuses/1').flush(localStatus('1'));
    httpMock.expectOne('/api/v1/statuses/1/context').flush({ ancestors: [], descendants: [] });
    expect(loader.canRefreshReplies).toBe(true);

    loader.refreshReplies();
    loader.refreshReplies();
    const context = httpMock.expectOne('/api/v1/statuses/1/context');
    expect(loader.loading()).toBe(false);
    context.flush({ ancestors: [], descendants: [localStatus('2')] });
    expect(loader.status()?.id).toBe('1');
    expect(loader.descendants().map((post) => post.id)).toEqual(['2']);

    loader.refreshReplies();
    httpMock
      .expectOne('/api/v1/statuses/1/context')
      .flush('down', { status: 503, statusText: 'Service Unavailable' });
    expect(loader.descendants().map((post) => post.id)).toEqual(['2']);
  });

  it('never polls Twitter, whose replies are paid per request', () => {
    loader.load('twitter:123');
    loader.refreshReplies();
    expect(loader.canRefreshReplies).toBe(false);
    httpMock.expectNone((request) => request.url.endsWith('/context'));
  });
});

/**
 * A Misskey note (`mk:` id), read as the active Misskey identity: the note,
 * its parents (nearest first from the API, oldest first on screen) and its
 * direct replies, all from the reader's own Misskey server.
 */
describe('ThreadLoader with a Misskey note', () => {
  let httpMock: HttpTestingController;

  const user = { id: 'u1', name: null, username: 'alice', host: null, avatarUrl: null };
  const mkNote = (id: string, replyId: string | null = null) => ({
    id,
    createdAt: '2026-11-09T10:00:00.000Z',
    text: `note ${id}`,
    user,
    userId: 'u1',
    visibility: 'public',
    replyId,
  });

  function setUp(activeKey: string | null, current = signal(activeKey)): ThreadLoader {
    TestBed.configureTestingModule({
      providers: [
        ThreadLoader,
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        {
          provide: Auth,
          useValue: {
            identityKey: () => current() ?? 'none',
            activeMisskeyKey: current,
            lacksMastodonToken: true,
          },
        },
        { provide: SearchServer, useValue: { active: () => false } },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    return TestBed.inject(ThreadLoader);
  }

  beforeEach(() => localStorage.clear());

  it('asks the reader to sign in when no Misskey identity is active', () => {
    const loader = setUp(null);
    loader.load('mk:n2');
    expect(loader.loading()).toBe(false);
    expect(loader.loadError()).toBeTruthy();
    httpMock.verify();
  });

  it('pins a legacy note to its initial issuer on a viewer switch', async () => {
    const key = saveMisskeyIdentity(
      { server: 'https://misskey.io', userId: 'me', username: 'me', name: null, avatarUrl: null },
      { token: 'secret' },
    );
    const current = signal<string | null>(key);
    const loader = setUp(key, current);
    loader.load('mk:n2');
    TestBed.tick();
    const initial = httpMock.match(() => true);
    expect(initial).toHaveLength(3);
    current.set(null);
    TestBed.tick();
    expect(initial.every((req) => req.cancelled)).toBe(true);
    const requests = httpMock.match((req) => req.url.startsWith('https://misskey.io/api/notes/'));
    expect(requests).toHaveLength(3);
    for (const req of requests) {
      expect(req.request.body.i).toBeUndefined();
      req.flush(req.request.url.endsWith('/show') ? mkNote('n2') : []);
    }
    await vi.waitFor(() => expect(loader.status()?.url).toBe('https://misskey.io/notes/n2'));
    httpMock.verify();
  });

  it('reads the qualified issuer publicly without the active token, including refreshes', async () => {
    const key = saveMisskeyIdentity(
      { server: 'https://misskey.io', userId: 'me', username: 'me', name: null, avatarUrl: null },
      { token: 'secret' },
    );
    const loader = setUp(key);
    loader.load('mk:n2@other.test');
    const calls = httpMock.match((req) => req.url.startsWith('https://other.test/api/notes/'));
    expect(calls).toHaveLength(3);
    for (const req of calls) {
      expect(req.request.body.noteId).toBe('n2');
      expect(req.request.body.i).toBeUndefined();
      req.flush(req.request.url.endsWith('/show') ? mkNote('n2') : []);
    }
    await vi.waitFor(() => expect(loader.status()?.url).toBe('https://other.test/notes/n2'));
    loader.refreshReplies();
    const refresh = httpMock.expectOne('https://other.test/api/notes/children');
    expect(refresh.request.body.i).toBeUndefined();
    refresh.flush([mkNote('n3', 'n2')]);
    await vi.waitFor(() =>
      expect(loader.descendants()[0]?.url).toBe('https://other.test/notes/n3'),
    );
    httpMock.verify();
  });

  it('never falls back to the active server for malformed qualified ids', () => {
    const loader = setUp(null);
    for (const id of ['mk:x@user@other.test', 'mk:x@other.test/path', 'mk:x@127.0.0.1']) {
      loader.load(id);
      expect(loader.loadError()).toBeTruthy();
    }
    httpMock.verify();
  });

  it('loads the note, its parents oldest first, and its replies', async () => {
    const key = saveMisskeyIdentity(
      {
        server: 'https://misskey.io',
        userId: 'u1',
        username: 'alice',
        name: null,
        avatarUrl: null,
      },
      { token: 'tok' },
    );
    const loader = setUp(key);
    loader.load('mk:n2');
    httpMock.expectOne('https://misskey.io/api/notes/show').flush(mkNote('n2', 'n1'));
    // Nearest parent first, as Misskey sends it.
    httpMock
      .expectOne('https://misskey.io/api/notes/conversation')
      .flush([mkNote('n1', 'n0'), mkNote('n0')]);
    httpMock.expectOne('https://misskey.io/api/notes/children').flush([mkNote('n3', 'n2')]);
    await vi.waitFor(() => expect(loader.loading()).toBe(false));
    expect(loader.status()?.id).toBe('mk:n2');
    expect(loader.ancestors().map((s) => s.id)).toEqual(['mk:n0', 'mk:n1']);
    expect(loader.descendants().map((s) => s.id)).toEqual(['mk:n3']);
    expect(loader.canRefreshReplies).toBe(true);
    httpMock.verify();
  });

  it('keeps the note readable when the parent lookup fails', async () => {
    const key = saveMisskeyIdentity(
      {
        server: 'https://misskey.io',
        userId: 'u1',
        username: 'alice',
        name: null,
        avatarUrl: null,
      },
      { token: 'tok' },
    );
    const loader = setUp(key);
    loader.load('mk:n2');
    httpMock.expectOne('https://misskey.io/api/notes/show').flush(mkNote('n2'));
    httpMock
      .expectOne('https://misskey.io/api/notes/conversation')
      .flush({ error: { code: 'X' } }, { status: 500, statusText: 'Server Error' });
    httpMock.expectOne('https://misskey.io/api/notes/children').flush([]);
    await vi.waitFor(() => expect(loader.loading()).toBe(false));
    expect(loader.status()?.id).toBe('mk:n2');
    expect(loader.loadError()).toBeNull();
  });

  it('says the note is gone when Misskey answers NO_SUCH_NOTE', async () => {
    const key = saveMisskeyIdentity(
      {
        server: 'https://misskey.io',
        userId: 'u1',
        username: 'alice',
        name: null,
        avatarUrl: null,
      },
      { token: 'tok' },
    );
    const loader = setUp(key);
    loader.load('mk:gone');
    httpMock.expectOne('https://misskey.io/api/notes/conversation').flush([]);
    httpMock.expectOne('https://misskey.io/api/notes/children').flush([]);
    httpMock
      .expectOne('https://misskey.io/api/notes/show')
      .flush({ error: { code: 'NO_SUCH_NOTE' } }, { status: 400, statusText: 'Bad Request' });
    await vi.waitFor(() => expect(loader.loading()).toBe(false));
    expect(loader.status()).toBeNull();
    expect(loader.loadError()).toBeTruthy();
  });
});

/** A shared link must end somewhere useful, never at a bare "not found". */
describe('ThreadLoader when a shared post cannot be loaded', () => {
  function setUp(providers: unknown[]): ThreadLoader {
    TestBed.configureTestingModule({
      providers: [
        ThreadLoader,
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        {
          provide: Auth,
          useValue: { identityKey: () => 'test', lacksMastodonToken: true, isAnonymous: true },
        },
        { provide: SearchServer, useValue: { active: () => false } },
        ...(providers as never[]),
      ],
    });
    return TestBed.inject(ThreadLoader);
  }

  it('drops pending paid lookups when a thread is replaced before Twitter hydration', async () => {
    let finish!: () => void;
    const hydrated = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const api = { getPost: vi.fn(), getReplies: vi.fn() };
    const feed = { hydrated, findCached: vi.fn() };
    const loader = setUp([
      { provide: TwitterApi, useValue: api },
      { provide: TwitterFeed, useValue: feed },
    ]);
    loader.load('twitter:123');
    TestBed.inject(ThreadPreload).offer('next', {
      status: localStatus('next'),
      ancestors: [],
      descendants: [],
    });
    loader.load('next');
    finish();
    await hydrated;
    expect(loader.status()?.id).toBe('next');
    expect(feed.findCached).not.toHaveBeenCalled();
    expect(api.getPost).not.toHaveBeenCalled();
    expect(api.getReplies).not.toHaveBeenCalled();
  });

  it('does not buy a tweet when the viewer changes during hydration', async () => {
    const identityKey = signal('first');
    const api = { getPost: vi.fn(), getReplies: vi.fn() };
    const feed = { hydrated: Promise.resolve(), findCached: vi.fn() };
    const loader = setUp([
      { provide: Auth, useValue: { identityKey } },
      { provide: TwitterApi, useValue: api },
      { provide: TwitterFeed, useValue: feed },
    ]);
    loader.load('twitter:123');
    TestBed.tick();
    identityKey.set('second');
    TestBed.tick();
    await feed.hydrated;
    expect(loader.loading()).toBe(false);
    expect(loader.loadError()).toBeTruthy();
    expect(feed.findCached).not.toHaveBeenCalled();
    expect(api.getPost).not.toHaveBeenCalled();
    expect(api.getReplies).not.toHaveBeenCalled();
  });

  it('cancels the old thread and reloads when a linked Bluesky DID changes', () => {
    const session = signal({ did: 'did:plc:first' });
    const old = new Subject<unknown>();
    const getPostThread = vi
      .fn()
      .mockReturnValueOnce(old)
      .mockReturnValueOnce(of({ thread: {} }));
    const loader = setUp([
      { provide: BlueskyApi, useValue: { getPostThread } },
      { provide: BlueskySession, useValue: { session } },
    ]);
    loader.load('bsky:at://did:plc:alice/app.bsky.feed.post/3k');
    TestBed.tick();
    expect(old.observed).toBe(true);
    session.set({ did: 'did:plc:second' });
    TestBed.tick();
    expect(old.observed).toBe(false);
    expect(getPostThread).toHaveBeenCalledTimes(2);
  });

  it('explains a Bluesky post it cannot load and links to it on bsky.app', () => {
    const loader = setUp([
      {
        provide: BlueskyApi,
        useValue: { getPostThread: () => throwError(() => new Error('gone')) },
      },
    ]);
    loader.load('bsky:at://did:plc:alice/app.bsky.feed.post/3k');
    expect(loader.loading()).toBe(false);
    expect(loader.loadError()).toContain('Bluesky post could not be loaded');
    expect(loader.publicOriginalUrl()).toBe('https://bsky.app/profile/did:plc:alice/post/3k');
  });

  it('treats an empty Bluesky thread as unavailable too', () => {
    const loader = setUp([
      { provide: BlueskyApi, useValue: { getPostThread: () => of({ thread: {} }) } },
    ]);
    loader.load('bsky:at://did:plc:alice/app.bsky.feed.post/3k');
    expect(loader.loadError()).toContain('Bluesky post could not be loaded');
  });

  it('names the server when a public Mastodon post does not come back', () => {
    const loader = setUp([
      {
        provide: AnonymousPublicApi,
        useValue: {
          getStatus: () => throwError(() => new Error('404')),
          getContext: () => throwError(() => new Error('404')),
        },
      },
    ]);
    loader.load(
      anonymousStatusRouteRef({
        server: 'https://far.example',
        id: '42',
        originalUrl: 'https://far.example/@alice/42',
      }),
    );
    expect(loader.loadError()).toContain('far.example did not return this post');
    expect(loader.publicOriginalUrl()).toBe('https://far.example/@alice/42');
  });
});
