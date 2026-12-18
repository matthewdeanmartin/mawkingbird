import { stubModalDialogs } from './dialog-test-helper';
import { StatusActions } from '../../connections/status-actions';
import { BlueskySession } from '../../connections/bluesky/bluesky-session';
import { MediaOverride, MediaPolicy } from '../../platform/network/media-policy';
import { DataSaver } from '../../platform/network/data-saver';
import { forgetLoadedDictionaries } from '../learn/dictionary-registry';
import { BlueskyFeeds } from '../../connections/bluesky/bluesky-feeds';
import { BlueskyModeration } from '../../connections/bluesky/bluesky-moderation';
import { BlueskyPostControls } from '../../connections/bluesky/bluesky-post-controls';
import { FollowTrust } from '../../accounts/follow-trust';
import { By } from '@angular/platform-browser';
import { StatusEditDialog } from '../../publishing/status-edit/status-edit-dialog';
import { Compose } from '../../publishing/compose/compose';
import { AppDialogs } from '../../shell/app-dialogs';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import korean from '../../../../public/i18n/ko.json';
import { Signal, WritableSignal } from '@angular/core';
import { provideRouter, Router, RouterLink } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, MockInstance, vi } from 'vitest';
import { ScreenShare } from '../../shell/screen-share/screen-share';
import { Auth } from '../../platform/session/auth';
import { ClientPrefs } from '../../platform/storage/client-prefs';
import { FollowState } from '../../accounts/follow-state';
import { ReplyGuys } from '../../accounts/reply-guys';
import { TrustedAccounts } from '../../accounts/trusted-accounts';
import { Server } from '../../platform/http/server';
import { Drafts } from '../../publishing/drafts';
import { Status, Translation } from '../../platform/api/models';
import { RadioHandoff } from '../../reading/radio-handoff';
import { ProviderPreferences } from '../../reading/audio-embeds/provider-preferences';
import { LocalModeration } from '../../moderation/local-moderation';
import { StatusCard } from './status-card';
import { SpeechReader } from '../../reading/speech/speech-reader';
import { BlueskyApi } from '../../connections/bluesky/bluesky-api';
import { of, Subject, throwError } from 'rxjs';
import {
  parseAnonymousAccountRouteRef,
  parseAnonymousStatusRouteRef,
} from '../../accounts/anonymous/anonymous-route-ref';
import { AiTranslate } from '../../translation/ai-translate';
import { OpenRouterSession } from '../../connections/openrouter/openrouter-session';
import { TranslationUsage } from '../../translation/translation-usage';
import { RouteOutcome, TranslationRouter } from '../../translation/translation-router';
import { TranslationConnectors } from '../../translation/translation-connectors';
import { TranslationPreference } from '../../translation/translation-preference';
import { AnonymousBookmarks } from '../../accounts/anonymous/anonymous-bookmarks';
import { Pseudonymity } from '../../accounts/pseudonymity';
import { PrivateLikes } from '../../accounts/private-likes';
import { HugoSettings } from '../../connections/hugo/hugo-settings';
import { PosseQueue } from '../../connections/hugo/posse-queue';
import { seedBskyIdentity, seedBskySession } from '../../testing/seed-storage';

/** Expose protected signals/methods for white-box testing. */
interface StatusCardInternals {
  replying: WritableSignal<boolean>;
  quoting: WritableSignal<boolean>;
  showReport: WritableSignal<boolean>;
  reported: WritableSignal<boolean>;
  editing: WritableSignal<boolean>;
  editText: WritableSignal<string>;
  saving: WritableSignal<boolean>;
  translation: WritableSignal<Translation | null>;
  translating: WritableSignal<boolean>;
  translateError: WritableSignal<string | null>;
  pollSelection: WritableSignal<number[]>;
  showPolicyMenu: WritableSignal<boolean>;
  permissionsOpen: WritableSignal<boolean>;
  showHistory: WritableSignal<boolean>;
  lightboxIndex: WritableSignal<number | null>;
  openLightbox(index: number, event: Event): void;
  onContentClick(event: MouseEvent): void;
}

function internals(fixture: ComponentFixture<StatusCard>): StatusCardInternals {
  return fixture.componentInstance as unknown as StatusCardInternals;
}

// ---------------------------------------------------------------- shared test data

function makeAccount(id = '1') {
  return {
    id,
    username: `user${id}`,
    acct: `user${id}`,
    display_name: `User ${id}`,
    note: '',
    url: '',
    avatar: '',
    avatar_static: '',
    header: '',
    followers_count: 0,
    following_count: 0,
    statuses_count: 0,
    bot: false,
    locked: false,
    fields: [],
  };
}

function makeStatus(overrides: Partial<Status> = {}): Status {
  return {
    id: '1',
    created_at: '2026-01-01T00:00:00Z',
    edited_at: null,
    content: '<p>Hello</p>',
    spoiler_text: '',
    visibility: 'public',
    url: null,
    account: makeAccount('1'),
    reblog: null,
    quote: null,
    in_reply_to_id: null,
    replies_count: 0,
    reblogs_count: 0,
    favourites_count: 0,
    favourited: false,
    reblogged: false,
    bookmarked: false,
    muted: false,
    pinned: false,
    sensitive: false,
    poll: null,
    quote_approval_policy: null,
    media_attachments: [],
    ...overrides,
  };
}

function fakeEvent(): Event {
  return { stopPropagation: vi.fn() } as unknown as Event;
}

// Relationship batching is tested in follow-trust.spec; card tests control the verdict.
beforeEach(() => {
  vi.spyOn(FollowTrust.prototype, 'isMutual').mockReturnValue(false);
});
afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * Opening a reply or quote asks whether the author follows the reader, for
 * the reply-guy warning. Suites here don't arrange that relationship, so it
 * answers "no answer"; the warning has its own test.
 */
let followsMe: MockInstance<ReplyGuys['followsMe']>;
beforeEach(() => {
  followsMe = vi.spyOn(ReplyGuys.prototype, 'followsMe').mockReturnValue(null);
});
afterEach(() => followsMe.mockRestore());

describe('StatusCard', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting(), provideRouter([])],
    });
    httpMock = TestBed.inject(HttpTestingController);
    // Mastodon actions require a signed-in account, not just a non-anonymous kind.
    TestBed.inject(Auth).token.set('status-card-test-token');
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('keeps followers-only and direct posts, and boosts of them, off a shared screen', () => {
    const screenShare = TestBed.inject(ScreenShare);
    screenShare.set(true);
    for (const visibility of ['private', 'direct']) {
      const shown = setUp(makeStatus({ visibility })).nativeElement as HTMLElement;
      expect(shown.querySelector('article.status')).toBeNull();
      expect(shown.textContent).not.toContain('Hello');
      expect(shown.querySelector('.screen-share-stub')).not.toBeNull();
    }
    const boost = makeStatus({ reblog: makeStatus({ visibility: 'private' }) });
    expect(setUp(boost).nativeElement.querySelector('article.status')).toBeNull();
    for (const visibility of ['public', 'unlisted']) {
      expect(
        setUp(makeStatus({ visibility })).nativeElement.querySelector('article.status'),
      ).not.toBeNull();
    }
    screenShare.set(false);
    expect(
      setUp(makeStatus({ visibility: 'direct' })).nativeElement.querySelector('article.status'),
    ).not.toBeNull();
  });

  it('applies the selected reader paper only while Reader is enabled', () => {
    const fixture = setUp();
    const prefs = TestBed.inject(ClientPrefs);
    prefs.setReaderTheme('sepia');
    prefs.setFeedReader(true);
    fixture.detectChanges();
    const article = fixture.nativeElement.querySelector('article.status') as HTMLElement;
    expect(article.getAttribute('data-reader-paper')).toBe('sepia');
    expect(article.style.getPropertyValue('--reader-bg')).toBe('#f4ecd8');
    expect(article.style.getPropertyValue('--reader-fg')).toBe('#3b2f1e');
    prefs.setFeedReader(false);
    fixture.detectChanges();
    expect(article.hasAttribute('data-reader-paper')).toBe(false);
    expect(article.style.getPropertyValue('--reader-bg')).toBe('');
  });

  it('tints the displayed author only when the relationship is mutual', () => {
    const fixture = setUp();
    expect(fixture.nativeElement.querySelector('article.status').classList.contains('mutual')).toBe(
      false,
    );
    vi.mocked(FollowTrust.prototype.isMutual).mockReturnValue(true);
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('article.status').classList.contains('mutual')).toBe(
      true,
    );
  });

  it('tints a mutual’s filtered stub the same as their card, before "Show anyway"', () => {
    vi.mocked(FollowTrust.prototype.isMutual).mockReturnValue(true);
    const fixture = setUp(
      makeStatus({
        filtered: [
          {
            filter: {
              id: 'f1',
              title: 'Politics',
              context: ['home'],
              expires_at: null,
              filter_action: 'warn',
            },
            keyword_matches: null,
            status_matches: null,
          },
        ],
      }),
    );
    const stub = (fixture.nativeElement as HTMLElement).querySelector('.filter-stub');
    expect(stub?.classList.contains('mutual')).toBe(true);
  });

  it('offers one private like in the action dialog in either privacy mode', () => {
    localStorage.setItem('mastodon_mock_token', 'private-like-test');
    const pa = TestBed.inject(Pseudonymity);
    for (const enabled of [true, false]) {
      pa.setEnabled(enabled);
      const fixture = setUp(makeStatus({ url: 'https://social.example/@pizza/1' }));
      const el = fixture.nativeElement as HTMLElement;
      openTools(fixture);
      const controls = Array.from(el.querySelectorAll('app-private-like-button'));
      expect(controls).toHaveLength(1);
      expect(controls[0].closest('.post-tools')).not.toBeNull();
      controls[0].querySelector('button')!.click();
      fixture.detectChanges();
      expect(TestBed.inject(PrivateLikes).current()!.likes()).toHaveLength(enabled ? 1 : 0);
      httpMock.expectNone((request) => request.method === 'POST');
      fixture.destroy();
    }
  });

  function openTools(fixture: ComponentFixture<StatusCard>): boolean {
    stubModalDialogs();
    const more = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '.post-actions-trigger',
    );
    more?.click();
    fixture.detectChanges();
    return !!more;
  }

  it('leaves out Open on original site for a signed-in reader when that is their own server', () => {
    const auth = TestBed.inject(Auth);
    auth.kind.set('mastodon');
    auth.token.set('home-token');
    TestBed.inject(Server).baseUrl.set('https://social.example');
    const links = (status: Status) => {
      const fixture = setUp(status);
      openTools(fixture);
      const found = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.post-tools a')]
        .map((a) => a.textContent?.trim())
        .filter((label) => label?.includes('original site'));
      fixture.destroy();
      return found;
    };
    const local = makeStatus({ url: 'https://social.example/@pizza/1' });
    expect(
      links({ ...local, account: { ...local.account, url: 'https://social.example/@pizza' } }),
    ).toEqual([]);
    const remote = makeStatus({ url: 'https://far.example/@zoe/1' });
    expect(
      links({ ...remote, account: { ...remote.account, url: 'https://far.example/@zoe' } }),
    ).toEqual(['Open post on original site ↗', 'Open profile on original site ↗']);
    auth.kind.set('anonymous');
    expect(
      links({ ...local, account: { ...local.account, url: 'https://social.example/@pizza' } }),
    ).toHaveLength(2);
  });

  it('groups Post analytics and Hide for 30 days in the action dialog', () => {
    const fixture = setUp(makeStatus({ url: 'https://social.example/@pizza/1' }));
    const el = fixture.nativeElement as HTMLElement;
    const menuLabels = () =>
      [...el.querySelectorAll('.post-tools button, .post-tools a')].map((b) =>
        b.textContent?.trim(),
      );
    expect(openTools(fixture)).toBe(true);
    expect(menuLabels()).toContain('Post analytics');
    const hide = [...el.querySelectorAll<HTMLButtonElement>('.post-tools button')].find(
      (b) => b.textContent?.trim() === 'Hide this post for 30 days',
    );
    expect(hide).toBeTruthy();
    expect(hide!.closest('section')?.querySelector('h3')?.textContent?.trim()).toBe(
      'Filters and moderation',
    );
  });

  it('offers Download media in the post menu only when the post carries media', () => {
    const rows = (status: Status) => {
      const fixture = setUp(status);
      openTools(fixture);
      const found = (fixture.nativeElement as HTMLElement).querySelectorAll(
        '.post-tools app-media-download-menu-item',
      ).length;
      fixture.destroy();
      return found;
    };
    expect(rows(makeStatus({ url: 'https://social.example/@pizza/1' }))).toBe(0);
    expect(
      rows(
        makeStatus({
          url: 'https://social.example/@pizza/2',
          media_attachments: [
            { id: 'm1', type: 'image', url: 'https://example.com/a.png', preview_url: '' },
          ] as Status['media_attachments'],
        }),
      ),
    ).toBe(1);
  });

  it('closes the action dialog and returns focus to •••', () => {
    const fixture = setUp(makeStatus({ url: 'https://social.example/@pizza/1' }));
    const el = fixture.nativeElement as HTMLElement;
    openTools(fixture);
    const close = el.querySelector<HTMLButtonElement>('mb-dialog header button')!;
    expect(close.textContent?.trim()).toBe('Close menu');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
    close.click();
    fixture.detectChanges();
    expect(el.querySelector('mb-dialog')).toBeNull();
    expect(document.activeElement).toBe(el.querySelector('.post-actions-trigger'));
    expect(navigate).not.toHaveBeenCalled();
  });

  it('toggles its own CW when no thread-wide state is set, and follows thread state when it is', () => {
    const fixture = setUp(makeStatus({ spoiler_text: 'Spoilers' }));
    const toggled: boolean[] = [];
    fixture.componentInstance.cwToggled.subscribe((open) => toggled.push(open));
    const button = () =>
      (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.cw-toggle')!;
    expect(button().getAttribute('aria-expanded')).toBe('false');
    button().click();
    fixture.detectChanges();
    expect(button().getAttribute('aria-expanded')).toBe('true');
    expect(toggled).toEqual([true]);
    fixture.componentRef.setInput('threadCwOpen', false);
    fixture.detectChanges();
    expect(button().getAttribute('aria-expanded')).toBe('false');
  });

  describe('reply-guy controls', () => {
    function relationship(id: string, following: boolean, followedBy = false) {
      return {
        id,
        following,
        followed_by: followedBy,
        requested: false,
        blocking: false,
        muting: false,
      };
    }

    function guyReply(mode: 'off' | 'chip' | 'guard'): ComponentFixture<StatusCard> {
      const fixture = TestBed.createComponent(StatusCard);
      fixture.componentRef.setInput(
        'status',
        makeStatus({ in_reply_to_id: '0', account: makeAccount('guy') }),
      );
      fixture.componentRef.setInput('replyGuy', mode);
      fixture.detectChanges();
      return fixture;
    }

    const text = (f: ComponentFixture<StatusCard>) => (f.nativeElement as HTMLElement).textContent!;
    const el = (f: ComponentFixture<StatusCard>, selector: string) =>
      (f.nativeElement as HTMLElement).querySelector<HTMLElement>(selector);

    it('guards a reply from someone the reader does not follow behind one click', () => {
      TestBed.inject(FollowState).write([relationship('guy', false)]);
      const fixture = guyReply('guard');
      expect(el(fixture, '.reply-guy-chip')).not.toBeNull();
      expect(el(fixture, '.reply-guy-cw')).not.toBeNull();
      expect(text(fixture)).not.toContain('Hello');
      el(fixture, '.reply-guy-cw button')!.click();
      fixture.detectChanges();
      expect(el(fixture, '.reply-guy-cw')).toBeNull();
      expect(text(fixture)).toContain('Hello');
      // Still tagged once shown: the chip is information, not the guard.
      expect(el(fixture, '.reply-guy-chip')).not.toBeNull();
    });

    it('leaves people the reader follows alone, whether or not they follow back', () => {
      TestBed.inject(FollowState).write([relationship('guy', true, false)]);
      const fixture = guyReply('guard');
      expect(el(fixture, '.reply-guy-chip')).toBeNull();
      expect(el(fixture, '.reply-guy-cw')).toBeNull();
      expect(text(fixture)).toContain('Hello');
    });

    it('only chips outside the reader’s conversations, and not at all when switched off', () => {
      TestBed.inject(FollowState).write([relationship('guy', false)]);
      const chip = guyReply('chip');
      expect(el(chip, '.reply-guy-chip')).not.toBeNull();
      expect(el(chip, '.reply-guy-cw')).toBeNull();
      const off = guyReply('off');
      expect(el(off, '.reply-guy-chip')).toBeNull();
    });

    it('respects the reader turning the click-through off', () => {
      TestBed.inject(FollowState).write([relationship('guy', false)]);
      TestBed.inject(ClientPrefs).setReplyGuyCw(false);
      const fixture = guyReply('guard');
      expect(el(fixture, '.reply-guy-chip')).not.toBeNull();
      expect(el(fixture, '.reply-guy-cw')).toBeNull();
    });

    it('warns, gently, before replying to someone who doesn’t follow the reader', () => {
      followsMe.mockReturnValue(false);
      TestBed.inject(Auth).setToken('reader');
      const fixture = setUp();
      const reply = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
        'button[title="Reply"]',
      )!;
      reply.click();
      fixture.detectChanges();
      expect(el(fixture, '.reply-guy-warning')?.textContent).toContain("@user1 doesn't follow you");
    });

    it('says nothing when the author follows the reader, or nobody knows', () => {
      for (const answer of [true, null]) {
        followsMe.mockReturnValue(answer);
        TestBed.inject(Auth).setToken('reader');
        const fixture = setUp();
        (fixture.nativeElement as HTMLElement)
          .querySelector<HTMLButtonElement>('button[title="Reply"]')!
          .click();
        fixture.detectChanges();
        expect(el(fixture, '.reply-guy-warning')).toBeNull();
        fixture.destroy();
      }
    });

    it('is not opened by content-warning trust', () => {
      TestBed.inject(FollowState).write([relationship('guy', false)]);
      TestBed.inject(TrustedAccounts).trust(makeAccount('guy'));
      const fixture = guyReply('guard');
      expect(el(fixture, '.reply-guy-cw')).not.toBeNull();
    });
  });

  /** Creates a fixture, sets the required `status` input, and runs the first CD cycle. */
  it.each(['reader', 'trusted'] as const)(
    'lets the viewer collapse a warning expanded by %s and resets for another post',
    (reason) => {
      if (reason === 'reader') TestBed.inject(ClientPrefs).setFeedReader(true);
      else TestBed.inject(TrustedAccounts).trust(makeStatus().account);
      const fixture = setUp(makeStatus({ spoiler_text: 'Spoilers' }));
      const button = () =>
        (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.cw-toggle')!;
      expect(button().getAttribute('aria-expanded')).toBe('true');
      button().click();
      fixture.detectChanges();
      expect(button().getAttribute('aria-expanded')).toBe('false');
      button().click();
      fixture.detectChanges();
      expect(button().getAttribute('aria-expanded')).toBe('true');
      button().click();
      fixture.componentRef.setInput(
        'status',
        makeStatus({ id: 'another', spoiler_text: 'Spoilers' }),
      );
      fixture.detectChanges();
      expect(button().getAttribute('aria-expanded')).toBe('true');
    },
  );

  async function waitForShare(f: ComponentFixture<StatusCard>): Promise<void> {
    await vi.waitFor(() => {
      f.detectChanges();
      expect(f.nativeElement.querySelector('app-share-dialog')).toBeTruthy();
    });
  }

  function setUp(status = makeStatus()): ComponentFixture<StatusCard> {
    const fixture = TestBed.createComponent(StatusCard);
    fixture.componentRef.setInput('status', status);
    fixture.detectChanges();
    return fixture;
  }

  it('reconciles successful actions and deletion into another retained copy without a request', () => {
    const first = setUp();
    const second = setUp();
    const changed = vi.fn();
    const deleted = vi.fn();
    first.componentInstance.changed.subscribe(changed);
    first.componentInstance.deleted.subscribe(deleted);
    const updated = { ...second.componentInstance.status(), favourited: true, favourites_count: 1 };
    second.componentInstance.changed.emit(updated);
    expect(changed).toHaveBeenCalledOnce();
    expect(changed.mock.calls[0][0].favourited).toBe(true);
    second.componentInstance.deleted.emit(updated);
    expect(deleted).toHaveBeenCalledOnce();
    first.destroy();
    second.componentInstance.changed.emit(updated);
    expect(changed).toHaveBeenCalledOnce();
  });

  describe('long search results', () => {
    const long = `<p>${'opening words '.repeat(40)}</p><p>${'middle '.repeat(40)}needle ${'tail '.repeat(40)}</p>`;

    it('compacts a very long post around the search terms, and expands in place', () => {
      const fixture = TestBed.createComponent(StatusCard);
      fixture.componentRef.setInput('status', makeStatus({ content: long }));
      fixture.componentRef.setInput('excerptTerms', ['needle']);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      const excerpt = el.querySelector('app-search-excerpt')!;
      expect(excerpt).not.toBeNull();
      expect(excerpt.querySelector('.excerpt-passage mark')?.textContent).toBe('needle');
      // Most of the 40-word tail is left out until the reader expands it.
      expect(el.textContent!.match(/tail/g)!.length).toBeLessThan(25);

      excerpt.querySelector<HTMLButtonElement>('.excerpt-expand')!.click();
      fixture.detectChanges();
      expect(el.querySelector('app-search-excerpt')).toBeNull();
      expect(el.querySelector('.content')?.textContent).toContain('tail tail tail');
    });

    it('shows long posts whole outside search', () => {
      const el = setUp(makeStatus({ content: long })).nativeElement as HTMLElement;
      expect(el.querySelector('app-search-excerpt')).toBeNull();
    });
  });

  /**
   * The translation chain asks the server which pairs it can do before translating.
   * Answer that, then wait for the request a test expects to follow.
   */
  async function answerPairs(list: Record<string, string[]> | 404 = 404): Promise<void> {
    const req = await vi.waitFor(() =>
      httpMock.expectOne('/api/v1/instance/translation_languages'),
    );
    if (list === 404) req.flush('', { status: 404, statusText: 'Not Found' });
    else req.flush(list);
  }

  const awaitRequest = (url: string) => vi.waitFor(() => httpMock.expectOne(url));

  it('offers Embed post and Read aloud in the ••• menu of a public post', async () => {
    const reader = TestBed.inject(SpeechReader);
    Object.defineProperty(reader, 'supported', { value: true });
    const speak = vi.spyOn(reader, 'speak').mockImplementation(() => undefined);
    const fixture = setUp(
      makeStatus({ url: 'https://example.social/@a/1', content: '<p>Hello there</p>' }),
    );
    const el = fixture.nativeElement as HTMLElement;
    expect(openTools(fixture)).toBe(true);
    const item = (label: string) =>
      [...el.querySelectorAll<HTMLButtonElement>('.post-tools button')].find(
        (b) => b.textContent?.trim() === label,
      );
    expect(item('Embed post…')).toBeTruthy();
    item('Read aloud')!.click();
    expect(speak).toHaveBeenCalledWith('1', 'Hello there', undefined);
    fixture.detectChanges();
    openTools(fixture);
    item('Embed post…')!.click();
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.querySelector('app-post-embed-dialog')).not.toBeNull();
    });
  });

  it('offers no Embed post for a followers-only post', () => {
    const fixture = setUp(
      makeStatus({ url: 'https://example.social/@a/1', visibility: 'private' }),
    );
    openTools(fixture);
    const labels = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('.post-tools button'),
    ].map((b) => b.textContent?.trim());
    expect(labels).not.toContain('Embed post…');
  });

  it('offers a portable Radio link for continuous audio and YouTube, and removes it for private posts and inline-only players', () => {
    const status = makeStatus({
      url: 'https://sea.example/@singer/123',
      content: '<a href="https://soundcloud.com/singer/sea-shanty">Sea shanty</a>',
    });
    const fixture = setUp(status);
    openTools(fixture);
    const link = () =>
      Array.from(fixture.nativeElement.querySelectorAll('a') as NodeListOf<HTMLAnchorElement>).find(
        (a) => a.textContent?.includes('Play in Radio'),
      );
    expect(new URL(link()!.href).searchParams.get('play')).toBe(status.url);
    const radioButtons = fixture.debugElement.queryAll(
      By.css('mb-toolbar.audio-toolbar button[mbToolbarButton][routerLink="/radio"]'),
    );
    const open = radioButtons.find((button) =>
      button.nativeElement.textContent.includes('Play in Radio'),
    )!;
    const visible = open.nativeElement as HTMLButtonElement;
    const route = open.injector.get(RouterLink);
    expect(route.queryParams).toEqual({ play: status.url });
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    visible.click();
    expect(TestBed.inject(RadioHandoff).take(status.url!)?.id).toBe(status.id);
    fixture.componentRef.setInput('status', { ...status, visibility: 'private' });
    fixture.detectChanges();
    expect(link()).toBeUndefined();
    fixture.componentRef.setInput('status', {
      ...status,
      content: '<a href="https://youtu.be/abcdefghijk">Video</a>',
    });
    fixture.detectChanges();
    // Any YouTube link plays as audio when the reader picks the post, music or not.
    expect(new URL(link()!.href).searchParams.get('play')).toBe(status.url);
    // Deezer plays inline but cannot report its end, so Radio could not continue.
    fixture.componentRef.setInput('status', {
      ...status,
      content: '<a href="https://www.deezer.com/track/3135556">Sea shanty</a>',
    });
    fixture.detectChanges();
    expect(link()).toBeUndefined();
    // It still gets its own Listen page.
    const listen = fixture.debugElement
      .queryAll(By.css('mb-toolbar.audio-toolbar button[routerLink="/listen"]'))
      .map((button) => button.injector.get(RouterLink));
    expect(listen).toHaveLength(1);
    expect(listen[0].queryParams).toEqual({ post: status.id, server: expect.any(String) });
    // And it can be kept as a Single, which plays on that page.
    const save = fixture.debugElement
      .queryAll(By.css('mb-toolbar.audio-toolbar button[routerLink="/singles"]'))
      .map((button) => button.injector.get(RouterLink));
    expect(save.map((link) => link.queryParams)).toEqual([{ save: status.url }]);
  });

  it('offers Play in Radio and Save single on a Bluesky post with a YouTube link', () => {
    const status = makeStatus({
      provider: 'bluesky',
      id: 'bsky:at://did:plc:abc/app.bsky.feed.post/3kq',
      url: 'https://bsky.app/profile/singer.bsky.social/post/3kq',
      content:
        '<p>new one</p><p>🔗 <a href="https://www.youtube.com/watch?v=abcdefghijk">Clip</a></p>',
    });
    const fixture = setUp(status);
    const toolbar = (path: string) =>
      fixture.debugElement
        .queryAll(By.css(`mb-toolbar.audio-toolbar button[routerLink="${path}"]`))
        .map((button) => button.injector.get(RouterLink).queryParams);
    expect(toolbar('/radio')).toEqual([{ play: status.url }]);
    expect(toolbar('/singles')).toEqual([{ save: status.url }]);
    const play = fixture.debugElement.query(
      By.css('mb-toolbar.audio-toolbar button[routerLink="/radio"]'),
    );
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    (play.nativeElement as HTMLButtonElement).click();
    expect(TestBed.inject(RadioHandoff).take(status.url!)?.id).toBe(status.id);
  });

  it('offers only the subscribed service when a post links the same song on several', () => {
    const prefs = TestBed.inject(ProviderPreferences);
    prefs.setSubscribed('apple-music', true);
    const fixture = setUp(
      makeStatus({
        content:
          '<a href="https://open.spotify.com/track/abc123">Spotify</a> <a href="https://music.apple.com/us/album/record/123?i=456">Apple</a>',
      }),
    );
    const text = () => fixture.nativeElement.textContent as string;
    expect(text()).toContain('Load Apple Music player');
    expect(text()).not.toContain('Load Spotify player');
    prefs.setShowAll(true);
    fixture.detectChanges();
    expect(text()).toContain('Load Spotify player');
    prefs.setHidden('spotify', true);
    fixture.detectChanges();
    expect(text()).not.toContain('Load Spotify player');
    prefs.setHidden('spotify', false);
    prefs.setShowAll(false);
    prefs.setSubscribed('apple-music', false);
  });

  it('plays linked audio files inline without preloading and offers them to Radio', () => {
    const status = makeStatus({
      url: 'https://sea.example/@singer/124',
      content:
        '<a href="https://upload.wikimedia.org/wikipedia/commons/c/c8/Sea_Shanty.ogg">Sea</a> <a href="https://archive.org/details/78_x/a.mp3">Archive</a>',
    });
    const fixture = setUp(status);
    const audio = Array.from(
      fixture.nativeElement.querySelectorAll('.media-audio audio') as NodeListOf<HTMLAudioElement>,
    );
    // The Archive page already has its own player; only the bare file gets one.
    expect(audio.map((element) => element.getAttribute('src'))).toEqual([
      'https://upload.wikimedia.org/wikipedia/commons/c/c8/Sea_Shanty.ogg',
    ]);
    expect(audio[0].getAttribute('preload')).toBe('none');
    expect(fixture.nativeElement.textContent).toContain('Sea Shanty.ogg');
    expect(fixture.nativeElement.textContent).toContain('Play in Radio');
  });

  /**
   * Clicking the card's own whitespace opens the thread.
   *
   * The bug: navigation hung off the anchor around the post *text*, so an
   * image-only post had nothing to click. The risk in fixing it is the opposite
   * failure — a card that eats clicks meant for its own buttons — so most of
   * these tests are about what must NOT navigate.
   */
  describe('clicking the card body', () => {
    function clickOn(fixture: ComponentFixture<StatusCard>, selector: string): MouseEvent {
      const el = (fixture.nativeElement as HTMLElement).querySelector(selector);
      expect(el, `no element matched ${selector}`).not.toBeNull();
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
      el!.dispatchEvent(event);
      return event;
    }

    it('opens the thread when the click lands on the card itself', () => {
      const fixture = setUp(makeStatus({ id: '42' }));
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      clickOn(fixture, 'article.status');

      expect(navigate).toHaveBeenCalledWith(['/statuses', '42']);
    });

    // The reported case: no text at all, so the content anchor is empty and the
    // whole card is the only thing left to click.
    it('opens the thread from an image-only post', () => {
      const fixture = setUp(
        makeStatus({
          id: '43',
          content: '',
          media_attachments: [
            { id: 'm1', type: 'image', url: 'https://example.com/a.png', preview_url: '' },
          ] as Status['media_attachments'],
        }),
      );
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      clickOn(fixture, 'article.status');

      expect(navigate).toHaveBeenCalledWith(['/statuses', '43']);
    });

    /**
     * Post text used to be wrapped in its own routerLink, so a click navigated
     * before a selection could be made and a double-click navigated on the
     * first of the pair. The card handler does the job now.
     */
    it('opens the thread from post text without making the text a link', () => {
      const fixture = setUp(makeStatus({ id: '45' }));
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('a.content-link')).toBeNull();

      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      clickOn(fixture, '.content');

      expect(navigate).toHaveBeenCalledWith(['/statuses', '45']);
    });

    it('leaves a selection alone rather than navigating away from it', () => {
      const fixture = setUp(makeStatus({ id: '46' }));
      const el = fixture.nativeElement as HTMLElement;
      const article = el.querySelector('article.status')!;

      // The gesture that ends a selection: the browser collapses it on
      // mousedown, so the card snapshots it there rather than reading it late.
      const selection = getSelection()!;
      const range = document.createRange();
      range.selectNodeContents(el.querySelector('.content')!);
      selection.removeAllRanges();
      selection.addRange(range);

      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      article.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      selection.removeAllRanges();
      clickOn(fixture, '.content');

      expect(navigate).not.toHaveBeenCalled();
    });

    it('does not navigate when an action button was clicked', () => {
      const fixture = setUp(makeStatus({ id: '44' }));
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      clickOn(fixture, '[aria-label="Reply"]');

      expect(navigate).not.toHaveBeenCalled();
    });

    it('does not navigate when a media thumbnail was clicked', () => {
      const fixture = setUp(
        makeStatus({
          id: '45',
          media_attachments: [
            { id: 'm1', type: 'image', url: 'https://example.com/a.png', preview_url: '' },
          ] as Status['media_attachments'],
        }),
      );
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      clickOn(fixture, '.media-thumb');

      // That click belongs to the lightbox.
      expect(navigate).not.toHaveBeenCalled();
    });

    /**
     * Clicking the card to dismiss an existing selection must not navigate.
     *
     * The sequence matters and is the point of this test. A real browser
     * collapses the selection on `mousedown`, so a guard reading the live
     * selection during `click` sees nothing and navigates anyway. The test
     * therefore dispatches mousedown *while* the selection exists and clears it
     * before the click, the way a browser actually does.
     */
    it('does not navigate when the gesture began with text selected', () => {
      const fixture = setUp(makeStatus({ id: '46' }));
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      const article = (fixture.nativeElement as HTMLElement).querySelector('article.status')!;

      let selected = 'some highlighted words';
      vi.spyOn(window, 'getSelection').mockReturnValue({
        toString: () => selected,
      } as unknown as Selection);

      article.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      selected = ''; // The browser collapses it before the click arrives.
      article.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }),
      );

      expect(navigate).not.toHaveBeenCalled();
    });

    it('still navigates on a plain click with nothing selected', () => {
      const fixture = setUp(makeStatus({ id: '49' }));
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      const article = (fixture.nativeElement as HTMLElement).querySelector('article.status')!;

      article.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      article.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }),
      );

      expect(navigate).toHaveBeenCalledWith(['/statuses', '49']);
    });

    // A selection left over from earlier must not disable the card forever.
    it('navigates on the next click after a selection is dropped', () => {
      const fixture = setUp(makeStatus({ id: '50' }));
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      const article = (fixture.nativeElement as HTMLElement).querySelector('article.status')!;

      let selected = 'highlighted';
      vi.spyOn(window, 'getSelection').mockReturnValue({
        toString: () => selected,
      } as unknown as Selection);

      article.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      selected = '';
      article.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }),
      );
      expect(navigate).not.toHaveBeenCalled();

      article.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      article.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }),
      );
      expect(navigate).toHaveBeenCalledWith(['/statuses', '50']);
    });

    it.each([
      ['ctrl', { ctrlKey: true }],
      ['meta', { metaKey: true }],
      ['shift', { shiftKey: true }],
    ])('leaves %s-click to the browser', (_name, modifier) => {
      const fixture = setUp(makeStatus({ id: '47' }));
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      const article = (fixture.nativeElement as HTMLElement).querySelector('article.status')!;
      article.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...modifier }),
      );

      expect(navigate).not.toHaveBeenCalled();
    });

    it('leaves middle-click to the browser', () => {
      const fixture = setUp(makeStatus({ id: '48' }));
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      const article = (fixture.nativeElement as HTMLElement).querySelector('article.status')!;
      article.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, button: 1 }),
      );

      expect(navigate).not.toHaveBeenCalled();
    });
  });

  it('hides write actions and menus in Anonymous', () => {
    TestBed.inject(Auth).enterAnonymous();
    const f = setUp(makeStatus({ reblogs_count: 2, favourites_count: 3 }));
    const el = f.nativeElement as HTMLElement;

    expect(el.querySelector('[aria-label="Reply"]')).toBeNull();
    expect(el.querySelector('[aria-label="Boost"]')).toBeNull();
    expect(el.querySelector('[aria-label="Favourite"]')).toBeNull();
    // Bookmarking is deliberately available here: AnonymousCapabilities sets
    // canBookmark, because it is client-side only and never reaches the server.
    // This used to be asserted absent, which only passed because the button had
    // no accessible name to find it by.
    expect(el.querySelector('[aria-label="Bookmark"]')).not.toBeNull();
    expect(el.textContent).not.toContain('Translate');
    expect(el.textContent).not.toContain('Report');
    expect(el.textContent).toContain('2');
    expect(el.textContent).toContain('3');
    expect(el.querySelector('[title="Replies"]')?.textContent).toContain('0');
    // The boost counter's title follows the reader's vocabulary setting now
    // (posts/tweets/florps), so it is selected by the default label rather than
    // the hardcoded "Reposts" it used to carry.
    expect(el.querySelector('[title="Boosts"]')?.textContent).toContain('2');
    expect(el.querySelector('[title="Favourites"]')?.textContent).toContain('3');
  });

  /**
   * Anonymous readers used to get counts rendered as `<span class="action">`.
   * `.action` carries `cursor: pointer` and a hover highlight, so those spans
   * looked exactly like the working buttons beside them and did nothing at all
   * when tapped — on a phone, indistinguishable from a tap that missed.
   */
  /**
   * One action row for every network. Bluesky's counts used to be bare muted
   * text parked between 🔁 and ⭐, so its like count sat on the wrong side of
   * the star and in a different font from Mastodon's. Each count now follows
   * its own icon and is a shared post action (button, or a static span).
   */
  describe('counts follow their icons on every network', () => {
    function row(f: ComponentFixture<StatusCard>): Element[] {
      return [...(f.nativeElement as HTMLElement).querySelector('mb-post-actions')!.children];
    }
    function after(items: Element[], match: (item: Element) => boolean): Element | undefined {
      return items[items.findIndex(match) + 1];
    }
    const isBoost = (item: Element) => item.textContent?.includes('🔁') ?? false;
    const isFavourite = (item: Element) =>
      item.matches('button[title="Favourite"], button[title="Undo favourite"]');

    it('puts Mastodon counts right after 🔁 and ⭐, with the quote count after the boosts', () => {
      const f = setUp(makeStatus({ reblogs_count: 7, favourites_count: 9, quotes_count: 3 }));
      const items = row(f);

      const boosts = after(items, isBoost)!;
      expect(boosts.matches('[mbPostAction]')).toBe(true);
      expect(boosts.querySelector('[mbActionCount]')?.textContent).toContain('7');
      // Quote lives in the 🔁 dialog now; what follows the boosts is its count.
      const quotes = after(items, (item) => item === boosts)!;
      expect(quotes.textContent).toContain('❝');
      expect(quotes.querySelector('[mbActionCount]')?.textContent).toContain('3');
      expect(items.some((item) => item.matches('button[title="Quote"]'))).toBe(false);

      const likes = after(items, isFavourite)!;
      expect(likes.matches('[mbPostAction]')).toBe(true);
      expect(likes.querySelector('[mbActionCount]')?.textContent).toContain('9');
    });

    it('puts Bluesky counts in the same places, as buttons that open who engaged', () => {
      TestBed.inject(BlueskySession).session.set({
        service: 'https://bsky.social',
        handle: 'me.test',
        did: 'did:plc:me',
        accessJwt: 'a',
        refreshJwt: 'r',
      });
      const uri = 'at://did:plc:x/app.bsky.feed.post/1';
      const f = setUp(
        makeStatus({
          id: `bsky:${uri}`,
          provider: 'bluesky',
          reblogs_count: 7,
          favourites_count: 9,
          providerRef: { uri, cid: 'c1' },
        }),
      );
      const items = row(f);

      const boosts = after(items, isBoost)!;
      expect(boosts.matches('button[mbPostAction].count-link')).toBe(true);
      expect(boosts.querySelector('[mbActionCount]')?.textContent).toContain('7');

      const likes = after(items, isFavourite)!;
      expect(likes.matches('button[mbPostAction].count-link')).toBe(true);
      expect(likes.querySelector('[mbActionCount]')?.textContent).toContain('9');

      // Each count appears once: no second copy elsewhere in the row.
      expect(items.filter((item) => item.matches('.count-link'))).toHaveLength(2);

      (likes as HTMLButtonElement).click();
      // The dialog renders natively (showModal), which jsdom lacks; its own spec
      // covers the Bluesky lists. Here: the count opens likers for this post.
      const card = f.componentInstance as unknown as {
        accountListMode: () => string | null;
        blueskyQuoteRef: { uri: string } | undefined;
      };
      expect(card.accountListMode()).toBe('favourited_by');
      expect(card.blueskyQuoteRef?.uri).toBe(uri);
    });
  });

  /**
   * The controls Bluesky gives a post's author, and what other readers see of
   * them: limited replies, quoting turned off, pins, hidden replies, quotes.
   */
  describe('Bluesky author controls', () => {
    const ME = 'did:plc:me';
    const MINE = `at://${ME}/app.bsky.feed.post/root`;

    function linkBluesky(): void {
      TestBed.inject(BlueskySession).session.set({
        service: 'https://bsky.social',
        handle: 'me.bsky.social',
        did: ME,
        accessJwt: 'a',
        refreshJwt: 'r',
      });
    }

    function bskyStatus(uri: string, author: string, ref: Record<string, unknown> = {}) {
      const account = makeAccount(`bsky:${author}`);
      return makeStatus({
        id: `bsky:${uri}`,
        provider: 'bluesky',
        account,
        providerRef: {
          uri,
          cid: 'c',
          likeUri: null,
          repostUri: null,
          replyRoot: { uri, cid: 'c' },
          replyParentUri: null,
          externalUri: null,
          ...ref,
        },
      });
    }

    it('requires the Bluesky account for network actions and keeps sharing available', () => {
      const f = setUp({
        ...bskyStatus('at://did:plc:x/app.bsky.feed.post/1', 'did:plc:x'),
        url: 'https://bsky.app/profile/x/post/1',
      });
      const card = f.componentInstance;
      const actions = TestBed.inject(StatusActions);
      const like = vi.spyOn(actions, 'toggleFavourite');
      const boost = vi.spyOn(actions, 'toggleReblog');
      expect(f.nativeElement.querySelector('a[href^="/login/bluesky"]')).toBeTruthy();
      card.toggleFavourite(new Event('click'));
      card.toggleReblog(new Event('click'));
      card.toggleReply(new Event('click'));
      f.detectChanges();
      expect(like).not.toHaveBeenCalled();
      expect(boost).not.toHaveBeenCalled();
      expect(f.nativeElement.querySelector('app-bsky-reply')).toBeNull();
      expect(card.hasRepostControl()).toBe(true);
      linkBluesky();
      f.detectChanges();
      expect(card.caps).toEqual({ reply: true, favourite: true, reblog: true });
      card.toggleReply(new Event('click'));
      f.detectChanges();
      expect(f.nativeElement.querySelector('app-bsky-reply')).toBeTruthy();
      TestBed.inject(BlueskySession).session.set(null);
      f.detectChanges();
      expect(f.nativeElement.querySelector('app-bsky-reply')).toBeNull();
      linkBluesky();
      f.detectChanges();
      expect(f.nativeElement.querySelector('app-bsky-reply')).toBeNull();
    });

    it('drops an optimistic like and ignores a late response after switching Bluesky accounts', () => {
      linkBluesky();
      const pending = new Subject<Status>();
      vi.spyOn(TestBed.inject(StatusActions), 'toggleFavourite').mockReturnValue(pending);
      const post = bskyStatus('at://did:plc:x/app.bsky.feed.post/1', 'did:plc:x');
      const f = setUp(post);
      const card = f.componentInstance;
      const changed = vi.fn();
      card.changed.subscribe(changed);
      card.toggleFavourite(fakeEvent());
      expect(card.display.favourited).toBe(true);
      const session = TestBed.inject(BlueskySession).session;
      session.set({ ...session()!, did: 'did:plc:other' });
      expect(card.display.favourited).toBe(false);
      pending.next({ ...post, favourited: true });
      pending.complete();
      expect(changed).not.toHaveBeenCalled();
    });

    it('disables Reply with the reason when the author limits replies', () => {
      linkBluesky();
      const f = setUp(
        bskyStatus('at://did:plc:x/app.bsky.feed.post/1', 'did:plc:x', { replyDisabled: true }),
      );
      const reply = (f.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
        'button[title="The author limits who can reply to this post"]',
      );
      expect(reply?.disabled).toBe(true);
      f.componentInstance.toggleReply(fakeEvent());
      f.detectChanges();
      expect(f.nativeElement.querySelector('app-bsky-reply')).toBeNull();
    });

    it('leaves Quote out of the repost dialog when the author turned quoting off', () => {
      linkBluesky();
      const open = setUp(bskyStatus('at://did:plc:x/app.bsky.feed.post/1', 'did:plc:x'));
      const closed = setUp(
        bskyStatus('at://did:plc:x/app.bsky.feed.post/2', 'did:plc:x', { quoteDisabled: true }),
      );
      const options = (f: ComponentFixture<StatusCard>) =>
        (
          f.componentInstance as unknown as { repostOptions: () => { quote: boolean } | null }
        ).repostOptions();
      expect(options(open)?.quote).toBe(true);
      expect(options(closed)?.quote).toBe(false);
    });

    it('treats a post by the linked Bluesky account as the viewer’s own, and pins it', () => {
      linkBluesky();
      const setPinnedPost = vi.fn(() => of({ uri: 'p', cid: 'p' }));
      Object.assign(TestBed.inject(BlueskyApi), { setPinnedPost });
      const f = setUp(bskyStatus(MINE, ME));
      const changed: Status[] = [];
      f.componentInstance.changed.subscribe((s: Status) => changed.push(s));

      const pin = (f.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
        'button[title="Pin"]',
      )!;
      pin.click();

      expect(setPinnedPost).toHaveBeenCalledWith({ uri: MINE, cid: 'c' });
      expect(changed[0]?.pinned).toBe(true);
      openTools(f);
      expect((f.nativeElement as HTMLElement).textContent).toContain('Reply and quote controls');
    });

    it('offers hiding a reply in the viewer’s own thread', async () => {
      linkBluesky();
      const setReplyHidden = vi.fn().mockResolvedValue(undefined);
      Object.assign(TestBed.inject(BlueskyPostControls), { setReplyHidden });
      const reply = 'at://did:plc:x/app.bsky.feed.post/r';
      const f = setUp(
        bskyStatus(reply, 'did:plc:x', {
          replyRoot: { uri: MINE, cid: 'c' },
          replyParentUri: MINE,
        }),
      );
      openTools(f);
      const el = f.nativeElement as HTMLElement;
      const hide = [...el.querySelectorAll('button')].find((b) =>
        b.textContent?.includes('Hide this reply in my thread'),
      )!;

      hide.click();
      await f.whenStable();

      expect(setReplyHidden).toHaveBeenCalledWith(MINE, reply, true);
    });

    it('offers show more and less like this for a feed that asks for it', () => {
      linkBluesky();
      const sendFeedback = vi.fn(() => of({}));
      Object.assign(TestBed.inject(BlueskyFeeds), { sendFeedback });
      const uri = 'at://did:plc:x/app.bsky.feed.post/1';
      const feedback = { generatorDid: 'did:web:cats.example', feedContext: 'ctx' };
      const f = setUp(bskyStatus(uri, 'did:plc:x', { feedFeedback: feedback }));
      openTools(f);
      const el = f.nativeElement as HTMLElement;
      const less = [...el.querySelectorAll('button')].find((b) =>
        b.textContent?.includes('Show less like this'),
      )!;

      less.click();
      f.detectChanges();

      expect(sendFeedback).toHaveBeenCalledWith(feedback, uri, false);
      openTools(f);
      expect(el.textContent).toContain('The feed will show less like this');
      const plain = setUp(bskyStatus('at://did:plc:x/app.bsky.feed.post/2', 'did:plc:x'));
      openTools(plain);
      expect((plain.nativeElement as HTMLElement).textContent).not.toContain('Show more like this');
    });

    it('mutes notifications from a Bluesky thread by its root', async () => {
      linkBluesky();
      const setThreadMuted = vi.fn().mockResolvedValue(undefined);
      Object.assign(TestBed.inject(BlueskyModeration), { setThreadMuted });
      const root = 'at://did:plc:x/app.bsky.feed.post/root';
      const f = setUp(
        bskyStatus('at://did:plc:x/app.bsky.feed.post/r', 'did:plc:x', {
          replyRoot: { uri: root, cid: 'c' },
          replyParentUri: root,
        }),
      );
      openTools(f);
      const el = f.nativeElement as HTMLElement;
      const mute = [...el.querySelectorAll('button')].find((b) =>
        b.textContent?.includes('Mute notifications from this thread'),
      )!;

      mute.click();
      await new Promise((r) => setTimeout(r, 0));
      f.detectChanges();

      expect(setThreadMuted).toHaveBeenCalledWith(root, true);
      openTools(f);
      expect(el.textContent).toContain('Unmute notifications from this thread');
    });

    it('shows how often a Bluesky post was quoted, after its own ❝', () => {
      linkBluesky();
      const status = bskyStatus('at://did:plc:x/app.bsky.feed.post/1', 'did:plc:x');
      const f = setUp({ ...status, quotes_count: 3 });
      const quotes = (f.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
        'button[title="See who quoted this"]',
      )!;

      expect(quotes.textContent).toContain('❝');
      expect(quotes.querySelector('[mbActionCount]')?.textContent).toContain('3');
      quotes.click();
      expect((f.componentInstance as unknown as { quotesOpen: () => boolean }).quotesOpen()).toBe(
        true,
      );
    });
  });

  describe('Anonymous actions answer the tap', () => {
    it('offers a way in when an anonymous reader taps like', () => {
      TestBed.inject(Auth).enterAnonymous();
      const f = setUp(makeStatus({ favourites_count: 3 }));
      const el = f.nativeElement as HTMLElement;

      const like = el.querySelector<HTMLButtonElement>('button[title="Favourites"]');
      expect(like).not.toBeNull();

      like!.click();
      f.detectChanges();

      expect(el.querySelector('app-sign-in-prompt')).not.toBeNull();
    });

    it('sends an anonymous reader from the comment count to the thread', () => {
      TestBed.inject(Auth).enterAnonymous();
      const f = setUp(makeStatus({ replies_count: 2 }));
      const el = f.nativeElement as HTMLElement;

      // A real link, not an inert span: reading replies never needed an account.
      const comments = el.querySelector<HTMLAnchorElement>('a[title="Replies"]');
      expect(comments).not.toBeNull();
      expect(comments!.getAttribute('href')).toBe('/statuses/1');
    });

    it('never dresses a bare count as something tappable', () => {
      TestBed.inject(Auth).enterAnonymous();
      // No url, so there is nothing to share and the boost count is only a number.
      const f = setUp(makeStatus({ reblogs_count: 2, url: null }));
      const el = f.nativeElement as HTMLElement;

      const boosts = el.querySelector('[title="Boosts"]');
      expect(boosts?.tagName).toBe('SPAN');
      expect(boosts?.classList.contains('action-static')).toBe(true);
    });
  });

  /**
   * `[disabled]` was the whole of the feedback, and a disabled icon button looks
   * exactly like an idle one — so a tap that landed and a tap that missed the
   * target produced the same picture. Worse, one flag disabled all five controls
   * at once, so pressing Like made the card look like it was doing five things.
   */
  describe('feedback while an action is in flight', () => {
    function likeButton(f: ComponentFixture<StatusCard>): HTMLButtonElement {
      return (f.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
        '[aria-label="Favourite"]',
      )!;
    }

    it('shows the like as done before the server answers', () => {
      const f = setUp(makeStatus({ id: '7', favourites_count: 4 }));

      likeButton(f).click();
      f.detectChanges();

      const el = f.nativeElement as HTMLElement;
      // The icon flips and the count moves with it: "Liked" beside an unchanged
      // number is its own kind of broken.
      expect(el.querySelector('[aria-label="Undo favourite"]')).not.toBeNull();
      expect(el.textContent).toContain('5');
      httpMock.expectOne((r) => r.url.includes('/favourite'));
    });

    it('marks only the pressed control as working', () => {
      const f = setUp(makeStatus({ id: '8' }));

      likeButton(f).click();
      f.detectChanges();

      const el = f.nativeElement as HTMLElement;
      const working = [...el.querySelectorAll('.action.working')];
      expect(working.length).toBe(1);
      httpMock.expectOne((r) => r.url.includes('/favourite'));
    });

    it('puts the like back when the request fails', () => {
      const f = setUp(makeStatus({ id: '9', favourites_count: 4 }));

      likeButton(f).click();
      httpMock
        .expectOne((r) => r.url.includes('/favourite'))
        .flush(null, { status: 500, statusText: 'Server Error' });
      f.detectChanges();

      const el = f.nativeElement as HTMLElement;
      expect(el.querySelector('[aria-label="Favourite"]')).not.toBeNull();
      expect(el.querySelector('.action.working')).toBeNull();
      expect(el.textContent).toContain('4');
    });
  });

  /**
   * Reported as "clicking replies just pops me to the top of the page".
   *
   * `[href]` bound to a null `display.url` renders `href=""`, and an empty href
   * is not an inert link — it points at the current page, so clicking it
   * reloads the route and dumps the reader back at the top of the feed. A
   * foreign post without a url (a Bluesky post whose adapter had none) put one
   * of these in the action row right beside the reply count.
   */
  it.each([0, 2])('opens the mini composer from the signed-in reply count (%s)', (count) => {
    TestBed.inject(Auth).setToken('reader');
    const fixture = setUp(makeStatus({ replies_count: count }));
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('a[title="Replies"]')).toBeNull();
    const reply = el.querySelector<HTMLButtonElement>('button[title="Reply"]')!;
    expect(reply.textContent).toContain(String(count));
    reply.click();
    fixture.detectChanges();
    expect(el.querySelector('app-compose')).not.toBeNull();
  });

  it('never renders a link that navigates to the current page', () => {
    const f = setUp(makeStatus({ id: 'bsky:1', provider: 'bluesky', url: null }));
    const el = f.nativeElement as HTMLElement;

    for (const anchor of el.querySelectorAll('a')) {
      expect(anchor.getAttribute('href')).not.toBe('');
    }
  });

  it('still offers the original when the post has one', () => {
    const f = setUp(makeStatus({ id: 'bsky:2', provider: 'bluesky', url: 'https://bsky.app/p/2' }));

    const link = (f.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>(
      '.open-original',
    );
    expect(link?.getAttribute('href')).toBe('https://bsky.app/p/2');
  });

  it('links the booster to their profile', () => {
    // "John Doe boosted this" was bare text, so muting their boosts — or just
    // finding out who they are — meant searching the name by hand.
    const booster = makeAccount('99');
    booster.display_name = 'John Doe';
    booster.acct = 'john@social.example';
    const f = setUp(makeStatus({ account: booster, reblog: makeStatus({ id: '5' }) }));
    const el = f.nativeElement as HTMLElement;

    const link = el.querySelector<HTMLAnchorElement>('.boost-by');
    expect(link?.textContent?.trim()).toBe('John Doe');
    expect(link?.getAttribute('href')).toContain('99');
  });

  it('opens the share-elsewhere dialog from the Anonymous boost button', async () => {
    TestBed.inject(Auth).enterAnonymous();
    const f = setUp(makeStatus({ url: 'https://social.example/@alice/1' }));
    const share = (f.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '[aria-label="Share elsewhere"]',
    )!;

    share.click();
    f.detectChanges();

    await waitForShare(f);
    expect((f.nativeElement as HTMLElement).querySelector('app-share-dialog')).not.toBeNull();
    expect((f.nativeElement as HTMLElement).textContent).toContain('Share elsewhere');
  });

  describe('repost dialog', () => {
    const mastodonPost = () => makeStatus({ url: 'https://social.example/@alice/1' });
    function trigger(f: ComponentFixture<StatusCard>): HTMLButtonElement {
      return (f.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
        'button[aria-label="Boost, quote or share"]',
      )!;
    }
    function choices(f: ComponentFixture<StatusCard>): HTMLButtonElement[] {
      return [
        ...(f.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
          'app-share-dialog .choice',
        ),
      ];
    }
    async function open(f: ComponentFixture<StatusCard>): Promise<void> {
      trigger(f).click();
      await waitForShare(f);
    }

    it('puts one 🔁 on a Mastodon post, which opens a dialog rather than boosting', async () => {
      const f = setUp(mastodonPost());
      const element = f.nativeElement as HTMLElement;
      expect(trigger(f).getAttribute('aria-haspopup')).toBe('dialog');
      // Quote moved into the dialog; there is no separate ❝ button any more.
      expect(element.querySelector('button[title="Quote"]')).toBeNull();

      await open(f);
      httpMock.expectNone('/api/v1/statuses/1/reblog');
      expect(choices(f).map((c) => c.querySelector('strong')?.textContent?.trim())).toEqual([
        'Boost',
        'Quote',
        'Cross-platform boost…',
      ]);
    });

    it('boosts from the dialog through the ordinary boost path, then closes it', async () => {
      const f = setUp(mastodonPost());
      await open(f);
      choices(f)[0].click();
      f.detectChanges();
      httpMock.expectOne('/api/v1/statuses/1/reblog').flush(makeStatus({ reblogged: true }));
      f.detectChanges();
      expect((f.nativeElement as HTMLElement).querySelector('app-share-dialog')).toBeNull();
    });

    it('offers Undo first when already boosted, and undoes through the same path', async () => {
      const f = setUp(makeStatus({ url: 'https://social.example/@alice/1', reblogged: true }));
      await open(f);
      expect(choices(f)[0].querySelector('strong')?.textContent?.trim()).toBe('Undo boost');
      choices(f)[0].click();
      f.detectChanges();
      httpMock.expectOne('/api/v1/statuses/1/unreblog').flush(makeStatus({ reblogged: false }));
    });

    it('hands Quote to the existing quote dialog', async () => {
      const f = setUp(mastodonPost());
      await open(f);
      choices(f)[1].click();
      f.detectChanges();
      const element = f.nativeElement as HTMLElement;
      expect(element.querySelector('app-share-dialog')).toBeNull();
      expect(element.querySelector('app-quote-dialog')).not.toBeNull();
    });

    it('opens the dialog from the b shortcut instead of boosting in one key', () => {
      const f = setUp(mastodonPost());
      const element = f.nativeElement as HTMLElement;
      element
        .querySelector('article')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'b', bubbles: true }));
      f.detectChanges();
      httpMock.expectNone('/api/v1/statuses/1/reblog');
      expect(choices(f)).toHaveLength(3);
    });

    it('opens a cross-platform share in its own composer dialog, never the reply box', () => {
      const f = setUp(mastodonPost());
      (
        f.componentInstance as unknown as {
          onShareCompose: (request: { target: string; text: string }) => void;
        }
      ).onShareCompose({ target: 'bsky', text: 'From @alice: hello' });
      f.detectChanges();
      const element = f.nativeElement as HTMLElement;
      expect(element.querySelector('app-share-compose-dialog')).not.toBeNull();
      expect(element.querySelector('.inline-compose')).toBeNull();
      expect(element.querySelector('app-share-compose-dialog h2')?.textContent).toContain(
        'Share to Bluesky',
      );
    });

    it('keeps the q shortcut going straight to a quote', () => {
      const f = setUp(mastodonPost());
      const element = f.nativeElement as HTMLElement;
      element
        .querySelector('article')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'q', bubbles: true }));
      f.detectChanges();
      expect(element.querySelector('app-share-dialog')).toBeNull();
      expect(element.querySelector('app-compose')).not.toBeNull();
    });
  });

  it('loads public edit history from the post server in Anonymous', async () => {
    TestBed.inject(Auth).enterAnonymous('https://home.example');
    const f = setUp(
      makeStatus({
        id: 'anonymous-mastodon:social.example:100',
        provider: 'anonymous-mastodon',
        edited_at: '2026-01-01T00:00:00.000Z',
        providerRef: {
          server: 'https://social.example',
          statusId: '100',
          accountId: '7',
        },
      }),
    );

    (f.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('[title="Edit history"]')!
      .click();
    f.detectChanges();

    await vi.waitFor(() => {
      f.detectChanges();
      expect(f.nativeElement.querySelector('app-history-dialog')).not.toBeNull();
    });
    const req = httpMock.expectOne('https://social.example/api/v1/statuses/100/history');
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
  });

  it('does not send a foreign private-follow post id to the signed-in home server', () => {
    TestBed.inject(Server).setBaseUrl('https://home.example');
    const fixture = setUp(
      makeStatus({
        id: 'anonymous-mastodon:other.example:100',
        provider: 'anonymous-mastodon',
        privateFollow: true,
        providerRef: { server: 'https://other.example', statusId: '100', accountId: '7' },
      }),
    );
    fixture.componentInstance.toggleFavourite(fakeEvent());
    fixture.componentInstance.toggleReblog(fakeEvent());
    httpMock.expectNone((r) => r.method !== 'GET');
    const card = fixture.componentInstance as unknown as { caps: { reply: boolean } };
    expect(card.caps.reply).toBe(false);
  });

  it('does not send other-server timeline actions to the home server and keeps bookmarks local', () => {
    TestBed.inject(Server).setBaseUrl('https://home.example');
    const fixture = setUp(
      makeStatus({
        id: 'anonymous-mastodon:foobar.social:100',
        provider: 'anonymous-mastodon',
        providerRef: { server: 'https://foobar.social', statusId: '100', accountId: '7' },
      }),
    );
    fixture.componentInstance.toggleFavourite(fakeEvent());
    fixture.componentInstance.toggleReblog(fakeEvent());
    fixture.componentInstance.toggleBookmark(fakeEvent());
    httpMock.expectNone((request) => request.method !== 'GET');
    const card = fixture.componentInstance as unknown as {
      caps: { reply: boolean };
      bookmarkActive(): boolean;
    };
    expect(card.caps.reply).toBe(false);
    expect(card.bookmarkActive()).toBe(true);
  });

  it('links Anonymous Mastodon avatars and posts to public in-app routes', () => {
    TestBed.inject(Auth).enterAnonymous('https://home.example');
    const fixture = setUp(
      makeStatus({
        id: 'anonymous-mastodon:social.example:100',
        provider: 'anonymous-mastodon',
        url: 'https://social.example/@user1/100',
        account: { ...makeAccount('7'), url: 'https://social.example/@user1' },
        providerRef: {
          server: 'https://social.example',
          statusId: '100',
          accountId: '7',
        },
      }),
    );
    const element = fixture.nativeElement as HTMLElement;
    const accountSegment = element
      .querySelector<HTMLAnchorElement>('a.avatar-link')!
      .getAttribute('href')!
      .split('/')
      .at(-1)!;
    const statusSegment = element
      .querySelector<HTMLAnchorElement>('a.post-time')!
      .getAttribute('href')!
      .split('/')
      .at(-1)!;

    expect(parseAnonymousAccountRouteRef(decodeURIComponent(accountSegment))).toEqual({
      server: 'https://social.example',
      id: '7',
      originalUrl: 'https://social.example/@user1',
    });
    expect(parseAnonymousStatusRouteRef(decodeURIComponent(statusSegment))).toEqual({
      server: 'https://social.example',
      id: '100',
      originalUrl: 'https://social.example/@user1/100',
    });
  });

  // ---------------------------------------------------------------- action errors

  it('updates Korean boost counts when the dictionary changes and preserves English terminology', () => {
    const f = setUp(makeStatus({ reblogs_count: 7 }));
    const cmp = f.componentInstance as any;
    const transloco = TestBed.inject(TranslocoService);
    const availableLangs = transloco.getAvailableLangs();
    expect(cmp.countWords().boosts).toBe(cmp.words().boosts);
    transloco.setAvailableLangs(['en', 'ko']);
    try {
      transloco.setTranslation(korean, 'ko');
      transloco.setActiveLang('ko');
      f.detectChanges();
      expect(cmp.countWords().boosts).toBe('부스트');
      expect(cmp.countWords().BoostedBy).toBe('부스트');
      expect((f.nativeElement as HTMLElement).textContent).toContain('부스트: 7');
      transloco.setActiveLang('en');
      expect(cmp.countWords().boosts).toBe(cmp.words().boosts);
    } finally {
      transloco.setActiveLang('en');
      transloco.setAvailableLangs(availableLangs);
    }
  });

  it('renders a Korean action failure without injecting an English verb', () => {
    const f = setUp(makeStatus({ id: '5' }));
    const transloco = TestBed.inject(TranslocoService);
    const availableLangs = transloco.getAvailableLangs();
    transloco.setAvailableLangs(['en', 'ko']);
    try {
      transloco.setTranslation(korean, 'ko');
      transloco.setActiveLang('ko');
      f.componentInstance.toggleFavourite(fakeEvent());
      httpMock.expectOne('/api/v1/statuses/5/favourite').flush('failed', {
        status: 500,
        statusText: 'Server Error',
      });
      f.detectChanges();
      expect(
        (f.nativeElement as HTMLElement).querySelector('.action-error')?.textContent,
      ).toContain('좋아요 작업을 완료할 수 없습니다');
      transloco.setActiveLang('en');
    } finally {
      transloco.setActiveLang('en');
      transloco.setAvailableLangs(availableLangs);
    }
  });

  it('rolls back a native like and explains how to renew an old read-only login', () => {
    const f = setUp(makeStatus({ id: '5', favourited: false }));
    f.componentInstance.toggleFavourite(fakeEvent());
    httpMock.expectOne('/api/v1/statuses/5/favourite').flush(
      { code: 'native_reauthorization_required' },
      {
        status: 403,
        statusText: 'Forbidden',
      },
    );
    f.detectChanges();
    expect((f.componentInstance as any).optimistic()).toBeNull();
    expect((f.nativeElement as HTMLElement).querySelector('.action-error')?.textContent).toContain(
      'Full access',
    );
  });

  it('a failed favourite surfaces an error instead of failing silently', () => {
    const bsky = makeStatus({
      id: 'bsky:at://did:plc:x/app.bsky.feed.post/1',
      provider: 'bluesky',
      providerRef: {
        uri: 'at://did:plc:x/app.bsky.feed.post/1',
        cid: 'c1',
        likeUri: null,
        repostUri: null,
        replyRoot: { uri: 'at://did:plc:x/app.bsky.feed.post/1', cid: 'c1' },
        replyParentUri: null,
        externalUri: null,
      },
    });
    // A linked account may still be rejected by the PDS.
    TestBed.inject(BlueskySession).session.set({
      service: 'https://bsky.social',
      handle: 'me.test',
      did: 'did:plc:me',
      accessJwt: 'a',
      refreshJwt: 'r',
    });
    vi.spyOn(TestBed.inject(BlueskyApi), 'like').mockReturnValue(
      throwError(() => new Error('Expired session')),
    );
    const f = setUp(bsky);
    const cmp = f.componentInstance as any;

    cmp.toggleFavourite(fakeEvent());

    expect(cmp.actionBusy()).toBe(false);
    expect(cmp.actionError()).toContain('Re-link in Settings');
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('.action-error')).not.toBeNull();
  });

  it('a successful favourite clears busy state and emits changed', () => {
    const f = setUp(makeStatus({ id: '5' }));
    const cmp = f.componentInstance as any;
    const changed: Status[] = [];
    f.componentInstance.changed.subscribe((s: Status) => changed.push(s));

    cmp.toggleFavourite(fakeEvent());
    expect(cmp.actionBusy()).toBe(true);
    httpMock
      .expectOne('/api/v1/statuses/5/favourite')
      .flush(makeStatus({ id: '5', favourited: true }));

    expect(cmp.actionBusy()).toBe(false);
    expect(cmp.actionError()).toBeNull();
    expect(changed[0]?.favourited).toBe(true);
  });

  // ---------------------------------------------------------------- POSSE

  /** A connected Hugo blog with interaction recording switched on. */
  function enablePosse(): void {
    TestBed.inject(HugoSettings).connect('tok', {
      owner: 'mistersql',
      repo: 'my-blog',
      branch: 'main',
      contentPath: 'content/posts',
      siteUrl: null,
      posse: true,
    });
  }

  it('issues exactly the same request whether or not POSSE is on', () => {
    // The safety property of the whole feature: recording is additive, and a
    // POSSE bug must never make a working like look broken.
    enablePosse();
    const f = setUp(makeStatus({ id: '5', url: 'https://m.social/@u/5' }));

    (f.componentInstance as any).toggleFavourite(fakeEvent());

    httpMock
      .expectOne('/api/v1/statuses/5/favourite')
      .flush(makeStatus({ id: '5', favourited: true }));
    httpMock.verify();
    expect((f.componentInstance as any).actionError()).toBeNull();
  });

  it('records a like to the queue when POSSE is on', () => {
    enablePosse();
    const f = setUp(makeStatus({ id: '5', url: 'https://m.social/@u/5' }));

    (f.componentInstance as any).toggleFavourite(fakeEvent());
    httpMock
      .expectOne('/api/v1/statuses/5/favourite')
      .flush(makeStatus({ id: '5', url: 'https://m.social/@u/5', favourited: true }));

    const queue = TestBed.inject(PosseQueue);
    expect(queue.count()).toBe(1);
    expect(queue.entries()[0]).toMatchObject({
      kind: 'like',
      targetUrl: 'https://m.social/@u/5',
    });
  });

  it('records nothing at all when POSSE is off', () => {
    const f = setUp(makeStatus({ id: '5', url: 'https://m.social/@u/5' }));

    (f.componentInstance as any).toggleFavourite(fakeEvent());
    httpMock
      .expectOne('/api/v1/statuses/5/favourite')
      .flush(makeStatus({ id: '5', favourited: true }));

    expect(TestBed.inject(PosseQueue).count()).toBe(0);
  });

  it('un-liking removes a record that has not been published yet', () => {
    enablePosse();
    const f = setUp(makeStatus({ id: '5', url: 'https://m.social/@u/5', favourited: true }));

    (f.componentInstance as any).toggleFavourite(fakeEvent());
    httpMock
      .expectOne('/api/v1/statuses/5/unfavourite')
      .flush(makeStatus({ id: '5', url: 'https://m.social/@u/5', favourited: false }));

    // Liking and immediately un-liking leaves nothing behind.
    expect(TestBed.inject(PosseQueue).count()).toBe(0);
  });

  it('records nothing when a like fails', () => {
    enablePosse();
    const f = setUp(makeStatus({ id: '5', url: 'https://m.social/@u/5' }));

    (f.componentInstance as any).toggleFavourite(fakeEvent());
    httpMock
      .expectOne('/api/v1/statuses/5/favourite')
      .flush({}, { status: 500, statusText: 'Server Error' });

    // Only the success path records: a like that did not happen is not a like.
    expect(TestBed.inject(PosseQueue).count()).toBe(0);
  });

  // ------------------------------------------------- POSSE-only (RSS, Twitter)

  function rssStatus() {
    return makeStatus({
      id: 'rss:https://blog.example/feed.xml::1',
      url: 'https://blog.example/posts/hello/',
      provider: 'rss',
    } as Partial<Status>);
  }

  it('offers a record-only like, and the blog as a share destination, on an RSS item', async () => {
    enablePosse();
    const f = setUp(rssStatus());
    const element = f.nativeElement as HTMLElement;

    const titles = [...element.querySelectorAll<HTMLButtonElement>('button.action')].map((b) =>
      b.getAttribute('title'),
    );
    expect(titles.some((t) => t?.includes('Record a like'))).toBe(true);

    element.querySelector<HTMLButtonElement>('button[aria-label="Share this article"]')!.click();
    f.detectChanges();
    await waitForShare(f);
    const destinations = [
      ...element.querySelectorAll<HTMLButtonElement>('app-share-dialog .destination'),
    ].map((b) => b.textContent?.trim());
    expect(destinations).toContain('My blog');
  });

  it('shows exactly one recycle symbol on an RSS item', () => {
    // With POSSE on, a feed item once grew *two* 🔁 buttons — one to share, one
    // to record a boost on your own blog — and nothing said which was which.
    enablePosse();
    const f = setUp(rssStatus());
    const recycles = [
      ...(f.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('button.action'),
    ].filter((button) => button.textContent?.includes('🔁'));
    expect(recycles.length).toBe(1);
  });

  it('goes straight to the share destinations on an RSS item, with no page 1', async () => {
    // Boost and quote are both impossible on a feed item, so page 1 would hold
    // only "Cross-platform…": an extra click between the reader and the
    // destinations they already asked for.
    enablePosse();
    const f = setUp(rssStatus());
    const element = f.nativeElement as HTMLElement;

    const button = element.querySelector<HTMLButtonElement>(
      'button[aria-label="Share this article"]',
    )!;
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    button.click();
    f.detectChanges();

    await waitForShare(f);
    expect(element.querySelector('app-share-dialog .choices')).toBeNull();
    expect(element.querySelector('app-share-dialog .destinations')).not.toBeNull();
  });

  it('records an RSS like without making any request at all', () => {
    enablePosse();
    const f = setUp(rssStatus());

    (f.componentInstance as any).togglePosseOnly('like', fakeEvent());

    // There is no endpoint to call for a feed item — pretending otherwise is
    // exactly what PROVIDER_CAPS.rss correctly refuses.
    httpMock.verify();
    const queue = TestBed.inject(PosseQueue);
    expect(queue.count()).toBe(1);
    expect(queue.entries()[0]).toMatchObject({
      kind: 'like',
      targetUrl: 'https://blog.example/posts/hello/',
      provider: 'rss',
    });
  });

  it('un-records an RSS like, since the queue is the only state there is', () => {
    enablePosse();
    const f = setUp(rssStatus());
    const cmp = f.componentInstance as any;

    cmp.togglePosseOnly('like', fakeEvent());
    expect(cmp.posseQueued('like')).toBe(true);
    cmp.togglePosseOnly('like', fakeEvent());

    expect(cmp.posseQueued('like')).toBe(false);
    expect(TestBed.inject(PosseQueue).count()).toBe(0);
  });

  it('shows no record-only buttons when POSSE is off', () => {
    const f = setUp(rssStatus());

    // A button that records nowhere is a button that does nothing.
    const titles = [
      ...(f.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button.action'),
    ].map((b) => b.getAttribute('title'));
    expect(titles.some((t) => t?.includes('Record a'))).toBe(false);
  });

  it('never offers record-only buttons on the reader’s own content', () => {
    enablePosse();
    const f = setUp(
      makeStatus({
        id: 'blog:hugo:mine',
        url: 'https://mistersql.github.io/mistersql/posts/mine/',
        provider: 'blog',
      } as Partial<Status>),
    );

    // Recording that you liked your own writing is not worth a commit.
    expect((f.componentInstance as any).posseOnly()).toBe(false);
  });

  // ---------------------------------------------------------------- display / boostedBy

  it('display returns the status itself when it is not a reblog', () => {
    const s = makeStatus({ id: '42' });
    const f = setUp(s);
    expect(f.componentInstance.display.id).toBe('42');
  });

  it('display unwraps the reblog when the status is a boost', () => {
    const original = makeStatus({ id: 'orig' });
    const boost = makeStatus({ id: 'boost', reblog: original });
    const f = setUp(boost);
    expect(f.componentInstance.display.id).toBe('orig');
  });

  it('boostedBy returns null for a plain status', () => {
    const f = setUp(makeStatus());
    expect(f.componentInstance.boostedBy).toBeNull();
  });

  it('boostedBy returns the booster display_name for a reblog', () => {
    const booster = makeAccount('2');
    booster.display_name = 'Booster McBoostface';
    const boost = makeStatus({ account: booster, reblog: makeStatus({ id: 'orig' }) });
    const f = setUp(boost);
    expect(f.componentInstance.boostedBy).toBe('Booster McBoostface');
  });

  // ---------------------------------------------------------------- openReport / onReported

  it('openReport: sets showReport and calls stopPropagation', () => {
    const f = setUp();
    const ev = fakeEvent();
    f.componentInstance.openReport(ev);
    expect(internals(f).showReport()).toBe(true);
    expect((ev.stopPropagation as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(1);
  });

  it('onReported: hides the report dialog and marks the status as reported', () => {
    const f = setUp();
    f.componentInstance.openReport(fakeEvent());
    f.componentInstance.onReported();
    expect(internals(f).showReport()).toBe(false);
    expect(internals(f).reported()).toBe(true);
  });

  // ---------------------------------------------------------------- startEdit / cancelEdit

  it('Bluesky edit checks fresh engagement and only replaces after user override', async () => {
    seedBskySession({
      service: 'https://bsky.social',
      handle: 'me.bsky.social',
      did: 'did:plc:me',
      accessJwt: 'access',
      refreshJwt: 'refresh',
    });
    const uri = 'at://did:plc:me/app.bsky.feed.post/old';
    const f = setUp(
      makeStatus({ provider: 'bluesky', id: `bsky:${uri}`, providerRef: { uri, cid: 'cid' } }),
    );
    const api = TestBed.inject(BlueskyApi);
    const post = {
      uri,
      cid: 'cid',
      author: { did: 'did:plc:me', handle: 'me.bsky.social' },
      record: { $type: 'app.bsky.feed.post', text: 'original', createdAt: '2026-01-01' },
      replyCount: 3,
      repostCount: 4,
      likeCount: 5,
      quoteCount: 2,
      indexedAt: '2026-01-01',
    };
    const getPosts = vi.spyOn(api, 'getPosts').mockReturnValue(of({ posts: [post] }));
    const request = vi.spyOn(api, 'request').mockReturnValue(of({}));
    const confirm = vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(false);
    const deleted = vi.fn();
    f.componentInstance.deleted.subscribe(deleted);
    f.componentInstance.startEdit(fakeEvent());
    expect(internals(f).editText()).toBe('original');
    internals(f).editText.set('replacement');
    f.componentInstance.saveEdit();
    await vi.waitFor(() => expect(confirm).toHaveBeenCalled());
    expect(confirm.mock.calls[0][0]).toContain('3 replies, 4 reposts, 5 likes and 2 quotes');
    expect(request).not.toHaveBeenCalled();
    expect(internals(f).editing()).toBe(true);
    confirm.mockResolvedValue(true);
    f.componentInstance.saveEdit();
    await vi.waitFor(() => expect(deleted).toHaveBeenCalled());
    expect(getPosts).toHaveBeenCalledTimes(3);
    expect(request.mock.calls[0][0]).toBe('com.atproto.repo.applyWrites');
    expect(internals(f).editing()).toBe(false);
    httpMock.expectNone((r) => r.url.includes('/api/v1/statuses/'));
  });

  it('Bluesky edit retains text and makes no write if engagement cannot be checked', async () => {
    seedBskySession({
      service: 'https://bsky.social',
      handle: 'me.bsky.social',
      did: 'did:plc:me',
      accessJwt: 'access',
      refreshJwt: 'refresh',
    });
    const uri = 'at://did:plc:me/app.bsky.feed.post/old';
    const f = setUp(makeStatus({ provider: 'bluesky', providerRef: { uri, cid: 'cid' } }));
    const api = TestBed.inject(BlueskyApi);
    const getPosts = vi.spyOn(api, 'getPosts').mockReturnValue(
      of({
        posts: [
          {
            uri,
            cid: 'cid',
            author: { did: 'did:plc:me', handle: 'me.bsky.social' },
            record: { $type: 'app.bsky.feed.post', text: 'original', createdAt: '2026-01-01' },
            indexedAt: '2026-01-01',
          },
        ],
      }),
    );
    const request = vi.spyOn(api, 'request');
    f.componentInstance.startEdit(fakeEvent());
    internals(f).editText.set('replacement');
    getPosts.mockReturnValue(throwError(() => new Error('offline')));
    f.componentInstance.saveEdit();
    await vi.waitFor(() => expect(internals(f).saving()).toBe(false));
    expect(internals(f).editing()).toBe(true);
    expect(internals(f).editText()).toBe('replacement');
    expect(request).not.toHaveBeenCalled();
  });

  /** Open the full Mastodon editor and answer its source request. */
  function openEditor(f: ComponentFixture<StatusCard>, text = 'old', spoiler = '') {
    f.componentInstance.startEdit(fakeEvent());
    f.detectChanges();
    httpMock.expectOne('/api/v1/statuses/1/source').flush({ id: '1', text, spoiler_text: spoiler });
    f.detectChanges();
    const dialog = f.debugElement.query(By.directive(StatusEditDialog));
    return dialog.componentInstance as unknown as {
      text: WritableSignal<string>;
      spoilerText: WritableSignal<string>;
      canSave: Signal<boolean>;
      saving: Signal<boolean>;
      error: Signal<string>;
      save(): void;
      closed: { emit(): void };
    };
  }

  it('startEdit: fetches status source and opens the edit field', () => {
    const f = setUp();
    const editor = openEditor(f, 'original text', 'a warning');

    expect(editor.text()).toBe('original text');
    expect(editor.spoilerText()).toBe('a warning');
    expect(f.nativeElement.textContent).toContain('Edit post');
  });

  it('cancelEdit: closes the edit field', () => {
    const f = setUp();
    const editor = openEditor(f, 'x');

    editor.closed.emit();
    f.detectChanges();
    expect(f.debugElement.query(By.directive(StatusEditDialog))).toBeNull();
  });

  // ---------------------------------------------------------------- saveEdit

  it('saveEdit: PUTs updated text and emits changed with the server response', () => {
    const changed: Status[] = [];
    const f = setUp();
    f.componentInstance.changed.subscribe((s) => changed.push(s));
    const editor = openEditor(f);

    editor.text.set('new content');
    editor.save();

    const req = httpMock.expectOne('/api/v1/statuses/1');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.status).toBe('new content');
    const updated = makeStatus({ id: '1', content: '<p>new content</p>' });
    req.flush(updated);
    f.detectChanges();

    expect(changed).toHaveLength(1);
    expect(changed[0].content).toBe('<p>new content</p>');
    expect(f.debugElement.query(By.directive(StatusEditDialog))).toBeNull();
  });

  it('saveEdit: does nothing when text is blank', () => {
    const f = setUp();
    const editor = openEditor(f, '');

    editor.text.set('   ');
    expect(editor.canSave()).toBe(false);
    editor.save();

    httpMock.expectNone('/api/v1/statuses/1');
  });

  it('saveEdit: retains every image and its alt text through a text edit', () => {
    const media = [
      { ...makeMedia('a'), description: 'A red bird' },
      { ...makeMedia('b'), description: 'Two blue birds' },
    ];
    const f = setUp(makeStatus({ media_attachments: media }));
    const changed = vi.fn();
    f.componentInstance.changed.subscribe(changed);
    const editor = openEditor(f);
    expect(f.nativeElement.querySelectorAll('.media-thumb')).toHaveLength(2);

    editor.text.set('new content');
    editor.save();
    const req = httpMock.expectOne('/api/v1/statuses/1');
    // Both attachments are re-sent; unchanged descriptions are not.
    expect(req.request.body.media_ids).toEqual(['a', 'b']);
    expect(req.request.body.media_attributes).toBeUndefined();
    expect(req.request.body.status).toBe('new content');
    // Model the server retaining only explicitly attached media.
    const updated = makeStatus({
      content: '<p>new content</p>',
      media_attachments: media.filter((item) => req.request.body.media_ids.includes(item.id)),
    });
    req.flush(updated);
    expect(changed).toHaveBeenCalledWith(updated);
    f.componentRef.setInput('status', updated);
    f.detectChanges();
    const images = [...f.nativeElement.querySelectorAll('.media-thumb img')] as HTMLImageElement[];
    expect(images.map((image) => image.alt)).toEqual(['A red bird', 'Two blue birds']);
  });

  it('saveEdit: clears saving flag on HTTP error', () => {
    const f = setUp();
    const editor = openEditor(f, 'x');

    editor.text.set('edited');
    editor.save();

    httpMock
      .expectOne('/api/v1/statuses/1')
      .flush('', { status: 422, statusText: 'Unprocessable' });

    expect(editor.saving()).toBe(false);
    expect(editor.error()).toContain('The edit was not saved.');
  });

  it('keeps the poll through a text edit, since Mastodon deletes a poll an edit leaves out', () => {
    const poll = {
      id: 'p1',
      expires_at: new Date(Date.now() + 3600_000).toISOString(),
      expired: false,
      multiple: false,
      votes_count: 2,
      voters_count: 2,
      options: [
        { title: 'Tea', votes_count: 1 },
        { title: 'Coffee', votes_count: 1 },
      ],
      voted: false,
      own_votes: [],
    };
    const f = setUp(makeStatus({ poll }));
    const editor = openEditor(f, 'Which?');
    httpMock.expectOne('/api/v2/instance').flush({});

    editor.text.set('Which one?');
    editor.save();
    const body = httpMock.expectOne('/api/v1/statuses/1').request.body;
    expect(body.poll.options).toEqual(['Tea', 'Coffee']);
    expect(body.poll.multiple).toBe(false);
    expect(body.poll.expires_in).toBeGreaterThan(3500);
    expect(body.poll.expires_in).toBeLessThanOrEqual(3600);
  });

  // ---------------------------------------------------------------- toggleReply / toggleQuote

  it('opens the inline reply composer compact, with no preview panel', () => {
    // An inline reply sits under the post being replied to. The full composer's
    // preview opens on by default, so the seeded @handle alone used to push a
    // tall duplicate of the post between the reader and the box they are typing
    // in. Compact starts with the preview off; the 👁 button still turns it on.
    const f = setUp(makeStatus({}));
    internals(f).replying.set(true);
    f.detectChanges();

    const element = f.nativeElement as HTMLElement;
    expect(element.querySelector('.inline-compose .compose-compact')).not.toBeNull();
    expect(element.querySelector('.inline-compose .preview')).toBeNull();
  });

  it('keeps inline replies to a direct post private and includes its other recipients', () => {
    const f = setUp(
      makeStatus({
        visibility: 'direct',
        mentions: [
          {
            id: '33',
            acct: 'charlie',
            username: 'charlie',
            url: 'https://example.social/@charlie',
          },
        ],
      }),
    );
    internals(f).replying.set(true);
    f.detectChanges();
    const compose = f.debugElement.query(By.directive(Compose)).componentInstance as Compose;
    expect(compose.lockVisibility()).toBe(true);
    expect(compose.initialVisibility()).toBe('direct');
    expect(compose.initialText()).toContain('@charlie ');
  });

  it('toggleReply: flips replying and collapses any open quote composer', () => {
    const f = setUp();
    internals(f).quoting.set(true);

    f.componentInstance.toggleReply(fakeEvent());

    expect(internals(f).replying()).toBe(true);
    expect(internals(f).quoting()).toBe(false);
  });

  it('toggleReply: a second call collapses the reply composer', () => {
    const f = setUp();
    f.componentInstance.toggleReply(fakeEvent());
    f.componentInstance.toggleReply(fakeEvent());
    expect(internals(f).replying()).toBe(false);
  });

  it('toggleQuote: flips quoting and collapses any open reply composer', () => {
    const f = setUp();
    internals(f).replying.set(true);

    f.componentInstance.toggleQuote(fakeEvent());

    expect(internals(f).quoting()).toBe(true);
    expect(internals(f).replying()).toBe(false);
  });

  it('Quote opens a dialog with the quoted post under the text box, not an inline reply box', () => {
    const f = setUp();
    f.componentInstance.toggleQuote(fakeEvent());
    f.detectChanges();
    const element = f.nativeElement as HTMLElement;

    const dialog = element.querySelector('app-quote-dialog');
    expect(dialog).not.toBeNull();
    expect(dialog!.querySelector('app-compose')).not.toBeNull();
    expect(dialog!.querySelector('app-quote-preview')).not.toBeNull();
    expect(element.querySelector('.inline-compose app-compose')).toBeNull();
  });

  // ---------------------------------------------------------------- onReplied / onQuoted

  it('onReplied: closes the reply composer and emits changed with incremented replies_count', () => {
    const changed: Status[] = [];
    const replied: Status[] = [];
    const f = setUp(makeStatus({ replies_count: 3 }));
    f.componentInstance.changed.subscribe((s) => changed.push(s));
    f.componentInstance.replied.subscribe((s) => replied.push(s));

    internals(f).replying.set(true);
    const replyStatus = makeStatus({ id: '99' });
    f.componentInstance.onReplied(replyStatus);

    expect(internals(f).replying()).toBe(false);
    expect(changed[0].replies_count).toBe(4);
    expect(replied[0].id).toBe('99');
  });

  it('onQuoted: closes the quote composer and emits quoted, never replied', () => {
    const replied: Status[] = [];
    const quoted: Status[] = [];
    const f = setUp();
    f.componentInstance.replied.subscribe((s) => replied.push(s));
    f.componentInstance.quoted.subscribe((s) => quoted.push(s));

    internals(f).quoting.set(true);
    const quotePost = makeStatus({ id: 'qp-1' });
    f.componentInstance.onQuoted(quotePost);

    expect(internals(f).quoting()).toBe(false);
    expect(quoted[0].id).toBe('qp-1');
    expect(replied).toHaveLength(0);
  });

  it('shows a new reply under the post, and keeps it when the post itself updates', () => {
    const f = setUp(makeStatus({ replies_count: 3 }));
    f.componentInstance.onReplied(makeStatus({ id: '99', content: '<p>my answer</p>' }));
    f.detectChanges();
    const own = () => (f.nativeElement as HTMLElement).querySelector('.own-replies');
    expect(own()?.textContent).toContain('my answer');

    f.componentRef.setInput('status', makeStatus({ replies_count: 4 }));
    f.detectChanges();
    expect(own()?.textContent).toContain('my answer');

    f.componentRef.setInput('status', makeStatus({ id: '2' }));
    f.detectChanges();
    expect(own()).toBeNull();
  });

  it('leaves new replies to a container that lists them itself', () => {
    const f = setUp();
    f.componentRef.setInput('showOwnReplies', false);
    f.componentInstance.onReplied(makeStatus({ id: '99' }));
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('.own-replies')).toBeNull();
  });

  // ---------------------------------------------------------------- toggleFavourite

  it('toggleFavourite: POSTs to /favourite when not yet favourited and emits changed', () => {
    const changed: Status[] = [];
    const f = setUp(makeStatus({ id: '5', favourited: false }));
    f.componentInstance.changed.subscribe((s) => changed.push(s));

    f.componentInstance.toggleFavourite(fakeEvent());

    const req = httpMock.expectOne('/api/v1/statuses/5/favourite');
    expect(req.request.method).toBe('POST');
    req.flush(makeStatus({ id: '5', favourited: true }));

    expect(changed[0].favourited).toBe(true);
  });

  it('toggleFavourite: POSTs to /unfavourite when already favourited', () => {
    const f = setUp(makeStatus({ id: '5', favourited: true }));
    f.componentInstance.toggleFavourite(fakeEvent());
    const req = httpMock.expectOne('/api/v1/statuses/5/unfavourite');
    expect(req.request.method).toBe('POST');
    req.flush(makeStatus({ id: '5', favourited: false }));
  });

  // ---------------------------------------------------------------- toggleReblog

  it('toggleReblog: POSTs to /reblog when not yet reblogged', () => {
    const f = setUp(makeStatus({ id: '7', reblogged: false }));
    f.componentInstance.toggleReblog(fakeEvent());
    const req = httpMock.expectOne('/api/v1/statuses/7/reblog');
    expect(req.request.method).toBe('POST');
    req.flush(makeStatus({ id: '7' })); // reblog wrapper
  });

  it('toggleReblog: POSTs to /unreblog when already reblogged', () => {
    const f = setUp(makeStatus({ id: '7', reblogged: true }));
    f.componentInstance.toggleReblog(fakeEvent());
    const req = httpMock.expectOne('/api/v1/statuses/7/unreblog');
    expect(req.request.method).toBe('POST');
    req.flush(makeStatus({ id: '7' }));
  });

  // ---------------------------------------------------------------- toggleBookmark

  it('toggleBookmark: POSTs to /bookmark when not yet bookmarked', () => {
    const f = setUp(makeStatus({ id: '8', bookmarked: false }));
    f.componentInstance.toggleBookmark(fakeEvent());
    const req = httpMock.expectOne('/api/v1/statuses/8/bookmark');
    expect(req.request.method).toBe('POST');
    req.flush(makeStatus({ id: '8' }));
  });

  it('toggleBookmark: POSTs to /unbookmark when already bookmarked', () => {
    const f = setUp(makeStatus({ id: '8', bookmarked: true }));
    f.componentInstance.toggleBookmark(fakeEvent());
    const req = httpMock.expectOne('/api/v1/statuses/8/unbookmark');
    expect(req.request.method).toBe('POST');
    req.flush(makeStatus({ id: '8' }));
  });

  it('toggleBookmark: uses Bluesky private bookmarks for a linked Bluesky post', () => {
    seedBskySession({
      service: 'https://bsky.social',
      handle: 'me.bsky.social',
      did: 'did:plc:me',
      accessJwt: 'access',
      refreshJwt: 'refresh',
    });
    const f = setUp(
      makeStatus({
        id: 'bsky:at://did:plc:them/app.bsky.feed.post/1',
        provider: 'bluesky',
        providerRef: {
          uri: 'at://did:plc:them/app.bsky.feed.post/1',
          cid: 'post-cid',
          likeUri: null,
          repostUri: null,
          replyRoot: { uri: 'at://did:plc:them/app.bsky.feed.post/1', cid: 'post-cid' },
          replyParentUri: null,
          externalUri: null,
        },
      }),
    );
    const changed = vi.fn();
    f.componentInstance.changed.subscribe(changed);
    f.componentInstance.toggleBookmark(fakeEvent());

    const req = httpMock.expectOne('https://bsky.social/xrpc/app.bsky.bookmark.createBookmark');
    expect(req.request.body).toEqual({
      uri: 'at://did:plc:them/app.bsky.feed.post/1',
      cid: 'post-cid',
    });
    req.flush({});
    expect(changed).toHaveBeenCalledWith(expect.objectContaining({ bookmarked: true }));
    httpMock.expectNone('/api/v1/statuses/bsky:at://did:plc:them/app.bsky.feed.post/1/bookmark');
  });

  it('toggleBookmark: keeps a Bluesky post local when no Bluesky account is linked', () => {
    const f = setUp(
      makeStatus({
        id: 'bsky:at://did:plc:them/app.bsky.feed.post/1',
        provider: 'bluesky',
      }),
    );
    f.componentInstance.toggleBookmark(fakeEvent());

    expect(TestBed.inject(AnonymousBookmarks).bookmarks()).toHaveLength(1);
    httpMock.expectNone('/api/v1/statuses/bsky:at://did:plc:them/app.bsky.feed.post/1/bookmark');
    httpMock.expectNone('https://bsky.social/xrpc/app.bsky.bookmark.createBookmark');
  });

  it('offers a Mastodon login for a Bluesky primary without the connector', () => {
    seedBskyIdentity({ did: 'did:plc:me', handle: 'me.bsky.social' });
    const auth = TestBed.inject(Auth);
    expect(auth.enterBluesky()).toBe(true);
    auth.token.set(null);
    const f = setUp(makeStatus());
    const link = f.nativeElement.querySelector('a[href^="/login/mastodon"]') as HTMLAnchorElement;
    expect(new URL(link.href).searchParams.get('add')).toBe('1');
    expect(f.componentInstance.caps.favourite).toBe(false);
    auth.token.set('connector');
    f.detectChanges();
    expect(f.nativeElement.querySelector('a[href^="/login/mastodon"]')).toBeNull();
    expect(f.componentInstance.caps.favourite).toBe(true);
  });

  it('routes own Bluesky post deletion natively and hides Mastodon-only owner actions', async () => {
    seedBskyIdentity({ did: 'did:plc:me', handle: 'me.bsky.social' });
    expect(TestBed.inject(Auth).enterBluesky()).toBe(true);
    const status = makeStatus({
      id: 'bsky:at://did:plc:me/app.bsky.feed.post/1',
      provider: 'bluesky',
      account: makeAccount('bsky:did:plc:me'),
      providerRef: {
        uri: 'at://did:plc:me/app.bsky.feed.post/1',
        cid: 'post-cid',
        likeUri: null,
        repostUri: null,
        replyRoot: { uri: 'at://did:plc:me/app.bsky.feed.post/1', cid: 'post-cid' },
        replyParentUri: null,
        externalUri: null,
      },
    });
    const f = setUp(status);
    expect(TestBed.inject(Auth).account()?.id).toBe('bsky:did:plc:me');
    expect((f.componentInstance as unknown as { isOwn: Signal<boolean> }).isOwn()).toBe(true);
    const html = f.nativeElement as HTMLElement;
    expect(html.querySelector('[aria-label="Delete"]')).not.toBeNull();
    // Pinning is no longer Mastodon-only: Bluesky pins through the profile record.
    expect(html.querySelector('[aria-label="Pin"]')).not.toBeNull();
    expect(html.querySelector('[aria-label="Mute thread"]')).toBeNull();
    const editButton = html.querySelector<HTMLButtonElement>('[aria-label="Edit"]');
    expect(editButton).not.toBeNull();
    const startEdit = vi.spyOn(f.componentInstance, 'startEdit');
    editButton!.click();
    await Promise.resolve();
    expect(startEdit).toHaveBeenCalled();
    httpMock.expectOne((r) => r.url.endsWith('app.bsky.feed.getPosts')).flush({ posts: [] });

    const deleted = vi.fn();
    f.componentInstance.deleted.subscribe(deleted);
    const confirmDelete = vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(true);
    await f.componentInstance.remove(fakeEvent());
    const request = httpMock.expectOne('https://bsky.social/xrpc/com.atproto.repo.deleteRecord');
    expect(request.request.body).toEqual({
      repo: 'did:plc:me',
      collection: 'app.bsky.feed.post',
      rkey: '1',
    });
    request.flush({});

    expect(deleted).toHaveBeenCalledWith(status);
    httpMock.expectNone('/api/v1/statuses/bsky:at://did:plc:me/app.bsky.feed.post/1');
    confirmDelete.mockRestore();
  });

  it('offers AI translation on a tweet, since the server cannot translate it', () => {
    // Translation for a read-only provider means "ask the autorouter". The
    // server button needs canUseServerActions and the AI button needed
    // anonymous mode, so a signed-in reader looking at a tweet got *neither*
    // — translate vanished rather than being merely unavailable.
    const f = setUp(makeStatus({ id: 'twitter:1', provider: 'twitter' }));
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector("button[aria-label='Translate with AI']")).not.toBeNull();
    // And never the server one: /api/v1/statuses/twitter:1/translate can only 404.
    expect(el.querySelector("button[title='Translate']")).toBeNull();
  });

  it('toggleBookmark: keeps a tweet local instead of 404ing the home server', () => {
    // Signing in used to *break* this. `twitter:2083…` names nothing the home
    // server has ever seen, so the call 404s and the bookmark is lost silently
    // — while an anonymous reader bookmarking the same post got a working local
    // one. Observed in a browser as
    // `POST /api/v1/statuses/twitter:2083317461269598348/bookmark`.
    const f = setUp(
      makeStatus({ id: 'twitter:2083317461269598348', provider: 'twitter', bookmarked: false }),
    );
    f.componentInstance.toggleBookmark(fakeEvent());
    httpMock.expectNone('/api/v1/statuses/twitter:2083317461269598348/bookmark');
    expect(TestBed.inject(AnonymousBookmarks).bookmarks().length).toBe(1);
  });

  it('offers Mastodon and Raindrop choices when the second provider is connected', async () => {
    localStorage.setItem(
      'mockingbird_raindrop_credentials',
      JSON.stringify({ clientId: 'client-id', clientSecret: 'client-secret' }),
    );
    localStorage.setItem(
      'mockingbird_raindrop_token',
      JSON.stringify({
        accessToken: 'access',
        refreshToken: 'refresh',
        expiresAt: Date.now() + 60_000,
      }),
    );
    const f = setUp(
      makeStatus({
        id: '8',
        url: 'https://social.example/@alice/8',
        content: '<p><a href="https://article.example/read">Read it</a></p>',
      }),
    );

    f.componentInstance.toggleBookmark(fakeEvent());
    await vi.waitFor(() => {
      f.detectChanges();
      expect(f.nativeElement.querySelector('app-bookmark-provider-dialog')).toBeTruthy();
    });

    const text = (f.nativeElement as HTMLElement).textContent;
    expect(text).toContain('Where should this bookmark go?');
    expect(text).toContain('Mastodon');
    expect(text).toContain('Save the post');
    expect(text).toContain('article.example');
    httpMock.expectNone('/api/v1/statuses/8/bookmark');
  });

  // ---------------------------------------------------------------- togglePin

  it('togglePin: POSTs to /pin when not pinned', () => {
    const f = setUp(makeStatus({ id: '9', pinned: false }));
    f.componentInstance.togglePin(fakeEvent());
    const req = httpMock.expectOne('/api/v1/statuses/9/pin');
    expect(req.request.method).toBe('POST');
    req.flush(makeStatus({ id: '9' }));
  });

  it('togglePin: POSTs to /unpin when already pinned', () => {
    const f = setUp(makeStatus({ id: '9', pinned: true }));
    f.componentInstance.togglePin(fakeEvent());
    const req = httpMock.expectOne('/api/v1/statuses/9/unpin');
    expect(req.request.method).toBe('POST');
    req.flush(makeStatus({ id: '9' }));
  });

  // ---------------------------------------------------------------- toggleMute

  it('toggleMute: POSTs to /mute when not muted', () => {
    const f = setUp(makeStatus({ id: '10', muted: false }));
    f.componentInstance.toggleMute(fakeEvent());
    const req = httpMock.expectOne('/api/v1/statuses/10/mute');
    expect(req.request.method).toBe('POST');
    req.flush(makeStatus({ id: '10' }));
  });

  it('toggleMute: POSTs to /unmute when already muted', () => {
    const f = setUp(makeStatus({ id: '10', muted: true }));
    f.componentInstance.toggleMute(fakeEvent());
    const req = httpMock.expectOne('/api/v1/statuses/10/unmute');
    expect(req.request.method).toBe('POST');
    req.flush(makeStatus({ id: '10' }));
  });

  // ---------------------------------------------------------------- toggleTranslate

  it('offers a one-request server override while preserving the setting and budget', async () => {
    vi.spyOn(TestBed.inject(AiTranslate), 'targetLanguage').mockReturnValue('en');
    // Declared German, reads as English: the override asks the server to translate
    // from the post's own label, the only source Mastodon uses.
    const f = setUp(
      makeStatus({
        id: '11',
        language: 'de',
        content: '<p>This is the book that we read with our friends.</p>',
      }),
    );
    f.componentInstance.toggleTranslate(fakeEvent());
    const button = await vi.waitFor(() => {
      f.detectChanges();
      const found = [...(f.nativeElement as HTMLElement).querySelectorAll('button')].find((b) =>
        b.textContent?.includes('Translate anyway?'),
      );
      expect(found).toBeDefined();
      return found!;
    });
    httpMock.expectNone('/api/v1/statuses/11/translate');
    expect(f.nativeElement.textContent).not.toContain('turn this check off');
    button.click();
    await answerPairs();
    (await awaitRequest('/api/v1/statuses/11/translate')).flush({ content: '<p>Translated</p>' });
    await vi.waitFor(() => expect(internals(f).translation()).not.toBeNull());
    expect(TestBed.inject(ClientPrefs).skipSameLanguageTranslation()).toBe(true);
    f.componentInstance.toggleTranslate(fakeEvent());
    expect(internals(f).translation()).toBeNull();
    f.componentInstance.toggleTranslate(fakeEvent());
    await vi.waitFor(() => expect(internals(f).translateError()).toContain('appears to be in'));
    const budget = vi.spyOn(TestBed.inject(TranslationUsage), 'canSpend').mockReturnValue(false);
    await f.componentInstance.translateAnyway(fakeEvent());
    await vi.waitFor(() => expect(budget).toHaveBeenCalledWith('mastodon'));
    httpMock.expectNone('/api/v1/statuses/11/translate');
  });

  it('toggleTranslate: calls /translate and stores result', async () => {
    const f = setUp(makeStatus({ id: '11', language: 'de' }));
    f.componentInstance.toggleTranslate(fakeEvent());

    await answerPairs();
    const req = await awaitRequest('/api/v1/statuses/11/translate');
    const translation: Translation = {
      content: '<p>Hello</p>',
      spoiler_text: '',
      detected_source_language: 'de',
      provider: 'DeepL',
    };
    req.flush(translation);

    await vi.waitFor(() => expect(internals(f).translation()).toEqual(translation));
    expect(internals(f).translating()).toBe(false);
  });

  it('toggleTranslate: a second call clears the translation (show original)', () => {
    const f = setUp(makeStatus({ id: '11' }));
    // Pre-seed a translation.
    internals(f).translation.set({
      content: '<p>Hola</p>',
      spoiler_text: '',
      detected_source_language: 'es',
      provider: 'Google',
    });
    f.componentInstance.toggleTranslate(fakeEvent());

    // No HTTP request; just clears.
    httpMock.expectNone('/api/v1/statuses/11/translate');
    expect(internals(f).translation()).toBeNull();
  });

  describe('translation fallback chain', () => {
    const route = (outcome: RouteOutcome) =>
      vi.spyOn(TestBed.inject(TranslationRouter), 'translate').mockResolvedValue(outcome);

    it('renders a third-party translation as text, naming the engine and the source', async () => {
      route({
        kind: 'text',
        text: '<b>Good morning</b>',
        engine: 'mymemory',
        source: 'de',
        target: 'en',
      });
      const f = setUp(makeStatus({ id: '11', language: 'en' }));
      f.componentInstance.toggleTranslate(fakeEvent());
      const el = f.nativeElement as HTMLElement;
      await vi.waitFor(() => {
        f.detectChanges();
        expect(el.querySelector('.chain-translation')).not.toBeNull();
      });
      const block = el.querySelector('.chain-translation')!;
      expect(block.textContent).toContain('<b>Good morning</b>');
      expect(block.querySelector('b')).toBeNull();
      expect(block.textContent).toContain('Translated from German by MyMemory');
      // A second press puts it away.
      f.componentInstance.toggleTranslate(fakeEvent());
      f.detectChanges();
      expect(el.querySelector('.chain-translation')).toBeNull();
    });

    it('asks which language to translate from, then translates from the pick', async () => {
      const translate = route({ kind: 'ask', candidates: ['nl'], target: 'en' });
      const f = setUp(makeStatus({ id: '11', language: 'en' }));
      f.componentInstance.toggleTranslate(fakeEvent());
      const el = f.nativeElement as HTMLElement;
      await vi.waitFor(() => {
        f.detectChanges();
        expect(el.textContent).toContain('Translate from which language?');
      });
      const select = el.querySelector('mb-language-picker [aria-pressed="true"]');
      expect(select?.getAttribute('data-value')).toBe('nl');
      translate.mockResolvedValue({
        kind: 'text',
        text: 'Hello',
        engine: 'browser',
        source: 'nl',
        target: 'en',
      });
      const go = [...el.querySelectorAll('.tc-dialog button')].find(
        (b) => b.textContent?.trim() === 'Translate',
      ) as HTMLButtonElement;
      go.click();
      await vi.waitFor(() => {
        f.detectChanges();
        expect(el.textContent).toContain('Translated from Dutch by This browser');
      });
      expect(translate).toHaveBeenLastCalledWith(
        expect.objectContaining({ source: 'nl', force: true, mode: 'manual' }),
      );
      expect(el.textContent).not.toContain('Translate from which language?');
    });

    it('names every engine that refused, and points at the free translators when they are off', async () => {
      route({
        kind: 'failed',
        source: 'eo',
        target: 'en',
        attempts: [
          { engine: 'mastodon', reason: 'unsupported' },
          { engine: 'browser', reason: 'unsupported' },
          { engine: 'mymemory', reason: 'off' },
          { engine: 'apertium', reason: 'off' },
          { engine: 'openrouter', reason: 'off' },
        ],
      });
      const f = setUp(makeStatus({ id: '11', language: 'eo' }));
      f.componentInstance.toggleTranslate(fakeEvent());
      const el = f.nativeElement as HTMLElement;
      await vi.waitFor(() => {
        f.detectChanges();
        expect(el.querySelector('[role="alert"]')).not.toBeNull();
      });
      const alert = el.querySelector('[role="alert"]')!.textContent!;
      expect(alert).toContain("Couldn't translate this post.");
      expect(alert).toContain(
        'Your server doesn’t translate Esperanto → English'.replace('’', "'"),
      );
      expect(alert).toContain('This browser');
      expect(alert).toContain('Turn on free translators');
    });

    it('shows the 🌐 button to Anonymous when a free translator is on', () => {
      localStorage.setItem('mastodon_mock_account_mode', 'anonymous');
      TestBed.inject(TranslationConnectors).setMyMemoryEnabled(true);
      const f = setUp(makeStatus({ id: '11' }));
      const globe = [...(f.nativeElement as HTMLElement).querySelectorAll('button')].find(
        (b) => b.getAttribute('aria-label') === 'Translate',
      );
      expect(globe).toBeDefined();
    });
  });

  it('toggleTranslate: clears translating flag on HTTP error', async () => {
    const f = setUp(makeStatus({ id: '11', language: 'de' }));
    f.componentInstance.toggleTranslate(fakeEvent());
    await answerPairs();
    (await awaitRequest('/api/v1/statuses/11/translate')).flush('', {
      status: 503,
      statusText: 'Unavailable',
    });
    await vi.waitFor(() => expect(internals(f).translating()).toBe(false));
    expect(internals(f).translateError()).toContain("Couldn't translate this post.");
  });

  // ---------------------------------------------------------------- pollPercent

  it('pollPercent: returns the correct percentage for a poll option', () => {
    const f = setUp(
      makeStatus({
        id: '12',
        poll: {
          id: 'p1',
          expires_at: null,
          expired: false,
          multiple: false,
          votes_count: 100,
          voters_count: 80,
          options: [
            { title: 'Yes', votes_count: 75 },
            { title: 'No', votes_count: 25 },
          ],
          voted: false,
          own_votes: [],
        },
      }),
    );
    expect(f.componentInstance.pollPercent({ votes_count: 75 })).toBe(75);
    expect(f.componentInstance.pollPercent({ votes_count: 25 })).toBe(25);
  });

  it('refreshes an open Mastodon poll in place and offers no refresh once it closes', () => {
    const poll = {
      id: 'p9',
      expires_at: null,
      expired: false,
      multiple: false,
      votes_count: 1,
      voters_count: 1,
      options: [
        { title: 'Tea', votes_count: 1 },
        { title: 'Coffee', votes_count: 0 },
      ],
      voted: true,
      own_votes: [0],
    };
    const f = setUp(makeStatus({ poll }));
    const emitted: Status[] = [];
    f.componentInstance.changed.subscribe((s: Status) => emitted.push(s));
    const refresh = () =>
      [
        ...(f.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.poll button'),
      ].find((b) => b.textContent?.trim() === 'Refresh');

    refresh()!.click();
    httpMock.expectOne('/api/v1/polls/p9').flush({ ...poll, votes_count: 5 });
    expect(emitted.at(-1)?.poll?.votes_count).toBe(5);

    f.componentRef.setInput('status', makeStatus({ poll: { ...poll, expired: true } }));
    f.detectChanges();
    expect(refresh()).toBeUndefined();
  });

  it("crops a thumbnail around the author's focal point", () => {
    const f = setUp(
      makeStatus({
        media_attachments: [
          {
            id: 'm1',
            type: 'image',
            url: 'https://cdn.example/a.jpg',
            preview_url: 'https://cdn.example/a-small.jpg',
            description: 'A face near the top',
            meta: { focus: { x: 0.2, y: 0.6 } },
          },
        ] as Status['media_attachments'],
      }),
    );
    const img = (f.nativeElement as HTMLElement).querySelector<HTMLImageElement>(
      '.media-thumb img',
    )!;
    expect(img.style.objectPosition).toBe('60.0% 20.0%');
  });

  it('pollPercent: returns 0 when total votes are 0', () => {
    const f = setUp();
    // No poll — votes_count defaults to 0.
    expect(f.componentInstance.pollPercent({ votes_count: 0 })).toBe(0);
  });

  // ---------------------------------------------------------------- toggleChoice

  it('toggleChoice: sets the selection for single-choice polls', () => {
    const f = setUp(
      makeStatus({
        poll: {
          id: 'p1',
          expires_at: null,
          expired: false,
          multiple: false,
          votes_count: 0,
          voters_count: 0,
          options: [
            { title: 'A', votes_count: 0 },
            { title: 'B', votes_count: 0 },
          ],
          voted: false,
          own_votes: [],
        },
      }),
    );
    f.componentInstance.toggleChoice(1);
    expect(internals(f).pollSelection()).toEqual([1]);

    // Picking a different option replaces the previous one.
    f.componentInstance.toggleChoice(0);
    expect(internals(f).pollSelection()).toEqual([0]);
  });

  it('toggleChoice: toggles multi-choice selections', () => {
    const f = setUp(
      makeStatus({
        poll: {
          id: 'p1',
          expires_at: null,
          expired: false,
          multiple: true,
          votes_count: 0,
          voters_count: 0,
          options: [
            { title: 'A', votes_count: 0 },
            { title: 'B', votes_count: 0 },
            { title: 'C', votes_count: 0 },
          ],
          voted: false,
          own_votes: [],
        },
      }),
    );
    f.componentInstance.toggleChoice(0);
    f.componentInstance.toggleChoice(2);
    expect(internals(f).pollSelection()).toEqual([0, 2]);

    // De-selecting an already-selected option removes it.
    f.componentInstance.toggleChoice(0);
    expect(internals(f).pollSelection()).toEqual([2]);
  });

  // ---------------------------------------------------------------- openHistory / togglePolicyMenu

  it('openHistory: sets showHistory to true and calls stopPropagation', () => {
    const f = setUp();
    const ev = fakeEvent();
    f.componentInstance.openHistory(ev);
    expect(internals(f).showHistory()).toBe(true);
    expect((ev.stopPropagation as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(1);
  });

  it('togglePolicyMenu: flips the showPolicyMenu signal', () => {
    const f = setUp();
    expect(internals(f).showPolicyMenu()).toBe(false);
    f.componentInstance.togglePolicyMenu(fakeEvent());
    expect(internals(f).showPolicyMenu()).toBe(true);
    f.componentInstance.togglePolicyMenu(fakeEvent());
    expect(internals(f).showPolicyMenu()).toBe(false);
  });

  it('togglePolicyMenu: opens the shared permissions dialog', () => {
    const f = setUp();
    expect(internals(f).permissionsOpen()).toBe(false);
    f.componentInstance.togglePolicyMenu(fakeEvent());
    expect(internals(f).permissionsOpen()).toBe(true);
    f.detectChanges();
    expect(f.nativeElement.querySelector('app-post-permissions')).not.toBeNull();
  });

  it('changes private-thread notifications without requesting an unnecessary quote policy', async () => {
    const status = makeStatus({
      id: '15',
      visibility: 'private',
      quote_approval_policy: null,
      muted: false,
    });
    const fixture = setUp(status);
    const applied = fixture.componentInstance.applyPermissions({
      visibility: 'private',
      quoteApprovalPolicy: 'nobody',
      muteNotifications: true,
    });
    httpMock.expectNone('/api/v1/statuses/15/interaction_policy');
    httpMock.expectOne('/api/v1/statuses/15/mute').flush({ ...status, muted: true });
    await applied;
    expect(internals(fixture).permissionsOpen()).toBe(false);
  });

  // ---------------------------------------------------------------- setPolicy

  it('setPolicy: POSTs the policy and emits changed, then closes the policy menu', () => {
    const changed: Status[] = [];
    const f = setUp(makeStatus({ id: '15' }));
    f.componentInstance.changed.subscribe((s) => changed.push(s));

    internals(f).showPolicyMenu.set(true);
    f.componentInstance.setPolicy('followers');

    const req = httpMock.expectOne('/api/v1/statuses/15/interaction_policy');
    expect(req.request.method).toBe('PUT');
    req.flush(makeStatus({ id: '15' }));

    expect(changed).toHaveLength(1);
    expect(internals(f).showPolicyMenu()).toBe(false);
  });

  // ---------------------------------------------------------------- isOwn

  it('offers Turn off notifications on your own Mastodon post but not on a Misskey one', () => {
    const auth = TestBed.inject(Auth);
    auth.setAccount(makeAccount('42') as never);
    const rows = (status: Status) => {
      const f = setUp(status);
      const el = f.nativeElement as HTMLElement;
      openTools(f);
      const panel = el.querySelector('.post-tools');
      const labels = [...el.querySelectorAll('.post-tools button')].map((b) =>
        b.textContent?.trim(),
      );
      f.destroy();
      return { panel: !!panel, labels };
    };
    expect(rows(makeStatus({ account: makeAccount('42') })).labels).toContain(
      'Turn off notifications',
    );
    const misskey = rows(makeStatus({ account: makeAccount('42'), provider: 'misskey' }));
    expect(misskey.labels).not.toContain('Turn off notifications');
  });

  it('isOwn is true when the logged-in user owns the status', () => {
    // Inject Auth before creating any component to avoid "TestBed already instantiated" errors.
    const auth = TestBed.inject(Auth);
    auth.setAccount(makeAccount('42') as never);
    const f = setUp(makeStatus({ account: makeAccount('42') }));
    const comp = f.componentInstance as unknown as { isOwn: Signal<boolean> };
    expect(comp.isOwn()).toBe(true);
  });

  it('isOwn is false when the status belongs to another account', () => {
    const auth = TestBed.inject(Auth);
    auth.setAccount(makeAccount('1') as never);
    const f = setUp(makeStatus({ account: makeAccount('2') }));
    const comp = f.componentInstance as unknown as { isOwn: Signal<boolean> };
    expect(comp.isOwn()).toBe(false);
  });

  // ---------------------------------------------------------------- external links

  function makeMedia(id: string) {
    return {
      id,
      type: 'image',
      url: `https://cdn.example/${id}.jpg`,
      preview_url: `https://cdn.example/${id}-small.jpg`,
      description: `image ${id}`,
    };
  }

  /** Build a MouseEvent whose target is an <a href> inside rendered content. */
  function clickOnAnchor(href: string, className = ''): MouseEvent {
    const anchor = document.createElement('a');
    if (href) {
      anchor.setAttribute('href', href);
    }
    if (className) {
      anchor.className = className;
    }
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'target', { value: anchor });
    return event;
  }

  it('onContentClick: opens Bluesky mention profiles and generated feeds in-app', () => {
    const fixture = setUp();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    internals(fixture).onContentClick(clickOnAnchor('https://bsky.app/profile/did:plc:example'));
    expect(navigate).toHaveBeenLastCalledWith(['/accounts', 'bsky:did:plc:example']);
    internals(fixture).onContentClick(
      clickOnAnchor('https://bsky.app/profile/did:plc:example/feed/topic'),
    );
    expect(navigate).toHaveBeenLastCalledWith([
      '/feeds/bluesky',
      'feed:at://did:plc:example/app.bsky.feed.generator/topic',
    ]);
    expect(open).not.toHaveBeenCalled();
    open.mockRestore();
  });

  it('onContentClick: opens http(s) links in a new tab and prevents in-app nav', () => {
    const f = setUp();
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
    const event = clickOnAnchor('https://github.com/brython-dev/brython/releases/tag/3.15.1');
    const preventSpy = vi.spyOn(event, 'preventDefault');

    internals(f).onContentClick(event);

    expect(openSpy).toHaveBeenCalledWith(
      'https://github.com/brython-dev/brython/releases/tag/3.15.1',
      '_blank',
      'noopener,noreferrer',
    );
    expect(preventSpy).toHaveBeenCalled();
    openSpy.mockRestore();
  });

  it('onContentClick: leaves genuinely relative (non-tag) links to the router', () => {
    const f = setUp();
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
    const event = clickOnAnchor('/accounts/42');
    const preventSpy = vi.spyOn(event, 'preventDefault');

    internals(f).onContentClick(event);

    expect(openSpy).not.toHaveBeenCalled();
    expect(preventSpy).not.toHaveBeenCalled();
    openSpy.mockRestore();
  });

  it('onContentClick: routes a hashtag link in-app instead of opening the instance', () => {
    const f = setUp();
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
    const navSpy = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    // Server content points hashtags at the origin instance.
    const event = clickOnAnchor('https://mastodon.social/tags/spaceflight', 'mention hashtag');
    const preventSpy = vi.spyOn(event, 'preventDefault');

    internals(f).onContentClick(event);

    expect(navSpy).toHaveBeenCalledWith(['/tags', 'spaceflight']);
    expect(openSpy).not.toHaveBeenCalled(); // NOT opened externally
    expect(preventSpy).toHaveBeenCalled();
    openSpy.mockRestore();
  });

  it('onContentClick: routes a resolved mention to its Mawkingbird profile', () => {
    const f = setUp(
      makeStatus({
        content:
          '<p>Hello <span class="h-card"><a class="u-url mention" href="https://remote.example/@alice">@alice@remote.example</a></span></p>',
        mentions: [
          {
            id: '42',
            username: 'alice',
            acct: 'alice@remote.example',
            url: 'https://remote.example/@alice',
          },
        ],
      }),
    );
    const navSpy = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const event = clickOnAnchor('https://remote.example/@alice', 'u-url mention');
    Object.defineProperty(event.target, 'textContent', { value: '@alice@remote.example' });

    internals(f).onContentClick(event);

    // Handle rides in the path beside the id: a mention's id is only valid on
    // the server that wrote the post, and a short one can silently resolve to
    // a different account elsewhere.
    expect(navSpy).toHaveBeenCalledWith(['/accounts', '42', '@alice@remote.example']);
  });

  it('shortens a bare long URL label without changing its destination', () => {
    const url = 'https://example.com/really_long_path/that/keeps/going?with=query';
    const f = setUp(makeStatus({ content: `<p><a href="${url}">${url}</a></p>` }));
    const anchor = (f.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('.content a')!;

    expect(anchor.textContent).toBe('example.com/really_long_path/th…');
    expect(anchor.getAttribute('href')).toBe(url);
  });

  it('resolves a Mastodon post link into an embedded quote card', () => {
    const quoteUrl = 'https://remote.example/@alice/456';
    const f = setUp(
      makeStatus({ content: `<p>Worth reading</p><p><a href="${quoteUrl}">${quoteUrl}</a></p>` }),
    );
    httpMock.expectOne('https://remote.example/api/v1/statuses/456').flush(
      makeStatus({
        id: '456',
        url: quoteUrl,
        content: '<p>The quoted post</p>',
        account: { ...makeAccount('9'), username: 'alice', acct: 'alice' },
      }),
    );
    f.detectChanges();

    const element = f.nativeElement as HTMLElement;
    expect(element.querySelector('.quote-card')?.textContent).toContain('The quoted post');
    expect(element.querySelector('.content')?.textContent).toContain('Worth reading');
    expect(element.querySelector('.content')?.textContent).not.toContain('remote.example');
  });

  it('onContentClick: ignores clicks that are not on a link', () => {
    const f = setUp();
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
    const span = document.createElement('span');
    const event = new MouseEvent('click');
    Object.defineProperty(event, 'target', { value: span });

    expect(() => internals(f).onContentClick(event)).not.toThrow();
    expect(openSpy).not.toHaveBeenCalled();
    openSpy.mockRestore();
  });

  // ---------------------------------------------------------------- image lightbox

  it('openLightbox: records the clicked index and prevents default navigation', () => {
    const f = setUp(makeStatus({ media_attachments: [makeMedia('a'), makeMedia('b')] }));
    const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() } as unknown as Event;

    internals(f).openLightbox(1, event);

    expect(internals(f).lightboxIndex()).toBe(1);
    expect((event.preventDefault as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(1);
  });

  it('does not mount uploaded players behind a content warning or sensitive reveal', () => {
    const media = [{ ...makeMedia('v'), type: 'video', url: 'https://media.test/v.mp4' }];
    const f = setUp(makeStatus({ media_attachments: media, spoiler_text: 'Warning' }));
    expect(f.nativeElement.querySelector('app-video-player')).toBeNull();
    f.componentRef.setInput('status', makeStatus({ media_attachments: media, sensitive: true }));
    f.detectChanges();
    expect(f.nativeElement.querySelector('app-video-player')).toBeNull();
    const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() } as unknown as Event;
    internals(f).openLightbox(0, event);
    expect(internals(f).lightboxIndex()).toBeNull();
    f.detectChanges();
    expect(f.nativeElement.querySelector('app-video-player')).not.toBeNull();
  });

  it('reserves each image’s shape before it loads, so posts below do not jump', () => {
    const f = setUp(
      makeStatus({
        media_attachments: [
          { ...makeMedia('wide'), meta: { small: { width: 640, height: 360 } } },
          { ...makeMedia('orig'), meta: { original: { width: 300, height: 400 } } },
          makeMedia('unknown'),
        ],
      }),
    );
    const imgs = [
      ...(f.nativeElement as HTMLElement).querySelectorAll<HTMLImageElement>('.media img'),
    ];
    expect(imgs.map((img) => img.style.aspectRatio)).toEqual(['640 / 360', '300 / 400', '']);
  });

  it('asks before showing a sensitive linked video without covering the page', () => {
    const f = setUp(
      makeStatus({
        sensitive: true,
        content: '<p><a href="https://youtu.be/dQw4w9WgXcQ">A video</a></p>',
      }),
    );
    const el = f.nativeElement as HTMLElement;
    const ask = el.querySelector<HTMLButtonElement>('[data-sensitive-video]');
    expect(ask).not.toBeNull();
    // Not the absolutely positioned image-grid overlay, which covered the page.
    expect(ask!.classList.contains('sensitive-reveal')).toBe(false);
    expect(el.querySelector('.sensitive-reveal')).toBeNull();
  });

  it('shows a single video player when an uploaded clip also links to YouTube', () => {
    const f = setUp(
      makeStatus({
        content: '<p><a href="https://youtu.be/dQw4w9WgXcQ">The same video</a></p>',
        media_attachments: [
          { ...makeMedia('clip'), type: 'video', url: 'https://cdn.example/clip.mp4' },
        ],
      }),
    );
    expect(f.nativeElement.querySelectorAll('app-video-player')).toHaveLength(1);
  });

  it('recognizes YouTube links without a server card and leaves text-focus media unmounted', () => {
    const f = setUp(
      makeStatus({ content: '<p><a href="https://youtu.be/dQw4w9WgXcQ">A video</a></p>' }),
    );
    expect(f.nativeElement.querySelector('app-video-player')).not.toBeNull();
    expect(f.nativeElement.querySelector('iframe')).toBeNull();
    TestBed.inject(ClientPrefs).setShowImages(false);
    f.detectChanges();
    expect(f.nativeElement.querySelector('app-video-player')).toBeNull();
    expect(f.nativeElement.querySelector('a[href^="/watch"]')).not.toBeNull();
  });

  it('audio and unknown attachments never become image thumbnails', () => {
    const f = setUp(
      makeStatus({
        media_attachments: [
          { ...makeMedia('audio'), type: 'audio' },
          { ...makeMedia('other'), type: 'unknown' },
        ],
      }),
    );
    expect(f.nativeElement.querySelector('.media img')).toBeNull();
    expect(f.nativeElement.querySelector('audio')?.getAttribute('preload')).toBe('none');
    expect(f.nativeElement.querySelector('.media a[target="_blank"]')).not.toBeNull();
  });

  it('renders a clickable media thumbnail per attachment', () => {
    const f = setUp(makeStatus({ media_attachments: [makeMedia('a'), makeMedia('b')] }));
    const thumbs = (f.nativeElement as HTMLElement).querySelectorAll('.media-thumb');
    expect(thumbs).toHaveLength(2);
  });

  // ------------------------------------------------------------ images-off mode

  describe('with a screen media override (Lite)', () => {
    const lite = (over: Partial<MediaOverride> = {}) =>
      TestBed.inject(MediaPolicy).override.set({
        pictures: 'tap',
        avatars: true,
        previews: false,
        ...over,
      });
    afterEach(() => TestBed.inject(MediaPolicy).override.set(null));

    it('tap to load holds pictures back until asked, even on a good connection', () => {
      lite();
      const f = setUp(makeStatus({ media_attachments: [makeMedia('a')] }));
      const el = f.nativeElement as HTMLElement;
      expect(el.querySelectorAll('.media-thumb')).toHaveLength(0);
      expect(el.querySelectorAll('.media-alt-row')).toHaveLength(1);
      expect(el.textContent).toContain('Show pictures');
    });

    it('tap to load shows pictures this tab already loaded', () => {
      TestBed.inject(MediaPolicy).noteLoaded('https://cdn.example/a-small.jpg');
      lite();
      const f = setUp(makeStatus({ media_attachments: [makeMedia('a')] }));
      expect((f.nativeElement as HTMLElement).querySelectorAll('.media-thumb')).toHaveLength(1);
    });

    it('off shows descriptions with no button; on loads everything; changes apply live', () => {
      lite({ pictures: 'off' });
      const f = setUp(makeStatus({ media_attachments: [makeMedia('a')] }));
      const el = f.nativeElement as HTMLElement;
      expect(el.querySelectorAll('.media-alt-row')).toHaveLength(1);
      expect(el.textContent).not.toContain('Show pictures');
      lite({ pictures: 'on' });
      f.detectChanges();
      expect(el.querySelectorAll('.media-thumb')).toHaveLength(1);
    });

    it('shows initials instead of avatar images when avatars are off', () => {
      lite({ avatars: false });
      const f = setUp();
      const el = f.nativeElement as HTMLElement;
      expect(el.querySelector('img.avatar')).toBeNull();
      expect(el.querySelector('span.avatar')?.textContent?.trim()).toMatch(/^\S$/);
    });

    it('keeps video players behind a Play button until pressed', () => {
      lite({ pictures: 'on' });
      const f = setUp(
        makeStatus({
          media_attachments: [
            { ...makeMedia('clip'), type: 'video', url: 'https://cdn.example/clip.mp4' },
          ],
        }),
      );
      const el = f.nativeElement as HTMLElement;
      expect(el.querySelector('app-video-player')).toBeNull();
      const play = [...el.querySelectorAll('button')].find((b) =>
        b.textContent!.includes('Play'),
      ) as HTMLButtonElement;
      play.click();
      f.detectChanges();
      expect(el.querySelector('app-video-player')).not.toBeNull();
    });
  });

  it('holds pictures back on cards created while saving data, until the reader asks', () => {
    TestBed.inject(DataSaver).setMode('always');
    const f = setUp(makeStatus({ media_attachments: [makeMedia('a')] }));
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.media-thumb')).toHaveLength(0);
    expect(el.querySelectorAll('.media-alt-row')).toHaveLength(1);
    const show = [...el.querySelectorAll('button')].find((b) =>
      b.textContent!.includes('Show pictures'),
    ) as HTMLButtonElement;
    show.click();
    f.detectChanges();
    expect(el.querySelectorAll('.media-thumb')).toHaveLength(1);
  });

  it('keeps pictures that already loaded when saving data starts later', () => {
    const f = setUp(makeStatus({ media_attachments: [makeMedia('a')] }));
    TestBed.inject(DataSaver).setMode('always');
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelectorAll('.media-thumb')).toHaveLength(1);
  });

  it('offers no held-back button when the reader turned images off', () => {
    TestBed.inject(DataSaver).setMode('always');
    TestBed.inject(ClientPrefs).setShowImages(false);
    const f = setUp(makeStatus({ media_attachments: [makeMedia('a')] }));
    expect((f.nativeElement as HTMLElement).textContent).not.toContain('Show pictures');
  });

  it('replaces thumbnails with one alt-text row per attachment when images are off', () => {
    TestBed.inject(ClientPrefs).setShowImages(false);
    const f = setUp(makeStatus({ media_attachments: [makeMedia('a'), makeMedia('b')] }));
    const el = f.nativeElement as HTMLElement;

    expect(el.querySelectorAll('.media-thumb')).toHaveLength(0);
    const rows = el.querySelectorAll('.media-alt-row');
    expect(rows).toHaveLength(2);
    // The author's description is the content in this mode, so it must be shown.
    expect(rows[0].textContent).toContain('image a');
    expect(rows[1].textContent).toContain('image b');
    expect(rows[0].querySelector('.media-alt-icon')?.textContent).toContain('🖼️');
  });

  it('says so when an attachment has no alt text, rather than showing a blank row', () => {
    TestBed.inject(ClientPrefs).setShowImages(false);
    const f = setUp(makeStatus({ media_attachments: [{ ...makeMedia('a'), description: null }] }));
    const row = (f.nativeElement as HTMLElement).querySelector('.media-alt-row');

    expect(row?.textContent).toContain('No description provided');
    expect(row?.getAttribute('aria-label')).toContain('no description provided');
  });

  it('uses a media-type icon so video and audio are not mislabelled as pictures', () => {
    TestBed.inject(ClientPrefs).setShowImages(false);
    const f = setUp(
      makeStatus({
        media_attachments: [
          { ...makeMedia('v'), type: 'video' },
          { ...makeMedia('s'), type: 'audio' },
        ],
      }),
    );
    const icons = (f.nativeElement as HTMLElement).querySelectorAll('.media-alt-icon');

    expect(icons[0].textContent).toContain('🎬');
    expect(icons[1].textContent).toContain('🔊');
  });

  it('an alt-text row still opens that image in the lightbox', () => {
    TestBed.inject(ClientPrefs).setShowImages(false);
    const f = setUp(makeStatus({ media_attachments: [makeMedia('a'), makeMedia('b')] }));

    (f.nativeElement as HTMLElement)
      .querySelectorAll<HTMLButtonElement>('.media-alt-row')[1]
      .click();
    f.detectChanges();

    expect(internals(f).lightboxIndex()).toBe(1);
  });

  it('mounts the lightbox only after an image is opened', async () => {
    const f = setUp(makeStatus({ media_attachments: [makeMedia('a')] }));
    expect((f.nativeElement as HTMLElement).querySelector('app-lightbox')).toBeNull();

    internals(f).lightboxIndex.set(0);
    f.detectChanges();
    await vi.waitFor(() => {
      f.detectChanges();
      expect((f.nativeElement as HTMLElement).querySelector('app-lightbox')).not.toBeNull();
    });
  });

  it('shows a "Boosted" label only while the status is reblogged', () => {
    const f = setUp(makeStatus({ reblogged: false }));
    expect((f.nativeElement as HTMLElement).querySelector('.did')).toBeNull();

    f.componentRef.setInput('status', makeStatus({ reblogged: true }));
    f.detectChanges();
    const label = (f.nativeElement as HTMLElement).querySelector('.did');
    expect(label?.textContent).toContain('Boosted');
  });

  // ---------------------------------------------------------------- delete & repost

  describe('delete & repost', () => {
    interface RedraftInternals {
      redrafting: WritableSignal<boolean>;
      redraftText: WritableSignal<string>;
      deleteAndRedraft(event: Event): void;
      onRedrafted(status: Status): void;
      cancelRedraft(): void;
    }

    function redraftInternals(f: ComponentFixture<StatusCard>): RedraftInternals {
      return f.componentInstance as unknown as RedraftInternals;
    }

    async function startRedraft(f: ComponentFixture<StatusCard>): Promise<void> {
      vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(true);
      await redraftInternals(f).deleteAndRedraft(fakeEvent());
      httpMock
        .expectOne('/api/v1/statuses/1/source')
        .flush({ id: '1', text: 'original text', spoiler_text: '' });
      httpMock.expectOne('/api/v1/statuses/1').flush(makeStatus());
    }

    afterEach(() => vi.restoreAllMocks());

    it('fetches the source, deletes the post, and opens the seeded composer', async () => {
      const f = setUp();
      await startRedraft(f);
      f.detectChanges();

      expect(redraftInternals(f).redrafting()).toBe(true);
      expect(redraftInternals(f).redraftText()).toBe('original text');
      expect((f.nativeElement as HTMLElement).querySelector('.redraft app-compose')).not.toBeNull();
    });

    it('reposts the pictures, content warning and language the post had', async () => {
      vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(true);
      const media = {
        id: 'm1',
        type: 'image',
        url: 'https://x.example/a.png',
        preview_url: 'https://x.example/a.png',
        description: 'a cat',
      };
      const f = setUp(makeStatus({ media_attachments: [media], language: 'fi' }));
      await redraftInternals(f).deleteAndRedraft(fakeEvent());
      httpMock
        .expectOne('/api/v1/statuses/1/source')
        .flush({ id: '1', text: '', spoiler_text: 'cats' });
      httpMock
        .expectOne((r) => r.method === 'DELETE' && r.url === '/api/v1/statuses/1')
        .flush(makeStatus());
      f.detectChanges();

      const compose = f.debugElement.query((d) => d.name === 'app-compose').componentInstance as {
        media(): { media: { id: string }; description: string }[];
        spoilerText(): string;
        postLanguage(): string;
      };
      expect(compose.media().map((m) => [m.media.id, m.description])).toEqual([['m1', 'a cat']]);
      expect(compose.spoilerText()).toBe('cats');
      expect(compose.postLanguage()).toBe('fi');
    });

    it('does nothing when the confirmation is declined', async () => {
      vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(false);
      const f = setUp();
      await redraftInternals(f).deleteAndRedraft(fakeEvent());

      httpMock.expectNone('/api/v1/statuses/1/source');
      expect(redraftInternals(f).redrafting()).toBe(false);
    });

    it('shows the repost at once and emits replaced so containers swap it in', async () => {
      const f = setUp();
      const replaced: [string, string][] = [];
      const deleted: Status[] = [];
      f.componentInstance.replaced.subscribe((c) => replaced.push([c.previous.id, c.next.id]));
      f.componentInstance.deleted.subscribe((s) => deleted.push(s));
      await startRedraft(f);

      redraftInternals(f).onRedrafted(makeStatus({ id: '2', content: '<p>second try</p>' }));
      f.detectChanges();

      expect(redraftInternals(f).redrafting()).toBe(false);
      expect(replaced).toEqual([['1', '2']]);
      expect(deleted).toHaveLength(0);
      expect((f.nativeElement as HTMLElement).textContent).toContain('second try');
    });

    it('says so when the post could not be deleted, and opens no composer', async () => {
      vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(true);
      const f = setUp();
      await redraftInternals(f).deleteAndRedraft(fakeEvent());
      httpMock
        .expectOne('/api/v1/statuses/1/source')
        .flush({ id: '1', text: 'original text', spoiler_text: '' });
      httpMock.expectOne('/api/v1/statuses/1').flush('', { status: 500, statusText: 'Error' });
      f.detectChanges();

      expect(redraftInternals(f).redrafting()).toBe(false);
      expect((f.nativeElement as HTMLElement).querySelector('.action-error')).not.toBeNull();
    });

    it('emits deleted when the redraft is discarded (post is already gone)', async () => {
      const f = setUp();
      const deleted: Status[] = [];
      f.componentInstance.deleted.subscribe((s) => deleted.push(s));
      await startRedraft(f);

      redraftInternals(f).cancelRedraft();

      expect(redraftInternals(f).redrafting()).toBe(false);
      expect(deleted.map((s) => s.id)).toEqual(['1']);
    });
  });

  // --------------------------------------------------- author mute and block

  describe('author mute and block on a Mastodon account', () => {
    interface ModerationInternals {
      muteAuthorLocally(event: Event, seconds: number | null): void;
      blockAuthorLocally(event: Event): void;
    }
    const card = (f: ComponentFixture<StatusCard>) =>
      f.componentInstance as unknown as ModerationInternals;

    it('mutes on the server only, then hides the author for this visit without storing it', () => {
      const f = setUp();
      card(f).muteAuthorLocally(fakeEvent(), 3600);
      const moderation = TestBed.inject(LocalModeration);
      expect(moderation.isSuppressed(makeAccount())).toBe(false);
      httpMock.expectOne('/api/v1/accounts/1/mute').flush({ id: '1', muting: true });
      expect(moderation.isSuppressed(makeAccount())).toBe(true);
      expect(moderation.isMuted(makeAccount())).toBe(false);
      expect(localStorage.getItem('mockingbird_local_moderation') ?? '').not.toContain('user1');
    });

    it('blocks on the server only and keeps the post when the server refuses', () => {
      const f = setUp();
      card(f).blockAuthorLocally(fakeEvent());
      httpMock
        .expectOne('/api/v1/accounts/1/block')
        .flush('no', { status: 500, statusText: 'Server Error' });
      expect(TestBed.inject(LocalModeration).isSuppressed(makeAccount())).toBe(false);
    });
  });

  // ------------------------------------------------------------- save as to-do

  describe('save as to-do', () => {
    interface TodoInternals {
      saveAsTodo(event: Event): void;
      todosEnabled(): boolean;
      actionNotice: WritableSignal<string | null>;
    }

    function todoInternals(f: ComponentFixture<StatusCard>): TodoInternals {
      return f.componentInstance as unknown as TodoInternals;
    }

    it('parks a local draft and publishes nothing at all', () => {
      const f = setUp();
      todoInternals(f).saveAsTodo(fakeEvent());

      // One menu click must never post — not even to an audience of one.
      expect(httpMock.match((r) => r.method === 'POST')).toHaveLength(0);
      const drafts = TestBed.inject(Drafts).drafts();
      expect(drafts).toHaveLength(1);
      expect(drafts[0].segments[0]).toContain('#todo');
      expect(drafts[0].quotedStatusId).toBe('1');
    });

    it('says what happened, and that nothing was posted', () => {
      const f = setUp();
      todoInternals(f).saveAsTodo(fakeEvent());

      expect(todoInternals(f).actionNotice()).toContain('Nothing was posted');
    });

    it('uses the account own word for a to-do', () => {
      TestBed.inject(ClientPrefs).setPkmVocabulary({ note: [], todo: ['aufgabe'], cal: [] });
      const f = setUp();
      todoInternals(f).saveAsTodo(fakeEvent());

      expect(TestBed.inject(Drafts).drafts()[0].segments[0]).toContain('#aufgabe');
    });

    it('offers nothing when the user has switched to-dos off', () => {
      TestBed.inject(ClientPrefs).setPkmVocabulary({ note: ['note'], todo: [], cal: [] });
      const f = setUp();

      expect(todoInternals(f).todosEnabled()).toBe(false);
    });
  });

  // ---------------------------------------------------------------- foreign providers (RSS)

  describe('foreign statuses', () => {
    function makeRssStatus(): Status {
      return makeStatus({
        id: 'rss:https://blog.example/feed::g1',
        provider: 'rss',
        url: 'https://blog.example/post',
        account: {
          id: 'rss:https://blog.example/feed',
          username: 'blog.example',
          acct: 'blog.example',
          display_name: 'Example Blog',
        } as never,
      });
    }

    it('shows a provider badge instead of the visibility badge', () => {
      const f = setUp(makeRssStatus());
      const el = f.nativeElement as HTMLElement;
      expect(el.querySelector('.provider-badge')?.textContent).toContain('RSS');
      expect(el.textContent).not.toContain('public');
    });

    it('replaces the action row with an external "Open original" link', () => {
      const f = setUp(makeRssStatus());
      const el = f.nativeElement as HTMLElement;
      const open = el.querySelector<HTMLAnchorElement>('a.open-original')!;
      expect(open.href).toBe('https://blog.example/post');
      expect(open.target).toBe('_blank');
      // No reply or favourite for a read-only source, and no boost: its only
      // 🔁 opens the share destinations, under the article's own name.
      expect(el.textContent).not.toContain('💬');
      expect(el.textContent).not.toContain('⭐');
      expect(el.querySelector('button[aria-label="Boost, quote or share"]')).toBeNull();
      expect(el.querySelector('button[aria-label="Share this article"]')).not.toBeNull();
    });

    it('links the author to the synthetic feed profile and the timestamp to the article thread', () => {
      const f = setUp(makeRssStatus());
      const el = f.nativeElement as HTMLElement;
      // Feed = profile: the author name routes to /accounts/rss:<feedUrl>.
      const name = el.querySelector('a.name')?.getAttribute('href') ?? '';
      expect(decodeURIComponent(name)).toBe('/accounts/rss:https://blog.example/feed');
      // RSS items are threadable now: the timestamp opens the in-app reader/thread.
      const time = el.querySelector<HTMLAnchorElement>('a.post-time')?.getAttribute('href') ?? '';
      expect(decodeURIComponent(time)).toBe('/statuses/rss:https://blog.example/feed::g1');
    });

    it('offers an in-app "View thread" link for the article and its comments', () => {
      const f = setUp(makeRssStatus());
      const el = f.nativeElement as HTMLElement;
      const view = Array.from(el.querySelectorAll<HTMLAnchorElement>('a.action')).find((a) =>
        a.textContent?.includes('View thread'),
      );
      expect(decodeURIComponent(view?.getAttribute('href') ?? '')).toBe(
        '/statuses/rss:https://blog.example/feed::g1?reader=0',
      );
    });

    it('keeps normal in-app links for Mastodon statuses', () => {
      const f = setUp(makeStatus({ id: '42' }));
      const el = f.nativeElement as HTMLElement;
      expect(el.querySelector('a.name')?.getAttribute('href')).toBe('/accounts/1');
      expect(el.querySelector('a.open-original')).toBeNull();
      expect(el.textContent).toContain('💬');
    });

    it('Bluesky posts get reply/boost/favourite plus Open original, but no Mastodon extras', async () => {
      seedBskySession({
        service: 'https://bsky.social',
        handle: 'me.bsky.social',
        did: 'did:plc:me',
        accessJwt: 'access',
        refreshJwt: 'refresh',
      });
      const f = setUp(
        makeStatus({
          id: 'bsky:at://did:plc:x/app.bsky.feed.post/1',
          provider: 'bluesky',
          url: 'https://bsky.app/profile/x/post/1',
          providerRef: {
            uri: 'at://did:plc:x/app.bsky.feed.post/1',
            cid: 'c',
            likeUri: null,
            repostUri: null,
            replyRoot: { uri: 'at://did:plc:x/app.bsky.feed.post/1', cid: 'c' },
            replyParentUri: null,
            externalUri: null,
          },
        }),
      );
      const el = f.nativeElement as HTMLElement;
      expect(el.querySelector('button[title="Reply"]')).toBeTruthy();
      const share = el.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]');
      expect(share).toBeTruthy();
      share!.click();
      f.detectChanges();
      await waitForShare(f);
      expect(el.querySelector('app-share-dialog .choices')?.textContent).toContain('Boost');
      expect(el.querySelector('app-share-dialog .choices')?.textContent).toContain('Quote');
      expect(el.querySelector('button[title="Favourite"]')).toBeTruthy();
      expect(el.querySelector('a.open-original')).toBeTruthy();
      // Bookmark is now a Bluesky-native action; Mastodon-only actions stay hidden.
      expect(el.querySelector('button[title="Bookmark"]')).not.toBeNull();
      expect(el.querySelector('button[title="Quote"]')).toBeNull();
      expect(el.querySelector('button[title="Translate"]')).toBeNull();
      expect(el.querySelector('.provider-badge')?.textContent).toContain('Bluesky');
    });

    it('reports a Bluesky post through its native moderation service', async () => {
      seedBskySession({
        service: 'https://bsky.social',
        did: 'did:plc:me',
        handle: 'me.bsky.social',
        accessJwt: 'access-jwt',
        refreshJwt: 'refresh-jwt',
      });
      const ref = {
        uri: 'at://did:plc:them/app.bsky.feed.post/1',
        cid: 'post-cid',
        likeUri: null,
        repostUri: null,
        replyRoot: { uri: 'at://did:plc:them/app.bsky.feed.post/1', cid: 'post-cid' },
        replyParentUri: null,
        externalUri: null,
      };
      const f = setUp(
        makeStatus({
          id: `bsky:${ref.uri}`,
          provider: 'bluesky',
          account: makeAccount('bsky:did:plc:them'),
          providerRef: ref,
        }),
      );
      openTools(f);
      const report = Array.from(
        (f.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button'),
      ).find((button) => button.textContent?.includes('Report post'));
      expect(report).toBeTruthy();
      report!.click();
      f.detectChanges();
      await f.whenStable();
      f.detectChanges();
      // Bluesky skips the server notice; "Report it to moderators" leads to the form.
      (f.nativeElement as HTMLElement)
        .querySelector<HTMLButtonElement>('[data-triage="report"]')!
        .click();
      f.detectChanges();
      const confirm = Array.from(
        (f.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button'),
      ).find((button) => button.textContent?.includes('Confirm report'));
      confirm!.click();

      const request = httpMock.expectOne(
        'https://bsky.social/xrpc/com.atproto.moderation.createReport',
      );
      expect(request.request.body).toMatchObject({
        subject: {
          $type: 'com.atproto.repo.strongRef',
          uri: ref.uri,
          cid: ref.cid,
        },
      });
      request.flush({});
      httpMock.expectNone('/api/v1/reports');
    });

    it('replying to a Bluesky post opens the Bluesky composer, not the Mastodon one', () => {
      TestBed.inject(BlueskySession).session.set({
        service: 'https://bsky.social',
        handle: 'me.test',
        did: 'did:plc:me',
        accessJwt: 'a',
        refreshJwt: 'r',
      });
      const f = setUp(
        makeStatus({
          id: 'bsky:at://did:plc:x/app.bsky.feed.post/1',
          provider: 'bluesky',
          url: 'https://bsky.app/profile/x/post/1',
          providerRef: {
            uri: 'at://did:plc:x/app.bsky.feed.post/1',
            cid: 'c',
            likeUri: null,
            repostUri: null,
            replyRoot: { uri: 'at://did:plc:x/app.bsky.feed.post/1', cid: 'c' },
            replyParentUri: null,
            externalUri: null,
          },
        }),
      );
      (f.nativeElement as HTMLElement)
        .querySelector<HTMLButtonElement>('button[title="Reply"]')!
        .click();
      f.detectChanges();
      const el = f.nativeElement as HTMLElement;
      expect(el.querySelector('app-bsky-reply')).toBeTruthy();
      const composer = f.debugElement.query(By.directive(Compose)).componentInstance as Compose;
      expect(composer.initialTarget()).toBe('bsky');
      expect(composer.blueskyReplyTo()?.uri).toBe('at://did:plc:x/app.bsky.feed.post/1');
    });
  });
});

// ---------------------------------------------------------------- reader mode

describe('StatusCard reader mode (expand all)', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting(), provideRouter([])],
    });
  });

  function setUpCard(status: Status): ComponentFixture<StatusCard> {
    const fixture = TestBed.createComponent(StatusCard);
    fixture.componentRef.setInput('status', status);
    fixture.detectChanges();
    return fixture;
  }

  function readerOn(fixture: ComponentFixture<StatusCard>): void {
    TestBed.inject(ClientPrefs).setFeedReader(true);
    fixture.detectChanges();
  }

  it('pre-expands content warnings', () => {
    const fixture = setUpCard(
      makeStatus({ spoiler_text: 'long post', content: '<p>the hidden essay</p>' }),
    );
    expect(fixture.nativeElement.textContent).not.toContain('the hidden essay');

    readerOn(fixture);
    expect(fixture.nativeElement.textContent).toContain('the hidden essay');
  });

  it('expands warn-filter stubs', () => {
    const fixture = setUpCard(
      makeStatus({
        content: '<p>the filtered take</p>',
        filtered: [
          {
            filter: {
              id: 'f1',
              title: 'Politics',
              context: ['home'],
              expires_at: null,
              filter_action: 'warn',
            },
            keyword_matches: null,
            status_matches: null,
          },
        ],
      }),
    );
    expect(fixture.nativeElement.textContent).toContain('Filtered: Politics');
    expect(fixture.nativeElement.textContent).not.toContain('the filtered take');

    readerOn(fixture);
    expect(fixture.nativeElement.textContent).toContain('the filtered take');
  });

  it('still respects hide-action filters', () => {
    const fixture = setUpCard(
      makeStatus({
        content: '<p>never show this</p>',
        filtered: [
          {
            filter: {
              id: 'f2',
              title: 'Muted topic',
              context: ['home'],
              expires_at: null,
              filter_action: 'hide',
            },
            keyword_matches: null,
            status_matches: null,
          },
        ],
      }),
    );
    readerOn(fixture);
    expect(fixture.nativeElement.textContent).not.toContain('never show this');
  });

  it('ignores a stale cached filter with no context array', () => {
    const fixture = setUpCard(
      makeStatus({
        content: '<p>still render this</p>',
        filtered: [{ filter: { title: 'incomplete' } }] as unknown as Status['filtered'],
      }),
    );

    expect(fixture.nativeElement.textContent).toContain('still render this');
  });
});

/**
 * AI translation (anonymous-great sprint 3).
 *
 * Two properties matter more than the rest and both get a test: an anonymous reader
 * always has the button, and model output is never rendered as HTML.
 */
describe('StatusCard — AI translation', () => {
  let httpMock: HttpTestingController;
  let translateHtml: ReturnType<typeof vi.fn>;
  /** Flipped by tests that need a connected key; the default is "not set up yet". */
  let connected = false;

  beforeEach(() => {
    localStorage.clear();
    translateHtml = vi.fn();
    connected = false;
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        provideRouter([]),
        // `targetLanguage` is part of the real service and is consulted before every
        // translation (to skip posts already in the reader's language), so the stub has
        // to answer it. These posts carry no language and are too short to detect, so
        // the same-language check declines to fire and the translation proceeds.
        { provide: AiTranslate, useValue: { translateHtml, targetLanguage: () => 'en' } },
        {
          provide: OpenRouterSession,
          useValue: { connected: () => connected, ready: () => connected },
        },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  function setUp(status = makeStatus()): ComponentFixture<StatusCard> {
    const fixture = TestBed.createComponent(StatusCard);
    fixture.componentRef.setInput('status', status);
    fixture.detectChanges();
    return fixture;
  }

  function aiButton(fixture: ComponentFixture<StatusCard>): HTMLButtonElement | null {
    return (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '[aria-label="Translate with AI"]',
    );
  }

  it('offers AI translation to an anonymous reader even with OpenRouter unconnected', () => {
    // The deliberate exception to "no upsell, no teaser": anonymous readers have no
    // other translate button, so hiding this makes the capability invisible rather
    // than merely unavailable.
    TestBed.inject(Auth).enterAnonymous();

    expect(aiButton(setUp())).not.toBeNull();
  });

  it('explains itself instead of doing nothing when OpenRouter is unconnected', async () => {
    TestBed.inject(Auth).enterAnonymous();
    const fixture = setUp();

    aiButton(fixture)!.click();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Connect OpenRouter');
    });
    // And it did not pretend to translate.
    expect(translateHtml).not.toHaveBeenCalled();
  });

  it('hides the AI button for a signed-in user on the server default', () => {
    // The spillover must not be a regression: signed-in behaviour is unchanged
    // unless the user opts in. `connected = true` matters — without it this would
    // pass merely because there is no key, proving nothing about the preference.
    connected = true;
    const auth = TestBed.inject(Auth);
    auth.setToken('a-token');
    auth.setAccount(makeAccount('me') as never);
    const fixture = setUp();

    expect(TestBed.inject(TranslationPreference).choice()).toBe('server');
    // The server's own 🌐 is still there; only the AI one is absent.
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[title="Translate"]'),
    ).not.toBeNull();
    expect(aiButton(fixture)).toBeNull();
  });

  it('shows the AI button for a signed-in user who opted in', () => {
    connected = true;
    const auth = TestBed.inject(Auth);
    auth.setToken('a-token');
    auth.setAccount(makeAccount('me') as never);
    TestBed.inject(TranslationPreference).set('ai');

    expect(aiButton(setUp())).not.toBeNull();
  });

  it('renders the translation as text, never as markup', async () => {
    // The one hard rule of this sprint. Server content goes through
    // applyMinimalMarkdown into [innerHTML], which is safe only because the server
    // sanitized it; model output has been sanitized by nobody.
    TestBed.inject(Auth).enterAnonymous();
    connected = true;
    translateHtml.mockResolvedValue({
      text: '<img src=x onerror=alert(1)> hola',
      model: 'test/model',
      target: 'Spanish',
    });
    const fixture = setUp();
    const component = fixture.componentInstance as unknown as { runAiTranslate(): Promise<void> };

    await component.runAiTranslate();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const block = element.querySelector('.ai-translation-text')!;

    // The tag is literal text in the DOM, not an element.
    expect(block.textContent).toContain('<img src=x onerror=alert(1)>');
    expect(block.querySelector('img')).toBeNull();
  });

  it('offers an AI override once and still enforces its budget', async () => {
    TestBed.inject(Auth).enterAnonymous();
    connected = true;
    translateHtml.mockResolvedValue({ text: 'Translated', model: 'm', target: 'English' });
    const fixture = setUp(
      makeStatus({ content: '<p>This is the book that we read with our friends.</p>' }),
    );
    await fixture.componentInstance.runAiTranslate();
    fixture.detectChanges();
    expect(translateHtml).not.toHaveBeenCalled();
    const button = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find(
      (b) => b.textContent?.includes('Translate anyway?'),
    );
    expect(button).toBeDefined();
    button!.click();
    await fixture.whenStable();
    expect(translateHtml).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(ClientPrefs).skipSameLanguageTranslation()).toBe(true);
    await fixture.componentInstance.runAiTranslate();
    await fixture.componentInstance.runAiTranslate();
    const budget = vi.spyOn(TestBed.inject(TranslationUsage), 'canSpend').mockReturnValue(false);
    await fixture.componentInstance.translateAnyway(fakeEvent());
    expect(budget).toHaveBeenCalledWith('openrouter');
    expect(translateHtml).toHaveBeenCalledTimes(1);
  });

  it('names the model that produced the translation', async () => {
    TestBed.inject(Auth).enterAnonymous();
    connected = true;
    translateHtml.mockResolvedValue({ text: 'hola', model: 'google/gemma', target: 'Spanish' });
    const fixture = setUp();
    const component = fixture.componentInstance as unknown as { runAiTranslate(): Promise<void> };

    await component.runAiTranslate();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('google/gemma');
    expect(text).toContain('machine translation');
  });

  it('surfaces a model failure rather than silently doing nothing', async () => {
    TestBed.inject(Auth).enterAnonymous();
    connected = true;
    translateHtml.mockRejectedValue(new Error('Your OpenRouter credits have run out.'));
    const fixture = setUp();
    const component = fixture.componentInstance as unknown as { runAiTranslate(): Promise<void> };

    await component.runAiTranslate();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('credits have run out');
  });

  it('toggles back to the original on a second click', async () => {
    TestBed.inject(Auth).enterAnonymous();
    connected = true;
    translateHtml.mockResolvedValue({ text: 'hola', model: 'm', target: 'Spanish' });
    const fixture = setUp();
    const component = fixture.componentInstance as unknown as { runAiTranslate(): Promise<void> };

    await component.runAiTranslate();
    await component.runAiTranslate();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.ai-translation')).toBeNull();
  });
});

/**
 * The link preview the server has always sent and this app ignored.
 *
 * `Status.card` has been in `models.ts` since the Mastodon shapes were written
 * and nothing rendered it until article expansion needed a card component.
 */
describe('StatusCard — link preview', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting(), provideRouter([])],
    });
  });

  function setUpCard(status: Status): ComponentFixture<StatusCard> {
    const fixture = TestBed.createComponent(StatusCard);
    fixture.componentRef.setInput('status', status);
    fixture.detectChanges();
    return fixture;
  }

  const card = {
    url: 'https://blog.example/post',
    title: 'A Linked Article',
    description: 'What it is about.',
    type: 'link' as const,
    provider_name: 'Example Blog',
    image: 'https://blog.example/cover.jpg',
  };

  it('renders a card the server supplied', () => {
    const fixture = setUpCard(makeStatus({ card }));
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-preview-card')).not.toBeNull();
    expect(el.textContent).toContain('A Linked Article');
    expect(el.textContent).toContain('Example Blog');
  });

  it('renders nothing when there is no card', () => {
    const fixture = setUpCard(makeStatus());
    expect((fixture.nativeElement as HTMLElement).querySelector('app-preview-card')).toBeNull();
  });

  it('yields to the author’s own media', () => {
    // Two pictures competing for the same glance, and the upload wins.
    const fixture = setUpCard(
      makeStatus({
        card,
        media_attachments: [
          {
            id: 'm1',
            type: 'image',
            url: 'https://example.com/a.png',
            preview_url: 'https://example.com/a.png',
            description: null,
          },
        ] as Status['media_attachments'],
      }),
    );
    expect((fixture.nativeElement as HTMLElement).querySelector('app-preview-card')).toBeNull();
  });

  it('drops the card image when images are off but keeps the text', () => {
    const fixture = setUpCard(makeStatus({ card }));
    TestBed.inject(ClientPrefs).setShowImages(false);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.preview-card-image')).toBeNull();
    expect(el.textContent).toContain('A Linked Article');
  });
});

// ---------------------------------------------------------------- tap a word (L1)

describe('StatusCard tap a word (L1)', () => {
  afterEach(() => forgetLoadedDictionaries());
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting(), provideRouter([])],
    });
  });

  function lookUpButton(status: Status): HTMLButtonElement | null {
    const fixture = TestBed.createComponent(StatusCard);
    fixture.componentRef.setInput('status', status);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector(
      'button[aria-label="Look up words"]',
    );
  }

  const japanese = () =>
    makeStatus({ content: '<p>昨日は寿司を食べなかった。</p>', language: 'ja' });

  it('offers 📖 on a post in a language the reader is learning', () => {
    TestBed.inject(ClientPrefs).setLearningLanguages(['ja']);
    expect(lookUpButton(japanese())).not.toBeNull();
  });

  it('opens the word panel, loaded on first use, when 📖 is pressed', async () => {
    TestBed.inject(ClientPrefs).setLearningLanguages(['ja']);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 404, json: async () => null })),
    );
    const fixture = TestBed.createComponent(StatusCard);
    fixture.componentRef.setInput('status', japanese());
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.word-lookup')).toBeNull();
    (el.querySelector('button[aria-label="Look up words"]') as HTMLButtonElement).click();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.querySelector('.word-lookup .words')?.textContent).toContain('寿司');
    });
    // Let the panel's dictionary load settle (the stubbed fetch has no data),
    // so nothing is still loading when this test's environment closes.
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.textContent).toContain('not available yet');
    });
    vi.unstubAllGlobals();
  });

  it('stays away for readers who are not learning the language', () => {
    expect(lookUpButton(japanese())).toBeNull();
    TestBed.inject(ClientPrefs).setLearningLanguages(['es']);
    expect(lookUpButton(japanese())).toBeNull();
  });

  it('stays away for a learning language with no dictionary yet', () => {
    TestBed.inject(ClientPrefs).setLearningLanguages(['ko']);
    expect(lookUpButton(makeStatus({ content: '<p>안녕하세요</p>', language: 'ko' }))).toBeNull();
  });
});
