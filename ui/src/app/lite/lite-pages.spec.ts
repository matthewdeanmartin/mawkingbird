import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpRequest } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { READ_CACHE_STORE, MemoryReadCacheStore, ReadCache } from '../platform/offline/read-cache';
import { accountScopeSuffix } from '../platform/session/account-scope';
import { LiteStore } from './lite-store';
import { Auth } from '../platform/session/auth';
import { LiteChatEditor } from './lite-chat-editor';
import { Compose } from '../publishing/compose/compose';
import {
  LiteHome,
  LiteConversations,
  LiteNotifications,
  LiteProfile,
  LiteSearch,
  LiteThread,
} from './lite-pages';
import { BlueskySession } from '../connections/bluesky/bluesky-session';
import { seedBskyIdentity } from '../testing/seed-storage';
import { LitePrefs } from './lite-prefs';
import { LiteSettings } from './lite-settings';
import { LiteAccounts } from './lite-accounts';
import { AccountSwitchDrafts } from '../publishing/compose/account-switch-drafts';
import { Drafts } from '../publishing/drafts';
import { ClientPrefs } from '../platform/storage/client-prefs';
import { UiLocale } from '../i18n/locale';
import { LanguageSelect } from '../language/language-select/language-select';
import { By } from '@angular/platform-browser';
import { LiteShell } from './lite-shell';
import { LITE_ROUTES } from './lite.routes';
import { WritePage } from '../publishing/write/write-page';

function status(id: string, text = `post ${id}`, accountId = 'a1') {
  return {
    id,
    created_at: '2026-11-21T10:00:00.000Z',
    content: `<p>${text}</p>`,
    visibility: 'public',
    url: `https://example.social/@a/${id}`,
    uri: `https://example.social/statuses/${id}`,
    account: {
      id: accountId,
      username: 'alice',
      acct: 'alice',
      display_name: 'Alice',
      avatar: '',
      avatar_static: '',
      header: '',
      note: '',
      bot: false,
      locked: false,
      url: 'https://example.social/@alice',
      followers_count: 1,
      following_count: 1,
      statuses_count: 1,
      emojis: [],
      fields: [],
    },
    media_attachments: [],
    mentions: [],
    tags: [],
    emojis: [],
    reblogs_count: 0,
    favourites_count: 0,
    replies_count: 0,
    spoiler_text: '',
    sensitive: false,
  };
}

describe('Lite pages', () => {
  let httpMock: HttpTestingController;
  const params = new BehaviorSubject(convertToParamMap({}));
  const query = new BehaviorSubject(convertToParamMap({}));

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: READ_CACHE_STORE, useValue: new MemoryReadCacheStore() },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: params,
            queryParamMap: query,
            snapshot: { paramMap: convertToParamMap({}), queryParamMap: convertToParamMap({}) },
          },
        },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    TestBed.inject(Auth).setToken('lite-reader');
  });

  afterEach(() => {
    httpMock.match(() => true);
    TestBed.resetTestingModule();
    localStorage.clear();
  });

  function render<T>(component: Type<T>): ComponentFixture<T> {
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    return fixture;
  }

  /** Lite starts loading a moment after a screen appears; wait for the request. */
  async function request(
    match: string | ((r: HttpRequest<unknown>) => boolean),
  ): Promise<TestRequest> {
    return vi.waitFor(() => httpMock.expectOne(match as string));
  }
  const HOME = (r: HttpRequest<unknown>) => r.url === '/api/v1/timelines/home';

  it('Home makes one request per page and loads more only when asked', async () => {
    const f = render(LiteHome);
    const first = await request(HOME);
    expect(first.request.params.get('limit')).toBe('20');
    first.flush([status('2'), status('1')]);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('app-status-card')).toHaveLength(2);
    httpMock.expectNone(HOME);

    (el.querySelector('button.more') as HTMLButtonElement).click();
    const second = httpMock.expectOne(HOME);
    expect(second.request.params.get('max_id')).toBe('1');
    second.flush([]);
    f.detectChanges();
    expect(el.textContent).toContain("That's everything");
  });

  it('Home has the quick composer; Write is the full writer', async () => {
    const f = render(LiteHome);
    expect(
      (f.nativeElement as HTMLElement).querySelector('.lite-quick-compose app-compose'),
    ).not.toBeNull();
    const write = LITE_ROUTES.find((r) => r.path === 'write')!;
    expect(await (write.loadComponent as () => Promise<unknown>)()).toBe(WritePage);
  });

  it('holds Home for the visit: coming back shows it at once with no request', async () => {
    const first = render(LiteHome);
    (await request(HOME)).flush([status('2'), status('1')]);
    first.destroy();

    const again = render(LiteHome);
    await new Promise((resolve) => setTimeout(resolve, 0));
    httpMock.expectNone(HOME);
    expect((again.nativeElement as HTMLElement).querySelectorAll('app-status-card')).toHaveLength(
      2,
    );
  });

  it('filters held Home posts by reading language and restores them locally', async () => {
    const prefs = TestBed.inject(ClientPrefs);
    prefs.setKnownLanguages(['en']);
    prefs.setHideForeignLangPosts(true);
    const f = render(LiteHome);
    (await request(HOME)).flush([{ ...status('4', 'こんにちは 世界'), language: 'ja' }]);
    f.detectChanges();
    expect(f.nativeElement.querySelector('app-feed-language-picker')).not.toBeNull();
    expect(f.nativeElement.querySelector('app-status-card')).toBeNull();
    prefs.setHideForeignLangPosts(false);
    f.detectChanges();
    expect(f.nativeElement.querySelector('app-status-card')).not.toBeNull();
    httpMock.expectNone(HOME);
  });

  it('Refresh reloads the screen on display and keeps it visible meanwhile', async () => {
    const f = render(LiteHome);
    (await request(HOME)).flush([status('1')]);
    f.detectChanges();
    TestBed.inject(LiteStore).refresh();
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('app-status-card')).toHaveLength(1);
    expect(el.textContent).toContain('Getting the newest');
    const fresh = httpMock.expectOne(HOME);
    expect(fresh.request.params.has('max_id')).toBe(false);
    fresh.flush([status('3'), status('2'), status('1')]);
    f.detectChanges();
    expect(el.querySelectorAll('app-status-card')).toHaveLength(3);
  });

  async function saveHome(items: unknown[], ageMs: number): Promise<void> {
    const scope = accountScopeSuffix();
    await TestBed.inject(ReadCache).save(scope, '/api/v1/timelines/home?limit=20', items, null);
    const memory = TestBed.inject(READ_CACHE_STORE) as MemoryReadCacheStore;
    for (const entry of memory.entries.values()) entry.savedAt = Date.now() - ageMs;
  }

  it('shows a fresh saved copy at once and makes no request for it', async () => {
    await saveHome([status('5')], 60_000);
    const f = render(LiteHome);
    await new Promise((resolve) => setTimeout(resolve, 0));
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelectorAll('app-status-card')).toHaveLength(1);
    httpMock.expectNone(HOME);
  });

  it('checks a stale saved copy once in the background, then merges the newest', async () => {
    await saveHome([status('5')], 10 * 60_000);
    const f = render(LiteHome);
    const live = await request(HOME);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('app-status-card')).toHaveLength(1);
    expect(el.textContent).toContain('Showing a copy saved');
    live.flush([status('6'), status('5')]);
    f.detectChanges();
    expect(el.querySelectorAll('app-status-card')).toHaveLength(2);
  });

  it('does not check a stale saved copy when updates are set to Refresh only', async () => {
    TestBed.inject(LitePrefs).set('refresh', 'manual');
    await saveHome([status('5')], 10 * 60_000);
    render(LiteHome);
    await new Promise((resolve) => setTimeout(resolve, 0));
    httpMock.expectNone(HOME);
  });

  it('keeps the reader in place: newer posts wait behind the pill when scrolled down', async () => {
    const f = render(LiteHome);
    (await request(HOME)).flush([status('2'), status('1')]);
    f.detectChanges();
    const scroll = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(800);
    TestBed.inject(LiteStore).refresh();
    f.detectChanges();
    httpMock.expectOne(HOME).flush([status('4'), status('3'), status('2'), status('1')]);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('app-status-card')).toHaveLength(2);
    const pill = [...el.querySelectorAll('button')].find((b) =>
      b.textContent!.includes('New posts'),
    );
    expect(pill?.textContent).toContain('2');
    scroll.mockReturnValue(0);
    pill!.click();
    f.detectChanges();
    expect(el.querySelectorAll('app-status-card')).toHaveLength(4);
  });

  it('marks a gap when the newest page does not reach the posts already held', async () => {
    const f = render(LiteHome);
    (await request(HOME)).flush([status('2'), status('1')]);
    TestBed.inject(LiteStore).refresh();
    f.detectChanges();
    httpMock.expectOne(HOME).flush([status('40'), status('39')]);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('app-status-card')).toHaveLength(4);
    expect(el.textContent).toContain("weren't loaded");
  });

  it('opens a thread from the feed with the post already on screen and fetches only replies', async () => {
    const home = render(LiteHome);
    (await request(HOME)).flush([status('9')]);
    home.destroy();
    params.next(convertToParamMap({ id: '9' }));
    const f = render(LiteThread);
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('app-status-card')).toHaveLength(1);
    (await request('/api/v1/statuses/9/context')).flush({
      ancestors: [status('8')],
      descendants: [],
    });
    httpMock.expectNone('/api/v1/statuses/9');
    f.detectChanges();
    expect(el.querySelectorAll('app-status-card')).toHaveLength(2);
  });

  it('keeps saved replies when refreshing a thread loses its connection', async () => {
    params.next(convertToParamMap({ id: '9' }));
    const f = render(LiteThread);
    (await request('/api/v1/statuses/9')).flush(status('9'));
    (await request('/api/v1/statuses/9/context')).flush({
      ancestors: [status('8')],
      descendants: [status('10')],
    });
    f.detectChanges();
    TestBed.inject(LiteStore).refresh();
    f.detectChanges();
    httpMock.expectOne('/api/v1/statuses/9').flush(status('9'));
    httpMock
      .expectOne('/api/v1/statuses/9/context')
      .error(new ProgressEvent('error'), { status: 0 });
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('app-status-card')).toHaveLength(3);
    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      "Couldn't get anything newer",
    );
  });

  it('sends the original-language search to Bluesky and leaves facet changes local', async () => {
    const auth = TestBed.inject(Auth);
    auth.token.set(null);
    seedBskyIdentity({ did: 'did:plc:reader', handle: 'reader.test' });
    TestBed.inject(BlueskySession).session.set({
      did: 'did:plc:reader',
      handle: 'reader.test',
      service: 'https://bsky.social',
      accessJwt: 'fixture',
      refreshJwt: 'refresh',
      connectedAt: Date.now(),
    });
    auth.kind.set('bluesky');
    query.next(convertToParamMap({ q: 'aves', lang: 'es' }));
    const f = render(LiteSearch);
    const actors = await request((r) => r.url.endsWith('app.bsky.actor.searchActors'));
    const posts = await request((r) => r.url.endsWith('app.bsky.feed.searchPosts'));
    expect(actors.request.params.get('q')).toBe('aves');
    expect(posts.request.params.get('q')).toBe('aves');
    expect(posts.request.params.get('lang')).toBe('es');
    actors.flush({ actors: [] });
    posts.flush({ posts: [] });
    query.next(convertToParamMap({ q: 'aves', lang: 'es', facet: 'es' }));
    f.detectChanges();
    httpMock.expectNone(
      (r) => r.url.includes('/api/v') || r.url.endsWith('app.bsky.feed.searchPosts'),
    );
  });

  it('opens a profile from a tapped author without asking for the account again', async () => {
    const home = render(LiteHome);
    (await request(HOME)).flush([status('9', 'hello', '42')]);
    home.destroy();
    params.next(convertToParamMap({ id: '42' }));
    const f = render(LiteProfile);
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('h1')?.textContent).toContain('Alice');
    httpMock.expectNone('/api/v1/accounts/42');
    await request((r) => r.url === '/api/v1/accounts/42/statuses');
  });

  it('reads a bio, requests a locked account and keeps failed blocks recoverable', async () => {
    TestBed.inject(Auth).setAccount(status('me', '', '1').account);
    params.next(convertToParamMap({ id: '42' }));
    const f = render(LiteProfile);
    (await request('/api/v1/accounts/42')).flush({
      ...status('9', '', '42').account,
      locked: true,
      note: '<p>Community librarian</p>',
    });
    f.detectChanges();
    const r = {
      id: '42',
      following: false,
      followed_by: false,
      requested: false,
      blocking: false,
      muting: false,
    };
    (await request((req) => req.url.endsWith('/relationships'))).flush([r]);
    const button = (pattern: RegExp) => {
      f.detectChanges();
      const found = [
        ...(f.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
          'app-lite-profile-actions button',
        ),
      ].find((b) => pattern.test(b.textContent.trim()));
      expect(found).toBeDefined();
      return found!;
    };
    expect(f.nativeElement.textContent).toContain('Community librarian');
    button(/^(Follow|pages.profile.relationship.follow)$/i).click();
    (await request('/api/v1/accounts/42/follow')).flush({ ...r, requested: true });
    await vi.waitFor(() => expect(button(/requested/i)).toBeDefined());
    button(/(moderation\.block|Block account)$/i).click();
    httpMock.expectNone('/api/v1/accounts/42/block');
    button(/(confirm\.block|Confirm block)$/i).click();
    (await request('/api/v1/accounts/42/block')).flush(
      {},
      { status: 503, statusText: 'Unavailable' },
    );
    await vi.waitFor(() => {
      f.detectChanges();
      expect(f.nativeElement.querySelector('app-lite-profile-actions [role=alert]')).toBeTruthy();
    });
    button(/(moderation\.block|Block account)$/i).click();
    button(/(confirm\.block|Confirm block)$/i).click();
    (await request('/api/v1/accounts/42/block')).flush({ ...r, blocking: true });
    await vi.waitFor(() => expect(button(/unblock/i)).toBeDefined());
  });

  it('keeps a private follow on this device even when the public relationship is unavailable', async () => {
    TestBed.inject(Auth).setAccount(status('me', '', '1').account);
    params.next(convertToParamMap({ id: '42' }));
    const f = render(LiteProfile);
    (await request('/api/v1/accounts/42')).flush(status('post', '', '42').account);
    f.detectChanges();
    (await request((req) => req.url.endsWith('/relationships'))).flush(
      {},
      { status: 503, statusText: 'Unavailable' },
    );
    f.detectChanges();
    const local = f.nativeElement.querySelector(
      'app-lite-profile-actions button[aria-pressed]',
    ) as HTMLButtonElement;
    expect(local.getAttribute('aria-pressed')).toBe('false');
    local.click();
    f.detectChanges();
    expect(local.getAttribute('aria-pressed')).toBe('true');
    httpMock.expectNone('/api/v1/accounts/42/follow');
    local.click();
    f.detectChanges();
    expect(local.getAttribute('aria-pressed')).toBe('false');
    httpMock.expectNone('/api/v1/accounts/42/unfollow');
  });

  it('trusts the handle over an id from another server', async () => {
    params.next(convertToParamMap({ id: '42', handle: '@bob@far.example' }));
    const f = render(LiteProfile);
    const person = (id: string, acct: string) => ({ ...status('x', '', id).account, id, acct });
    (await request('/api/v1/accounts/42')).flush(person('42', 'someone@else.example'));
    (await request((r) => r.url === '/api/v1/accounts/lookup')).flush(
      { error: 'unknown' },
      { status: 404, statusText: 'Not Found' },
    );
    (await request((r) => r.url === '/api/v2/search')).flush({
      accounts: [person('77', 'bob@far.example')],
      hashtags: [],
      statuses: [],
    });
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).textContent).toContain('bob@far.example');
    await request((r) => r.url === '/api/v1/accounts/77/statuses');
  });

  it('keeps what it has when a refresh fails, and says so', async () => {
    const f = render(LiteHome);
    (await request(HOME)).flush([status('1')]);
    TestBed.inject(LiteStore).refresh();
    f.detectChanges();
    httpMock.expectOne(HOME).flush('', { status: 503, statusText: 'Unavailable' });
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('app-status-card')).toHaveLength(1);
    expect(el.textContent).toContain("Couldn't get anything newer");
  });

  it('retries a follow request on its own row and remembers the result on Back', async () => {
    const f = render(LiteNotifications);
    const n = { id: '100', type: 'follow_request', account: status('1', '', '42').account };
    (await request((req) => req.url === '/api/v1/notifications')).flush([n]);
    f.detectChanges();
    const button = (name: string) =>
      [
        ...(f.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('section button'),
      ].find((b) => b.textContent.trim() === name)!;
    button('Approve').click();
    f.detectChanges();
    expect(button('Deny').disabled).toBe(true);
    (await request('/api/v1/follow_requests/42/authorize')).flush(
      {},
      { status: 503, statusText: 'Unavailable' },
    );
    f.detectChanges();
    expect(f.nativeElement.querySelector('section [role=alert]')).toBeTruthy();
    button('Deny').click();
    (await request('/api/v1/follow_requests/42/reject')).flush({});
    f.destroy();
    const back = render(LiteNotifications);
    expect(back.nativeElement.textContent).toContain('Follow request declined.');
    expect(back.nativeElement.querySelector('section button')).toBeNull();
  });

  it('opens a new DM from an empty Chat and pins its verified recipient and visibility', async () => {
    const auth = TestBed.inject(Auth);
    auth.setAccount({ ...status('1', '', '1').account, acct: 'me' });
    query.next(convertToParamMap({}));
    const f = render(LiteConversations);
    (await request((req) => req.url === '/api/v1/conversations')).flush([]);
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('No conversations yet.');
    expect(f.nativeElement.querySelector('a[href*="new=1"]')).toBeTruthy();
    query.next(convertToParamMap({ new: '1' }));
    f.detectChanges();
    const input = f.nativeElement.querySelector('app-lite-chat-editor input') as HTMLInputElement;
    input.value = '@alice';
    input.form!.dispatchEvent(new Event('submit', { cancelable: true }));
    (await request((req) => req.url === '/api/v2/search' && req.params.get('q') === 'alice')).flush(
      { accounts: [status('1', '', '42').account] },
    );
    await vi.waitFor(() => {
      f.detectChanges();
      expect(f.debugElement.query(By.directive(Compose))).toBeTruthy();
    });
    const box = f.debugElement.query(By.directive(Compose)).componentInstance as Compose;
    expect(box.initialText()).toBe('@alice ');
    expect(box.lockVisibility()).toBe(true);
    expect(box.initialVisibility()).toBe('direct');
    expect(box.chatPartner()).toEqual({ kind: 'private', handle: 'alice' });
    expect(f.nativeElement.textContent).toContain('Sending as @me');
    expect(f.nativeElement.textContent).toContain('To @alice');
    const textarea = f.nativeElement.querySelector('app-compose textarea') as HTMLTextAreaElement;
    textarea.value = '@alice meet at the library';
    textarea.dispatchEvent(new Event('input'));
    f.detectChanges();
    (
      f.nativeElement.querySelector('app-compose button.compose-submit') as HTMLButtonElement
    ).click();
    (await request('/api/v2/instance')).flush({
      configuration: { statuses: { max_characters: 500 } },
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const sent = await request((req) => req.method === 'POST' && req.url === '/api/v1/statuses');
    expect(sent.request.body).toMatchObject({
      visibility: 'direct',
      status: '@alice meet at the library',
    });
    sent.flush({ ...status('42', textarea.value, '1'), visibility: 'direct' });
    await vi.waitFor(() =>
      expect(navigate).toHaveBeenCalledWith(['/m/conversations'], {
        queryParams: { message: '42' },
        replaceUrl: true,
      }),
    );
  });

  it('shows only private messages with the selected audience when opening a chat link', async () => {
    TestBed.inject(Auth).setAccount(status('1', '', '1').account);
    query.next(convertToParamMap({ message: '40' }));
    const f = render(LiteConversations);
    const dm = {
      ...status('40', 'Our private message', '42'),
      visibility: 'direct',
      mentions: [{ id: '1', acct: 'me', username: 'me', url: '' }],
    };
    (await request('/api/v1/statuses/40')).flush(dm);
    (await request('/api/v1/statuses/40/context')).flush({
      ancestors: [{ ...dm, id: '38', content: 'Earlier private message' }],
      descendants: [
        { ...dm, id: '41', visibility: 'public', content: 'Public branch' },
        {
          ...dm,
          id: '42',
          content: 'Different audience',
          mentions: [...dm.mentions, { id: '100', acct: 'outsider' }],
        },
      ],
    });
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Earlier private message');
    expect(f.nativeElement.textContent).not.toContain('Public branch');
    expect(f.nativeElement.textContent).not.toContain('Different audience');
    const editor = f.debugElement.query(By.directive(LiteChatEditor))
      .componentInstance as LiteChatEditor;
    expect(editor.replyId()).toBe('40');
    expect(editor.recipients()).toEqual(['alice']);
  });

  it('Notifications show one line per event and the post underneath, with padding while loading', async () => {
    const f = render(LiteNotifications);
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('app-lite-status .lite-status')?.textContent).toContain('Loading');
    (await request((r) => r.url === '/api/v1/notifications')).flush([
      {
        id: 'n1',
        type: 'favourite',
        created_at: '2026-11-21T10:00:00.000Z',
        account: status('x').account,
        status: status('9'),
      },
    ]);
    f.detectChanges();
    expect(el.textContent).toContain('Alice favourited your post');
    expect(el.querySelectorAll('app-status-card')).toHaveLength(1);
  });

  it('A thread it has never seen loads the post and its replies separately', async () => {
    params.next(convertToParamMap({ id: '9' }));
    const f = render(LiteThread);
    (await request('/api/v1/statuses/9')).flush(status('9'));
    (await request('/api/v1/statuses/9/context')).flush({
      ancestors: [status('8')],
      descendants: [status('10')],
    });
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelectorAll('app-status-card')).toHaveLength(3);
  });

  it('Search runs the query in the address and links people into Lite', async () => {
    query.next(convertToParamMap({ q: 'birds' }));
    const f = render(LiteSearch);
    const req = await request((r) => r.url === '/api/v2/search');
    expect(req.request.params.get('q')).toBe('birds');
    req.flush({ accounts: [status('x').account], hashtags: [{ name: 'birds' }], statuses: [] });
    f.detectChanges();
    const links = [...(f.nativeElement as HTMLElement).querySelectorAll('a')].map((a) =>
      a.getAttribute('href'),
    );
    expect(links).toContain('/m/accounts/a1');
    expect(links).toContain('/m/tags/birds');
  });

  it('restores the search fields and facets without querying again on Back', async () => {
    const search = (r: HttpRequest<unknown>) => r.url === '/api/v2/search';
    query.next(convertToParamMap({ q: 'aves', lang: 'es' }));
    const f = render(LiteSearch);
    const el = f.nativeElement as HTMLElement;
    const posts = [{ ...status('4', '#aves'), language: 'es' }, status('5', '🐦')];
    (await request((r) => search(r) && !r.params.has('type'))).flush({
      accounts: [status('x').account],
      hashtags: [],
      statuses: [],
    });
    const restricted = await request((r) => search(r) && r.params.get('type') === 'statuses');
    expect(restricted.request.params.get('q')).toBe('aves language:es');
    restricted.flush({ accounts: [], hashtags: [], statuses: posts });
    f.detectChanges();
    expect(el.querySelectorAll('app-status-card')).toHaveLength(2);
    query.next(convertToParamMap({ q: 'aves', lang: 'es', facet: 'und' }));
    f.detectChanges();
    expect(el.querySelectorAll('app-status-card')).toHaveLength(1);
    httpMock.expectNone(search);
    query.next(convertToParamMap({ q: 'trenes' }));
    f.detectChanges();
    (await request(search)).flush({ accounts: [], hashtags: [], statuses: [] });
    query.next(convertToParamMap({ q: 'aves', lang: 'es', facet: 'und' }));
    f.detectChanges();
    await f.whenStable();
    expect(el.querySelector('input')?.value).toBe('aves');
    expect(el.querySelector<HTMLSelectElement>('[name="written"]')?.value).toBe('es');
    expect(el.querySelector<HTMLSelectElement>('.lite-facet select')?.value).toBe('und');
    expect(el.querySelector('a[href="/m/accounts/a1"]')).not.toBeNull();
    httpMock.expectNone(search);
  });

  it('The shell names every destination with the full app’s short names, no More menu', () => {
    const f = render(LiteShell);
    const el = f.nativeElement as HTMLElement;
    const labels = [...el.querySelectorAll('nav.lite-nav a')].map((a) => a.textContent!.trim());
    expect(labels).toEqual([
      'Home',
      'Inbox',
      'Chat',
      'Search',
      'Write',
      'Lists',
      'Bookmarks',
      'Radio',
      'Videos',
    ]);
    expect(el.querySelector('nav details')).toBeNull();
  });

  it('checkpoints the current draft before switching to another saved Lite account', async () => {
    const auth = TestBed.inject(Auth);
    auth.setAccount(status('a', '', '1').account);
    auth.setToken('other-reader');
    auth.setAccount({ ...status('b', '', '2').account, acct: 'bob@other.social' });
    auth.switchTo('lite-reader');
    const home = render(LiteHome);
    const field = home.nativeElement.querySelector('app-compose textarea') as HTMLTextAreaElement;
    field.value = 'For Alice only';
    field.dispatchEvent(new Event('input'));
    home.detectChanges();
    const checkpoint = TestBed.inject(AccountSwitchDrafts);
    expect(checkpoint.prepare()).toBe(true);
    const drafts = TestBed.inject(Drafts);
    expect(drafts.loadAutosave('lite-home')?.segments).toContain('For Alice only');
    const write = vi
      .spyOn(drafts.forCurrentAccount(), 'autosave')
      .mockReturnValueOnce({ durable: false, error: new Error('quota') });
    expect(checkpoint.prepare()).toBe(false);
    expect(checkpoint.blocked()).toBe('drafts.saveFailed');
    write.mockRestore();
    home.destroy();
    const picker = render(LiteAccounts);
    const go = vi
      .spyOn(picker.componentInstance as unknown as { openHome(path: string): void }, 'openHome')
      .mockImplementation(() => undefined);
    const row = picker.nativeElement.querySelector('li button') as HTMLButtonElement;
    expect(row.textContent).toContain('bob@other.social');
    row.click();
    expect(go).toHaveBeenCalledWith('/m/home');
    expect(auth.token()).toBe('other-reader');
    expect(drafts.loadAutosave('lite-home')).toBeNull();
    auth.switchTo('lite-reader');
    expect(drafts.loadAutosave('lite-home')?.segments).toContain('For Alice only');
  });

  it('offers the account chooser for an unsupported identity', () => {
    TestBed.inject(Auth).kind.set(null);
    const f = render(LiteShell);
    expect(f.nativeElement.querySelector('main a[href="/m/switch-account"]')).toBeTruthy();
  });

  it('opens Lite Settings from the gear and shares reading and media choices', async () => {
    const shell = render(LiteShell);
    expect(
      shell.nativeElement.querySelector('header a[href="/m/settings"]')?.getAttribute('aria-label'),
    ).toBe('Settings');
    const route = LITE_ROUTES.find((r) => r.path === 'settings')!;
    expect(await (route.loadComponent as () => Promise<unknown>)()).toBe(LiteSettings);
    const f = render(LiteSettings);
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('app-locale-picker')).not.toBeNull();
    const picker = f.debugElement.query(By.directive(LanguageSelect))
      .componentInstance as LanguageSelect;
    picker.valueChange.emit('ja');
    f.detectChanges();
    expect(TestBed.inject(ClientPrefs).knownLanguages()).toContain('ja');
    const remove = el.querySelector('li button') as HTMLButtonElement;
    remove.click();
    expect(TestBed.inject(ClientPrefs).knownLanguages()).not.toContain('ja');
    const avatars = el.querySelector('app-lite-bar input') as HTMLInputElement;
    avatars.click();
    expect(TestBed.inject(LitePrefs).value().avatars).toBe(avatars.checked);
    expect(el.querySelector('input[name="pseudonymity"]')).not.toBeNull();
    TestBed.inject(UiLocale).choose('ar');
    expect(TestBed.inject(UiLocale).active()).toBe('ar');
  });
});
