import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal, Signal, WritableSignal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, MockInstance, vi } from 'vitest';
import { of, Subject, throwError } from 'rxjs';
import { BlueskySession } from '../../connections/bluesky/bluesky-session';
import { BlueskyApi } from '../../connections/bluesky/bluesky-api';
import { BlueskyNotifications } from '../../connections/bluesky/bluesky-notifications';
import { Account, MastodonNotification, Relationship, Status } from '../../platform/api/models';
import { Auth } from '../../platform/session/auth';
import { ClientPrefs } from '../../platform/storage/client-prefs';
import { Streaming } from '../../platform/api/streaming';
import { FakeStreaming } from '../../testing/fake-streaming';
import { accountsNewToMe, groupNotifications, isSameAccount, Notifications } from './notifications';
import { ReplyGuys } from '../../accounts/reply-guys';
import { Wellness } from '../../wellness/wellness';

/**
 * Reply-guy controls look up who the reader follows for every mention. This
 * suite's readers have no arranged relationships, so the lookup answers "no
 * answer" here; the reply-guy tests below say who is a stranger.
 */
let notFollowed: MockInstance<ReplyGuys['notFollowed']>;
beforeEach(() => {
  notFollowed = vi.spyOn(ReplyGuys.prototype, 'notFollowed').mockReturnValue(false);
});
afterEach(() => notFollowed.mockRestore());

interface NotificationsInternals {
  tab: WritableSignal<'conversations' | 'stats' | 'who' | 'stream'>;
  audience: WritableSignal<'all' | 'friends' | 'followers' | 'mutuals' | 'not-following'>;
  visible: Signal<MastodonNotification[]>;
  items: Signal<MastodonNotification[]>;
  live: WritableSignal<boolean>;
  source: Signal<'all' | 'mastodon' | 'bluesky'>;
  exhausted: Signal<boolean>;
  setSource(source: 'all' | 'mastodon' | 'bluesky'): void;
  chatKey(n: MastodonNotification): string;
}

function internals(fixture: ComponentFixture<Notifications>): NotificationsInternals {
  return fixture.componentInstance as unknown as NotificationsInternals;
}

function makeNotification(id: string, type: string): MastodonNotification {
  return {
    id,
    type,
    created_at: '2026-01-01T00:00:00Z',
    account: {
      id: '1',
      username: 'alan',
      acct: 'alan',
      display_name: 'Alan',
    } as MastodonNotification['account'],
  };
}

function makeAccount(id: string, name = `Person ${id}`): Account {
  return {
    id,
    username: `person${id}`,
    acct: `person${id}@example.social`,
    display_name: name,
    note: `<p>Bio for ${name}</p>`,
    url: `https://example.social/@person${id}`,
    avatar: '',
    avatar_static: '',
    header: '',
    followers_count: 12,
    following_count: 3,
    statuses_count: 45,
    bot: false,
    locked: false,
    fields: [],
  };
}

function relationship(id: string, over: Partial<Relationship> = {}): Relationship {
  return {
    id,
    following: false,
    followed_by: false,
    requested: false,
    blocking: false,
    muting: false,
    ...over,
  };
}

describe('Notifications across primary networks', () => {
  let http: HttpTestingController;
  let linked: WritableSignal<boolean>;
  let page: ReturnType<typeof vi.fn>;
  let stream: FakeStreaming;

  beforeEach(() => {
    localStorage.clear();
    linked = signal(true);
    page = vi.fn().mockReturnValue(of({ notifications: [], cursor: null }));
    stream = new FakeStreaming();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: BlueskySession, useValue: { linked } },
        { provide: BlueskyNotifications, useValue: { page, markSeen: () => of(undefined) } },
        { provide: Streaming, useValue: stream },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    // Opening the inbox reads the notifications marker for "+N since you last looked".
    http.match((r) => r.url === '/api/v1/markers').forEach((r) => r.flush({}));
    http.verify();
  });

  function notification(id: string, date: string): MastodonNotification {
    const n = makeNotification(id, 'follow');
    return { ...n, created_at: date, account: { ...makeAccount(id), id } };
  }

  it('keeps mutuals, following and not-following filters across both networks', () => {
    TestBed.inject(Auth).setToken('m-token');
    const bsky = ['mutual', 'following', 'stranger'].map((name) => ({
      ...notification(`bsky:${name}`, '2026-09-10T10:00:00Z'),
      relationship: relationship(`bsky:${name}`, {
        following: name !== 'stranger',
        followed_by: name === 'mutual',
      }),
    }));
    page.mockReturnValue(of({ notifications: bsky, cursor: null }));
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    // Mixed kinds on one list: the Stream view (spec/sprint/inbox-views-2026-11.md).
    internals(fixture).tab.set('stream');
    http
      .expectOne('/api/v1/notifications')
      .flush(
        ['mutual', 'following', 'stranger'].map((name) =>
          notification(name, '2026-09-09T10:00:00Z'),
        ),
      );
    const c = internals(fixture);
    c.audience.set('mutuals');
    fixture.detectChanges();
    const request = http.expectOne((r) => r.url === '/api/v1/accounts/relationships');
    expect(request.request.params.getAll('id[]')).toEqual(['mutual', 'following', 'stranger']);
    request.flush(
      ['mutual', 'following', 'stranger'].map((name) =>
        relationship(name, { following: name !== 'stranger', followed_by: name === 'mutual' }),
      ),
    );
    fixture.detectChanges();
    expect(c.visible().map((n) => n.id)).toEqual(['bsky:mutual', 'mutual']);
    expect(fixture.nativeElement.textContent).toContain('Not following');
    c.audience.set('friends');
    expect(c.visible().map((n) => n.id)).toEqual([
      'bsky:mutual',
      'bsky:following',
      'mutual',
      'following',
    ]);
    c.audience.set('not-following');
    expect(c.visible().map((n) => n.id)).toEqual(['bsky:stranger', 'stranger']);
    fixture.componentInstance.setSource('bluesky');
    fixture.detectChanges();
    expect(c.audience()).toBe('not-following');
    expect(c.visible().map((n) => n.id)).toEqual(['bsky:stranger']);
    fixture.destroy();
  });

  it('looks up missing Bluesky viewer relationships without sending their ids to Mastodon', () => {
    TestBed.inject(Auth).kind.set('bluesky');
    const profiles = new Subject<{
      profiles: {
        did: string;
        handle: string;
        viewer: { following?: string; followedBy?: string };
      }[];
    }>();
    const lookup = vi.spyOn(TestBed.inject(BlueskyApi), 'getProfiles').mockReturnValue(profiles);
    page.mockReturnValue(
      of({
        notifications: [notification('bsky:did:plc:friend', '2026-09-10T10:00:00Z')],
        cursor: null,
      }),
    );
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    // Mixed kinds on one list: the Stream view (spec/sprint/inbox-views-2026-11.md).
    internals(fixture).tab.set('stream');
    const c = internals(fixture);
    c.audience.set('not-following');
    fixture.detectChanges();
    expect(c.visible()).toEqual([]);
    expect(lookup).toHaveBeenCalledWith(['did:plc:friend']);
    profiles.next({
      profiles: [{ did: 'did:plc:friend', handle: 'friend.bsky.social', viewer: {} }],
    });
    profiles.complete();
    expect(c.visible()).toHaveLength(1);
    http.expectNone((r) => r.url.includes('/relationships'));
    fixture.destroy();
  });

  it('defaults to Bluesky alone without a Mastodon token or stream', () => {
    TestBed.inject(Auth).kind.set('bluesky');
    TestBed.inject(ClientPrefs).setAutoRefreshTimeline(true);
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    expect(internals(fixture).source()).toBe('bluesky');
    expect(page).toHaveBeenCalledWith(null);
    http.expectNone('/api/v1/notifications');
    expect(stream.lastKind).toBeNull();
    const buttons = fixture.nativeElement.querySelectorAll('.source-seg button');
    expect(buttons.length).toBe(1);
    expect(buttons[0].textContent).toContain('Bluesky');
    fixture.destroy();
  });

  it('keeps Mastodon audience results when the Bluesky relationship lookup fails', () => {
    TestBed.inject(Auth).setToken('m-token');
    vi.spyOn(TestBed.inject(BlueskyApi), 'getProfiles').mockReturnValue(
      throwError(() => new Error('offline')),
    );
    page.mockReturnValue(
      of({
        notifications: [notification('bsky:did:plc:friend', '2026-09-10T10:00:00Z')],
        cursor: null,
      }),
    );
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    // Mixed kinds on one list: the Stream view (spec/sprint/inbox-views-2026-11.md).
    internals(fixture).tab.set('stream');
    http.expectOne('/api/v1/notifications').flush([notification('mutual', '2026-09-09T10:00:00Z')]);
    const c = internals(fixture);
    c.audience.set('mutuals');
    fixture.detectChanges();
    http
      .expectOne((r) => r.url === '/api/v1/accounts/relationships')
      .flush([relationship('mutual', { following: true, followed_by: true })]);
    fixture.detectChanges();
    expect(c.visible().map((n) => n.id)).toEqual(['mutual']);
    fixture.destroy();
  });

  it('offers only Mastodon when no Bluesky session is configured', () => {
    TestBed.inject(Auth).setToken('m-token');
    linked.set(false);
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    http.expectOne('/api/v1/notifications').flush([]);
    expect(internals(fixture).source()).toBe('mastodon');
    expect(page).not.toHaveBeenCalled();
    const buttons = fixture.nativeElement.querySelectorAll('.source-seg button');
    expect(buttons.length).toBe(1);
    expect(buttons[0].textContent).toContain('Mastodon');
    fixture.destroy();
  });

  it('defaults both primary kinds to a merged list and pages each network independently', () => {
    TestBed.inject(Auth).kind.set('bluesky');
    TestBed.inject(Auth).connectMastodon('connector-token');
    page
      .mockReturnValueOnce(
        of({
          notifications: [notification('bsky:n1', '2026-09-10T10:00:00Z')],
          cursor: 'b-cursor',
        }),
      )
      .mockReturnValueOnce(
        of({ notifications: [notification('bsky:n2', '2026-09-08T10:00:00Z')], cursor: null }),
      );
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    http.expectOne('/api/v1/notifications').flush([notification('20', '2026-09-09T10:00:00Z')]);
    fixture.detectChanges();
    expect(internals(fixture).source()).toBe('all');
    expect(fixture.nativeElement.querySelectorAll('.source-seg button').length).toBe(3);
    expect(
      internals(fixture)
        .items()
        .map((n) => n.id),
    ).toEqual(['bsky:n1', '20']);
    fixture.componentInstance.loadMore();
    http.expectOne('/api/v1/notifications?max_id=20').flush([]);
    expect(page).toHaveBeenLastCalledWith('b-cursor');
    expect(
      internals(fixture)
        .items()
        .map((n) => n.id),
    ).toEqual(['bsky:n1', '20', 'bsky:n2']);
    expect(internals(fixture).exhausted()).toBe(true);
    fixture.destroy();
  });

  it('shows Mastodon results and a recoverable error when Bluesky fails', () => {
    TestBed.inject(Auth).setToken('m-token');
    page.mockReturnValue(throwError(() => new Error('expired session')));
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    // Mixed kinds on one list: the Stream view (spec/sprint/inbox-views-2026-11.md).
    internals(fixture).tab.set('stream');
    http.expectOne('/api/v1/notifications').flush([notification('20', '2026-09-09T10:00:00Z')]);
    fixture.detectChanges();
    expect(internals(fixture).source()).toBe('all');
    expect(
      internals(fixture)
        .items()
        .map((n) => n.id),
    ).toEqual(['20']);
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Bluesky');
    expect(fixture.nativeElement.querySelectorAll('.notif').length).toBe(1);
    fixture.destroy();
  });

  it('keeps Bluesky results when Mastodon fails', () => {
    TestBed.inject(Auth).setToken('m-token');
    page.mockReturnValue(
      of({ notifications: [notification('bsky:n1', '2026-09-10T10:00:00Z')], cursor: null }),
    );
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    http.expectOne('/api/v1/notifications').flush({}, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    expect(
      internals(fixture)
        .items()
        .map((n) => n.id),
    ).toEqual(['bsky:n1']);
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Mastodon');
    expect(fixture.nativeElement.querySelector('.load-more-row .muted')).toBeNull();
    fixture.destroy();
  });

  it('discards an old in-flight page when switching networks', () => {
    TestBed.inject(Auth).setToken('m-token');
    const pending = new Subject<{ notifications: MastodonNotification[]; cursor: null }>();
    page.mockReturnValue(pending);
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    const old = http.expectOne('/api/v1/notifications');
    fixture.componentInstance.setSource('mastodon');
    expect(old.cancelled).toBe(true);
    http.expectOne('/api/v1/notifications').flush([notification('20', '2026-09-09T10:00:00Z')]);
    pending.next({
      notifications: [notification('bsky:stale', '2026-09-10T10:00:00Z')],
      cursor: null,
    });
    pending.complete();
    expect(
      internals(fixture)
        .items()
        .map((n) => n.id),
    ).toEqual(['20']);
    fixture.destroy();
  });

  it('keeps Bluesky mentions and grouped likes out of Mastodon-only actions in Both', () => {
    TestBed.inject(Auth).setToken('m-token');
    const status = {
      id: 'bsky:post',
      provider: 'bluesky',
      content: '<p>Bluesky reply</p>',
      media_attachments: [],
    } as unknown as Status;
    const mention = {
      ...notification('bsky:mention', '2026-09-10T10:00:00Z'),
      type: 'mention',
      status,
    };
    const likes = Array.from({ length: 4 }, (_, i) => ({
      ...notification(`bsky:like${i}`, '2026-09-09T10:00:00Z'),
      type: 'favourite',
      status,
    }));
    page.mockReturnValue(of({ notifications: [mention, ...likes], cursor: null }));
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    // Mixed kinds on one list: the Stream view (spec/sprint/inbox-views-2026-11.md).
    internals(fixture).tab.set('stream');
    http.expectOne('/api/v1/notifications').flush([]);
    fixture.detectChanges();
    // In Stream the likes are one row for their post.
    expect(fixture.nativeElement.querySelector('.notif-group')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.others-link')).toBeNull();
    const toolbar = fixture.nativeElement.querySelector('.mention-actions') as HTMLElement;
    expect(toolbar.querySelectorAll('a')).toHaveLength(0);
    expect(fixture.nativeElement.querySelector('a[href^="/conversations"]')).toBeNull();
    expect(toolbar.querySelector('.notif-like')?.textContent).toContain('Star');
    expect(fixture.nativeElement.querySelector('.view-seg')).toBeNull();
    expect(fixture.nativeElement.querySelector('a.excerpt').getAttribute('href')).toContain(
      '/statuses/',
    );
    http.expectNone((r) => r.url.includes('/relationships'));
    fixture.destroy();
  });

  it('merges live Mastodon notifications into Both without duplicates', () => {
    TestBed.inject(Auth).setToken('m-token');
    TestBed.inject(ClientPrefs).setAutoRefreshTimeline(true);
    page.mockReturnValue(
      of({ notifications: [notification('bsky:n1', '2026-09-10T10:00:00Z')], cursor: null }),
    );
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    http.expectOne('/api/v1/notifications').flush([]);
    fixture.detectChanges();
    const incoming = notification('30', '2026-09-11T10:00:00Z');
    stream.emit({ event: 'notification', payload: incoming });
    stream.emit({ event: 'notification', payload: incoming });
    expect(
      internals(fixture)
        .items()
        .map((n) => n.id),
    ).toEqual(['30', 'bsky:n1']);
    expect(internals(fixture).live()).toBe(true);
    fixture.destroy();
  });
});

describe('Notifications', () => {
  let httpMock: HttpTestingController;
  let fakeStreaming: FakeStreaming;

  beforeEach(() => {
    fakeStreaming = new FakeStreaming();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: Streaming, useValue: fakeStreaming },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    // Notifications requires a configured network; model a signed-in Mastodon reader.
    TestBed.inject(Auth).setToken('notifications-test-token');
  });

  afterEach(() => {
    httpMock.match((r) => r.url === '/api/v1/markers').forEach((r) => r.flush({}));
    httpMock.verify();
  });

  function setUp(): ComponentFixture<Notifications> {
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    httpMock.expectOne('/api/v1/notifications').flush([]);
    return fixture;
  }

  it('removes a notification only after dismissal succeeds and retains failed dismissals', async () => {
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    const notification = makeNotification('42', 'follow');
    httpMock.expectOne('/api/v1/notifications').flush([notification]);
    const row = { kind: 'single' as const, key: '42', notif: notification };
    const failed = fixture.componentInstance.dismiss(row);
    httpMock
      .expectOne('/api/v1/notifications/42/dismiss')
      .flush({}, { status: 503, statusText: 'Unavailable' });
    await failed;
    expect(internals(fixture).items()).toHaveLength(1);
    const success = fixture.componentInstance.dismiss(row);
    httpMock.expectOne('/api/v1/notifications/42/dismiss').flush({});
    await success;
    expect(internals(fixture).items()).toHaveLength(0);
  });

  it('likes a reply directly and preserves its confirmed state when undo fails', () => {
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    const status = {
      id: 'reply',
      content: '<p>A reply</p>',
      media_attachments: [],
      favourited: false,
      favourites_count: 0,
    } as unknown as Status;
    httpMock
      .expectOne('/api/v1/notifications')
      .flush([{ ...makeNotification('mention', 'mention'), status }]);
    fixture.detectChanges();
    const button = () => fixture.nativeElement.querySelector('.notif-like') as HTMLButtonElement;
    expect(button().getAttribute('aria-label')).toBe('Star reply');
    expect(button().textContent).toContain('⭐');
    expect(button().textContent).toContain('Star');
    const toolbar = button().closest('.mention-actions')!;
    expect(toolbar.querySelectorAll('a')).toHaveLength(2);
    expect(toolbar.lastElementChild).toBe(button());
    expect(button().querySelector('[mbActionCount]')).toBeNull();
    TestBed.inject(ClientPrefs).setFavStyle('heart');
    fixture.detectChanges();
    expect(button().getAttribute('aria-label')).toBe('Like reply');
    expect(button().textContent).toContain('❤️');
    expect(button().textContent).toContain('Like');
    TestBed.inject(ClientPrefs).setFavStyle('star');
    fixture.detectChanges();
    button().click();
    fixture.detectChanges();
    expect(button().disabled).toBe(true);
    httpMock
      .expectOne('/api/v1/statuses/reply/favourite')
      .flush({ ...status, favourited: true, favourites_count: 1 });
    fixture.detectChanges();
    expect(button().getAttribute('aria-pressed')).toBe('true');
    expect(button().textContent).toContain('⭐');
    expect(button().getAttribute('aria-label')).toBe('Undo star');
    TestBed.inject(ClientPrefs).setFavStyle('heart');
    fixture.detectChanges();
    expect(button().textContent).toContain('❤️');
    expect(button().textContent).toContain('Undo like');
    expect(button().textContent).not.toContain('Star');
    expect(button().textContent).not.toMatch(/\d/);
    expect(button().getAttribute('aria-label')).toBe('Undo like');
    button().click();
    httpMock
      .expectOne('/api/v1/statuses/reply/unfavourite')
      .flush({}, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(button().getAttribute('aria-pressed')).toBe('true');
    expect(button().disabled).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Could not update this like');
  });

  it.each([true, false])(
    'offers follow request decisions and removes the request after success (approve=%s)',
    (approve) => {
      const fixture = TestBed.createComponent(Notifications);
      fixture.detectChanges();
      httpMock
        .expectOne('/api/v1/notifications')
        .flush([makeNotification('request', 'follow_request')]);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      expect(root.textContent).toContain('requested to follow you');
      expect(root.querySelector('a[href="/accounts/1"]')).not.toBeNull();
      expect(root.querySelector('a[href="/settings/follows"]')).not.toBeNull();
      const action = [...root.querySelectorAll<HTMLButtonElement>('.mention-actions button')].find(
        (button) => button.textContent?.trim() === (approve ? 'Approve' : 'Deny'),
      )!;
      action.click();
      fixture.detectChanges();
      expect(action.disabled).toBe(true);
      httpMock
        .expectOne(`/api/v1/follow_requests/1/${approve ? 'authorize' : 'reject'}`)
        .flush(relationship('1'));
      fixture.detectChanges();
      expect(root.querySelector('.mention-actions')).toBeNull();
    },
  );

  it('shows likes and boosts in Stats post by post, with faces and +N since last read', async () => {
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    internals(fixture).tab.set('stats');
    httpMock
      .expectOne((r) => r.url === '/api/v1/markers')
      .flush({
        notifications: { last_read_id: '1', version: 1, updated_at: '2026-11-22T10:30:00Z' },
      });
    await fixture.whenStable();
    const at = (time: string, id: string, type: string, who: string, on: string) => {
      const n = makeNotification(id, type);
      n.created_at = time;
      n.account = makeAccount(who);
      n.status = { id: on, content: `<p>post ${on}</p>`, media_attachments: [] } as never;
      return n;
    };
    httpMock
      .expectOne('/api/v1/notifications')
      .flush([
        at('2026-11-22T10:50:00Z', 'n3', 'favourite', 'ana', 'A'),
        at('2026-11-22T10:40:00Z', 'n2', 'reblog', 'budi', 'B'),
        at('2026-11-22T10:00:00Z', 'n1', 'favourite', 'citra', 'A'),
        at('2026-11-22T10:55:00Z', 'n4', 'mention', 'dewi', 'C'),
      ]);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    // Always open: one line per post, no toggle, and the mention stays in Conversations.
    const lines = [...el.querySelectorAll('[data-digest-post]')];
    expect(lines).toHaveLength(2);
    expect(el.textContent).not.toContain('post C');
    expect(lines[0].querySelector('.digest-post-text')?.innerHTML).toContain('<p>post A</p>');
    expect(lines[0].textContent).toContain('2 likes');
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(lines[0].textContent).toContain('+1');
    });
    const open = lines[0].querySelector<HTMLAnchorElement>('.digest-open')!;
    expect(open.getAttribute('href')).toBe('/statuses/A');
    // Faces, so familiar mutuals stand out; each opens its profile.
    const faces = [...lines[0].querySelectorAll<HTMLAnchorElement>('.stats-faces a')];
    expect(faces).toHaveLength(2);
    expect(faces.map((a) => a.getAttribute('href'))).toEqual(
      expect.arrayContaining([expect.stringContaining('ana')]),
    );
    expect(lines[0].querySelectorAll('.stats-faces img.face')).toHaveLength(2);
  });

  it('opens on Conversations, with the view tabs and their new counts', async () => {
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    const mention = makeNotification('m1', 'mention');
    mention.status = { id: 's1', content: '<p>hello</p>', media_attachments: [] } as never;
    const like = makeNotification('l1', 'favourite');
    like.status = { id: 's2', content: '<p>liked</p>', media_attachments: [] } as never;
    const follow = makeNotification('f1', 'follow');
    follow.account = makeAccount('fan', 'A Fan');
    httpMock.expectOne('/api/v1/notifications').flush([mention, like, follow]);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const tabs = [...el.querySelectorAll('.inbox-tabs a')].map((a) => a.textContent?.trim());
    expect(tabs.map((t) => t?.split('+')[0].trim())).toEqual([
      'Conversations',
      'Stats',
      'Who',
      'Stream',
    ]);
    expect(
      internals(fixture)
        .visible()
        .map((n) => n.id),
    ).toEqual(['m1']);
    internals(fixture).tab.set('who');
    fixture.detectChanges();
    // Who: new followers with their faces.
    const row = el.querySelector('.who-row')!;
    expect(row.textContent).toContain('A Fan');
    expect(row.querySelector('img.notif-avatar')).not.toBeNull();
    // Who also looks for accounts new to you, which reads relationships.
    httpMock.match((r) => r.url.includes('/relationships')).forEach((r) => r.flush([]));
  });

  it('renders poll bars in both grouped and individual notifications', () => {
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    // Mixed kinds on one list: the Stream view (spec/sprint/inbox-views-2026-11.md).
    internals(fixture).tab.set('stream');
    const notifications = ['favourite', 'poll', 'mention'].map((type, index) => {
      const notification = makeNotification(`poll-${index}`, type);
      notification.account = makeAccount('voter');
      notification.status = {
        id: `status-${index}`,
        content: '<p>Choose one</p>',
        media_attachments: [],
        account: makeAccount('author'),
        poll: {
          id: `p-${index}`,
          expired: true,
          voted: false,
          multiple: false,
          votes_count: 10,
          voters_count: 10,
          own_votes: [],
          options: [
            { title: 'Yes', votes_count: 4 },
            { title: 'No', votes_count: 6 },
          ],
        },
      } as unknown as Status;
      return notification;
    });
    httpMock.expectOne('/api/v1/notifications').flush(notifications);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    // In Stream every row renders its poll: the like's post, the poll and the mention.
    expect(element.querySelectorAll('app-poll-results')).toHaveLength(3);
    expect(element.querySelectorAll('.poll-bar')).toHaveLength(6);
    // Filtered to likes, the per-post row renders its poll too.
    (
      fixture.componentInstance as unknown as { typeFilter: { set(v: string): void } }
    ).typeFilter.set('favourite');
    fixture.detectChanges();
    expect(element.querySelectorAll('app-poll-results')).toHaveLength(1);
    (
      fixture.componentInstance as unknown as { typeFilter: { set(v: string): void } }
    ).typeFilter.set('all');
    fixture.detectChanges();
    expect(element.querySelector<HTMLElement>('.poll-bar')!.style.width).toBe('40%');
  });

  /**
   * Live is driven by Blue → "Auto-refresh timeline" rather than a button on
   * this page, and the effect that follows it runs on first change detection —
   * so the preference has to be on before the component is created.
   */
  function setUpLive(): ComponentFixture<Notifications> {
    TestBed.inject(ClientPrefs).setAutoRefreshTimeline(true);
    return setUp();
  }

  it('opens the user stream when auto-refresh is on', () => {
    const fixture = setUpLive();

    expect(internals(fixture).live()).toBe(true);
    expect(fakeStreaming.lastKind).toEqual({ stream: 'user' });
  });

  it('leaves the stream shut when auto-refresh is off', () => {
    const fixture = setUp();

    expect(internals(fixture).live()).toBe(false);
    expect(fakeStreaming.lastKind).toBeNull();
  });

  it('prepends an incoming "notification" event', () => {
    const fixture = setUpLive();

    fakeStreaming.emit({ event: 'notification', payload: makeNotification('1', 'follow') });

    expect(
      internals(fixture)
        .items()
        .map((n) => n.id),
    ).toEqual(['1']);
  });

  it('ignores non-notification stream events (e.g. update)', () => {
    const fixture = setUpLive();

    fakeStreaming.emit({ event: 'update', payload: { id: 'should-be-ignored' } });

    expect(internals(fixture).items()).toEqual([]);
  });

  it.each(['mention', 'status', 'favourite'])(
    'compacts 4 KB URL labels in %s excerpts without hijacking their target',
    (type) => {
      const fixture = TestBed.createComponent(Notifications);
      fixture.detectChanges();
      const url = 'https://example.com/' + 'a'.repeat(4096);
      const n = makeNotification('url', type);
      n.status = {
        id: 's-url',
        content: `<p><a href="${url}">${url}</a></p>`,
        media_attachments: [],
      } as unknown as Status;
      httpMock.expectOne('/api/v1/notifications').flush([n]);
      // Stream holds every kind; a type filter gives the row to itself.
      internals(fixture).tab.set('stream');
      (
        fixture.componentInstance as unknown as { typeFilter: { set(v: string): void } }
      ).typeFilter.set(type);
      fixture.detectChanges();
      const link = fixture.nativeElement.querySelector('.excerpt-content a') as HTMLAnchorElement;
      expect(link.textContent).toBe('example.com/' + 'a'.repeat(19) + '…');
      expect(link.getAttribute('href')).toBe(url);
      const outerClick = vi.fn();
      link.closest('.excerpt')!.addEventListener('click', outerClick);
      const click = new MouseEvent('click', { bubbles: true, cancelable: true });
      link.addEventListener('click', (event) => event.preventDefault(), { once: true });
      link.dispatchEvent(click);
      expect(outerClick).not.toHaveBeenCalled();
    },
  );

  describe('reply-guy controls', () => {
    function strangerMention(): ComponentFixture<Notifications> {
      notFollowed.mockImplementation((account) => account?.id === 'guy');
      const fixture = TestBed.createComponent(Notifications);
      fixture.detectChanges();
      const guy = makeNotification('g', 'mention');
      guy.account = makeAccount('guy', 'Reply Guy');
      guy.status = { id: 'sg', content: '<p>well actually</p>', media_attachments: [] } as never;
      const friend = makeNotification('f', 'mention');
      friend.account = makeAccount('friend', 'Friend');
      friend.status = { id: 'sf', content: '<p>hello pal</p>', media_attachments: [] } as never;
      httpMock.expectOne('/api/v1/notifications').flush([guy, friend]);
      fixture.detectChanges();
      return fixture;
    }

    it('tags a stranger and puts their words behind one click', () => {
      const fixture = strangerMention();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelectorAll('.reply-guy-chip')).toHaveLength(1);
      expect(el.textContent).not.toContain('well actually');
      expect(el.textContent).toContain('hello pal');
      el.querySelector<HTMLButtonElement>('.reply-guy-cw button')!.click();
      fixture.detectChanges();
      expect(el.textContent).toContain('well actually');
      expect(el.querySelector('.reply-guy-cw')).toBeNull();
    });

    it('leaves a stranger’s reply alone in a thread the reader jumped into', async () => {
      notFollowed.mockImplementation((account) => account?.id === 'guy');
      const fixture = TestBed.createComponent(Notifications);
      fixture.detectChanges();
      const n = makeNotification('g', 'mention');
      n.account = makeAccount('guy', 'Reply Guy');
      n.status = {
        id: 'sg',
        content: '<p>mosh pit</p>',
        media_attachments: [],
        in_reply_to_id: 'mine',
      } as never;
      httpMock.expectOne('/api/v1/notifications').flush([n]);
      fixture.detectChanges();
      httpMock.expectOne('/api/v1/statuses/sg/context').flush({
        ancestors: [
          { id: 'root', account: { id: 'alice' }, content: '', in_reply_to_id: null },
          { id: 'mine', account: { id: 'me' }, content: '', in_reply_to_id: 'root' },
        ],
        descendants: [],
      });
      await fixture.whenStable();
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.textContent).toContain('mosh pit');
      expect(el.querySelector('.reply-guy-cw')).toBeNull();
      // Still tagged: the chip is information, not a guard.
      expect(el.querySelectorAll('.reply-guy-chip')).toHaveLength(1);
    });

    it('removes them entirely only when the reader chose that in Wellness', () => {
      TestBed.inject(Wellness).set('hideReplyGuys', true);
      const fixture = strangerMention();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.textContent).not.toContain('Reply Guy');
      expect(el.textContent).toContain('hello pal');
    });

    it('shows them plainly when the click-through is off', () => {
      TestBed.inject(ClientPrefs).setReplyGuyCw(false);
      const fixture = strangerMention();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.textContent).toContain('well actually');
      expect(el.querySelectorAll('.reply-guy-chip')).toHaveLength(1);
    });
  });

  it('renders media thumbnails inside a mention excerpt', () => {
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    const n = makeNotification('9', 'mention');
    n.status = {
      id: 's9',
      content: '<p>look at this</p>',
      media_attachments: [
        { id: 'm1', type: 'image', url: 'https://x/full.png', preview_url: 'https://x/prev.png' },
      ],
    } as unknown as MastodonNotification['status'];
    httpMock.expectOne('/api/v1/notifications').flush([n]);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const img = el.querySelector<HTMLImageElement>('.excerpt-media img');
    expect(img?.getAttribute('src')).toBe('https://x/prev.png');
    expect(el.querySelector('.excerpt-content')?.textContent).toContain('look at this');
  });

  it('shows one profile row per unfamiliar account and excludes followed accounts', () => {
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    // Accounts new to you are a section of Who now.
    internals(fixture).tab.set('who');
    const first = makeNotification('n1', 'favourite');
    first.account = makeAccount('new', 'New Person');
    first.status = { id: 'post-1', content: '', media_attachments: [] } as unknown as Status;
    const repeat = makeNotification('n2', 'mention');
    repeat.account = first.account;
    repeat.status = { id: 'reply-1', content: '', media_attachments: [] } as unknown as Status;
    const followed = makeNotification('n3', 'reblog');
    followed.account = makeAccount('known', 'Known Person');
    httpMock.expectOne('/api/v1/notifications').flush([first, repeat, followed]);
    fixture.detectChanges();

    fixture.detectChanges();
    httpMock
      .expectOne((request) => request.url === '/api/v1/accounts/relationships')
      .flush([relationship('new'), relationship('known', { following: true })]);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelectorAll('app-account-result-card')).toHaveLength(1);
    expect(element.textContent).toContain('New Person');
    expect(element.textContent).toContain('Bio for New Person');
    expect(element.textContent).toContain('liked your post · 1 more recent notification');
    expect(element.textContent).not.toContain('Known Person');
    expect(element.querySelector<HTMLAnchorElement>('.acct-reason a')?.getAttribute('href')).toBe(
      '/statuses/post-1',
    );
    expect(element.textContent).toContain('Block account');
    const cardBodyChildren = [
      ...element.querySelector<HTMLElement>('.acct-body')!.children,
    ] as HTMLElement[];
    expect(cardBodyChildren.indexOf(element.querySelector('.acct-reason')!)).toBeLessThan(
      cardBodyChildren.indexOf(element.querySelector('.acct-bio')!),
    );

    [...element.querySelectorAll<HTMLButtonElement>('.acct-danger-panel button')]
      .find((button) => button.textContent?.trim() === '1 day')!
      .click();
    const mute = httpMock.expectOne('/api/v1/accounts/new/mute');
    expect(mute.request.body).toEqual({ duration: 86400 });
    mute.flush(relationship('new', { muting: true }));
    fixture.detectChanges();
    expect(element.querySelectorAll('app-account-result-card')).toHaveLength(0);
  });

  it('removes an unfamiliar account from the view immediately after following', () => {
    const fixture = TestBed.createComponent(Notifications);
    fixture.detectChanges();
    // Accounts new to you are a section of Who now.
    internals(fixture).tab.set('who');
    const notification = makeNotification('n1', 'mention');
    notification.account = makeAccount('new', 'New Person');
    notification.status = {
      id: 'reply-1',
      content: '',
      media_attachments: [],
    } as unknown as Status;
    httpMock.expectOne('/api/v1/notifications').flush([notification]);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const buttons = (): HTMLButtonElement[] => [
      ...element.querySelectorAll<HTMLButtonElement>('button'),
    ];
    httpMock
      .expectOne((request) => request.url === '/api/v1/accounts/relationships')
      .flush([relationship('new')]);
    fixture.detectChanges();

    buttons()
      .find((button) => button.textContent?.trim() === 'Follow')!
      .click();
    httpMock
      .expectOne('/api/v1/accounts/new/follow')
      .flush(relationship('new', { following: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('app-account-result-card')).toHaveLength(0);
    expect(fixture.nativeElement.textContent).toContain('No unfamiliar accounts');
  });

  it('deduplicates new actors and excludes followed, mutual, requested, muted, and blocked ones', () => {
    const notifications = ['new', 'new', 'followed', 'mutual', 'requested', 'muted', 'blocked'].map(
      (id, index) => ({
        ...makeNotification(String(index), 'favourite'),
        account: makeAccount(id),
      }),
    );
    const relationships = new Map([
      ['new', relationship('new')],
      ['followed', relationship('followed', { following: true })],
      ['mutual', relationship('mutual', { following: true, followed_by: true })],
      ['requested', relationship('requested', { requested: true })],
      ['muted', relationship('muted', { muting: true })],
      ['blocked', relationship('blocked', { blocking: true })],
    ]);

    const candidates = accountsNewToMe(notifications, relationships);

    expect(candidates.map((candidate) => candidate.account.id)).toEqual(['new']);
    expect(candidates[0].notificationCount).toBe(2);
  });

  it('excludes the signed-in account from Accounts New to Me', () => {
    const self = makeAccount('self');
    self.username = 'demodemoson';
    self.acct = 'demodemoson';
    self.url = 'https://mastodon.social/@demodemoson';
    const notification = makeNotification('self-notification', 'favourite');
    notification.account = {
      ...self,
      id: 'alternate-self-representation',
      acct: 'demodemoson@mastodon.social',
    };
    const relationships = new Map([
      [notification.account.id, relationship(notification.account.id)],
    ]);

    expect(isSameAccount(notification.account, self)).toBe(true);
    expect(accountsNewToMe([notification], relationships, new Set(), self)).toEqual([]);
  });

  it('does not confuse the same username on another server with the signed-in account', () => {
    const self = makeAccount('self');
    self.username = 'demodemoson';
    self.acct = 'demodemoson@mastodon.social';
    self.url = 'https://mastodon.social/@demodemoson';
    const other = makeAccount('other');
    other.username = 'demodemoson';
    other.acct = 'demodemoson@other.social';
    other.url = 'https://other.social/@demodemoson';

    expect(isSameAccount(other, self)).toBe(false);
  });

  describe('groupNotifications', () => {
    function notif(
      id: string,
      type: string,
      accountId: string,
      statusId?: string,
    ): MastodonNotification {
      const n = makeNotification(id, type);
      n.account = { ...n.account, id: accountId, username: `u${accountId}` };
      if (statusId) {
        n.status = { id: statusId, content: '', media_attachments: [] } as unknown as Status;
      }
      return n;
    }

    it('leaves buckets at or under the threshold expanded', () => {
      const rows = groupNotifications([
        notif('1', 'favourite', 'a', 's1'),
        notif('2', 'favourite', 'b', 's1'),
        notif('3', 'favourite', 'c', 's1'),
      ]);
      expect(rows.map((r) => r.kind)).toEqual(['single', 'single', 'single']);
    });

    it('collapses 4+ same-status notifications into one group at the newest position', () => {
      const rows = groupNotifications([
        notif('0', 'follow', 'z'),
        notif('1', 'reblog', 'a', 's1'),
        notif('2', 'reblog', 'b', 's1'),
        notif('3', 'reblog', 'c', 's1'),
        notif('4', 'reblog', 'd', 's1'),
        notif('5', 'follow', 'y'),
      ]);
      expect(rows.map((r) => r.kind)).toEqual(['single', 'group', 'single']);
      const group = rows[1] as Extract<(typeof rows)[number], { kind: 'group' }>;
      expect(group.count).toBe(4);
      expect(group.sample.map((n) => n.account.id)).toEqual(['a', 'b', 'c']);
      expect(group.status.id).toBe('s1');
    });

    it('groups per (type, status): favourites and reblogs of one post stay apart', () => {
      const rows = groupNotifications([
        ...['a', 'b', 'c', 'd'].map((who, i) => notif(`f${i}`, 'favourite', who, 's1')),
        ...['a', 'b', 'c', 'd'].map((who, i) => notif(`r${i}`, 'reblog', who, 's1')),
      ]);
      expect(rows.map((r) => r.kind)).toEqual(['group', 'group']);
    });

    it('never groups mentions', () => {
      const rows = groupNotifications(
        ['a', 'b', 'c', 'd', 'e'].map((who, i) => notif(`${i}`, 'mention', who, 's1')),
      );
      expect(rows.every((r) => r.kind === 'single')).toBe(true);
    });

    it('counts each account once, so repeats do not trip the threshold', () => {
      const rows = groupNotifications([
        notif('1', 'favourite', 'a', 's1'),
        notif('2', 'favourite', 'a', 's1'),
        notif('3', 'favourite', 'b', 's1'),
        notif('4', 'favourite', 'c', 's1'),
      ]);
      expect(rows.every((r) => r.kind === 'single')).toBe(true);
    });
  });

  // ---------------------------------------------------------------- chatKey

  function mentionOf(visibility: string, mentions: { acct: string }[]): MastodonNotification {
    const n = makeNotification('m1', 'mention');
    n.account = { ...n.account, acct: 'alice' };
    n.status = {
      id: 's1',
      visibility,
      mentions: mentions.map((m, i) => ({
        id: `${i}`,
        username: m.acct.split('@')[0],
        acct: m.acct,
        url: `https://example.social/@${m.acct}`,
      })),
    } as unknown as Status;
    return n;
  }

  it('keys a public mention by its author', () => {
    const fixture = setUp();

    expect(internals(fixture).chatKey(mentionOf('public', [{ acct: 'me' }]))).toBe('pub:alice');
  });

  it('keys a direct mention by participant set, so it matches the private row', () => {
    const fixture = setUp();
    TestBed.inject(Auth).account.set({ id: '1', acct: 'me' } as Account);

    // Sorted, and without my own handle: the format `privateKey` builds on the
    // Conversations side. A `pub:` key here matched no row and drafted a stub.
    expect(internals(fixture).chatKey(mentionOf('direct', [{ acct: 'me' }, { acct: 'bob' }]))).toBe(
      'priv:alice,bob',
    );
  });

  it('turning auto-refresh off closes the stream', () => {
    const fixture = setUpLive();

    TestBed.inject(ClientPrefs).setAutoRefreshTimeline(false);
    fixture.detectChanges();

    expect(internals(fixture).live()).toBe(false);
    expect(fakeStreaming.closed).toBe(true);
  });

  it('closes the stream on the Bluesky source, which has none to open', () => {
    const fixture = setUpLive();

    internals(fixture).setSource('bluesky');
    fixture.detectChanges();

    expect(internals(fixture).live()).toBe(false);
    expect(fakeStreaming.closed).toBe(true);
  });
});
