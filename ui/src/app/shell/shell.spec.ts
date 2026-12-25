import { RailOutlet } from './rail-outlet';
import { PlusCatalogue } from '../accounts/mawkingbird/plus-catalogue';
import { fakePlusCatalogue } from '../testing/plus-catalogue';
import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Auth } from '../platform/session/auth';
import { MenuIndicators } from './menu-indicators';

function fakeIndicators() {
  return { start: vi.fn(), ordinary: signal(false), chat: signal(false) };
}
import { Hotkeys } from './hotkeys';
import { ClientPrefs } from '../platform/storage/client-prefs';
import { PreviewSeed } from '../accounts/first-run/preview-seed';
import { stubLocation } from '../testing/stub-location';
import { saveMisskeyIdentity } from '../connections/misskey/misskey-identity-store';
import { Server } from '../platform/http/server';
import { serverInterceptor } from '../platform/http/server.interceptor';
import { WritingZen } from '../publishing/writing-zen';
import { Shell, VERIFY_RETRY_DELAYS_MS } from './shell';
import { OnboardingLauncher } from '../accounts/onboarding/onboarding-launcher';
import {
  PlusBadgeEntitlement,
  type PlusBadgeState,
} from '../accounts/mawkingbird/plus-badge-entitlement';
import { FeatureFlags } from '../platform/build/feature-flags';
import { AppModeService } from '../platform/build/app-mode';
import { BUILD_INFO } from '../platform/build/build-info';

// Shell starts this lazy import when onboarding opens. Drain its module graph
// before Vitest disposes this environment and reuses the worker for another file.
afterAll(async () => {
  await import('../accounts/onboarding/onboarding-card');
});

class FakePlusBadgeEntitlement {
  readonly state = signal<PlusBadgeState>('free');
  readonly check = vi.fn().mockResolvedValue(undefined);
}

describe('Shell account switching', () => {
  let httpMock: HttpTestingController;
  let auth: Auth;
  let server: Server;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        // Register the real serverInterceptor so requests are prefixed with the active
        // instance — the whole point of this bug.
        provideHttpClient(withXhr(), withInterceptors([serverInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: PlusCatalogue, useFactory: fakePlusCatalogue },
        { provide: PlusBadgeEntitlement, useValue: new FakePlusBadgeEntitlement() },
        { provide: MenuIndicators, useFactory: fakeIndicators },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(Auth);
    server = TestBed.inject(Server);

    // Two saved sessions on different instances; "art" is active.
    server.setBaseUrl('https://mastodon.art');
    auth.setToken('art-token');
    server.setBaseUrl('https://mastodon.social');
    auth.setToken('social-token');
    auth.switchTo('art-token');
  });

  afterEach(() => {
    // Angular 22 renders the rails a tick later than 21 did, so their metadata
    // reads can arrive after a test's own drain. They are the same rail noise
    // drainRailRequests() already absorbs; anything else still fails verify().
    drainRailRequests();
    httpMock.verify();
  });

  function createShell() {
    const fixture = TestBed.createComponent(Shell);
    // ngOnInit verifies the active account; satisfy that request first.
    fixture.detectChanges();
    httpMock
      .expectOne('https://mastodon.art/api/v1/accounts/verify_credentials')
      .flush({ id: '1', username: 'arty' } as never);
    drainRailRequests();
    return fixture;
  }

  it('keeps Native Profiles out of the web Home menu', () => {
    const fixture = createShell();
    const nav = (fixture.nativeElement as HTMLElement).querySelector('.primary-nav')!;
    expect(nav.querySelector('a[href="/home"]')).not.toBeNull();
    expect(nav.querySelector('a[href="/home/profiles"]')).toBeNull();
    expect(nav.querySelector('details.nav-dropdown:has(a[href="/home/profiles"])')).toBeNull();
    expect(nav.querySelector('a[href="/algo"]')).not.toBeNull();
    expect(nav.querySelector('details.nav-dropdown:has(a[href="/algo/people"])')).toBeNull();
  });

  /** The rendered rails fetch trends/instance metadata; account for those requests. */
  function drainRailRequests() {
    httpMock.match(
      (r) =>
        r.url.includes('/api/v1/trends/') ||
        r.url.includes('/api/v2/instance') ||
        r.url.includes('/api/v1/followed_tags') ||
        // The server card counts the server's announcements.
        r.url.includes('/api/v1/announcements'),
    );
  }

  // Rendering the full Shell (rails and all) can exceed the default 5s timeout
  it('uses handles for empty display names and refreshes the saved name after verification', () => {
    const fixture = createShell();
    const saved = {
      id: '2',
      username: 'socialite',
      acct: 'socialite',
      url: 'https://mastodon.social/@socialite',
      display_name: '   ',
    };
    auth.sessions.update((sessions) =>
      sessions.map((session) =>
        session.token === 'social-token' ? { ...session, account: saved as never } : session,
      ),
    );
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.account-pill')?.textContent).toContain('@arty');
    expect(el.querySelector('.switch-name')?.textContent).toContain('@socialite@mastodon.social');
    const social = auth.sessions().find((session) => session.token === 'social-token')!;
    fixture.componentInstance.switchTo(social);
    httpMock
      .expectOne('https://mastodon.social/api/v1/accounts/verify_credentials')
      .flush({ ...saved, display_name: 'New pretty name' });
    expect(
      auth.sessions().find((session) => session.token === 'social-token')?.account?.display_name,
    ).toBe('New pretty name');
    expect(
      JSON.parse(localStorage.getItem('mastodon_mock_sessions')!).find(
        (session: { id: string }) => session.id === social.id,
      ).account.display_name,
    ).toBe('New pretty name');
    drainRailRequests();
  });

  it('switches to a Misskey account (tokenless, like Bluesky) and reloads', () => {
    const key = saveMisskeyIdentity(
      {
        server: 'https://misskey.design',
        userId: 'u1',
        username: 'me',
        name: null,
        avatarUrl: null,
      },
      { token: 'mk-token' },
    );
    const fixture = createShell();
    let reloaded = false;
    stubLocation({ onReload: () => (reloaded = true) });
    const choice = auth.otherSessions().find((c) => c.kind === 'misskey')!;
    expect(choice.misskeyKey).toBe(key);
    fixture.componentInstance.switchTo(choice);
    expect(auth.kind()).toBe('misskey');
    expect(auth.activeMisskeyKey()).toBe(key);
    expect(reloaded).toBe(true);
    drainRailRequests();
  });

  it('filters a long switch list and links to the full account picker', () => {
    for (const name of ['alpha', 'bravo', 'charlie', 'delta', 'echo']) {
      server.setBaseUrl(`https://${name}.example`);
      auth.setToken(`${name}-token`);
    }
    auth.sessions.update((sessions) =>
      sessions.map((s) =>
        s.server?.endsWith('.example')
          ? { ...s, account: { id: s.id, username: s.token.replace('-token', '') } as never }
          : s,
      ),
    );
    server.setBaseUrl('https://mastodon.art');
    auth.switchTo('art-token');
    const fixture = createShell();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const filter = el.querySelector<HTMLInputElement>('.switch-filter input');
    expect(filter).not.toBeNull();
    expect(el.querySelector('a.switch-all')?.getAttribute('href')).toBe('/switch-account');
    const before = el.querySelectorAll('.switch-list .switch-row').length;
    expect(before).toBe(auth.otherSessions().length);

    filter!.value = 'delta';
    filter!.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const rows = el.querySelectorAll('.switch-list .switch-row');
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain('@delta');

    filter!.value = 'nobody-here';
    filter!.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(el.querySelectorAll('.switch-list .switch-row').length).toBe(0);
    expect(el.querySelector('.switch-empty')).not.toBeNull();
    drainRailRequests();
  });

  it('keeps the plain switch list for a handful of accounts', () => {
    const fixture = createShell();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.switch-filter')).toBeNull();
    expect(el.querySelector('a.switch-all')).toBeNull();
    expect(el.querySelectorAll('.switch-list .switch-row').length).toBe(
      auth.otherSessions().length,
    );
    drainRailRequests();
  });

  it('loads account-menu avatars independently and falls back when one host fails', () => {
    const fixture = createShell();
    auth.sessions.update((sessions) =>
      sessions.map((session) =>
        session.token === 'social-token'
          ? {
              ...session,
              account: {
                id: '2',
                username: 'social',
                avatar: 'https://slow.example/avatar.png',
              } as never,
            }
          : session,
      ),
    );
    fixture.detectChanges();
    const images = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLImageElement>(
      '.switch-row img',
    );
    expect([...images].every((image) => image.getAttribute('loading') === 'eager')).toBe(true);
    const slow = [...images].find((image) => image.src.includes('slow.example'))!;
    slow.dispatchEvent(new Event('error'));
    expect(slow.src).toContain('favicon-32x32.png');
    expect([...images].filter((image) => image !== slow).every((image) => image.isConnected)).toBe(
      true,
    );
    drainRailRequests();
  });

  it('tells same-named accounts apart by server in the account menu', () => {
    const fixture = createShell();
    auth.sessions.update((sessions) =>
      sessions.map((session) =>
        session.token === 'social-token'
          ? { ...session, account: { id: '2', username: 'arty', acct: 'arty' } as never }
          : session,
      ),
    );
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.menu-current small')?.textContent).toBe('@arty@mastodon.art');
    expect(el.querySelector('.switch-name small')?.textContent).toBe('@arty@mastodon.social');
    drainRailRequests();
  });

  it('only uses the unavailable label when a saved profile has no name or handle', () => {
    const fixture = createShell();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.switch-name').textContent).toContain(
      'Account details unavailable',
    );
    const shell = fixture.componentInstance;
    expect(shell['accountName']({ username: 'local', display_name: '' } as never)).toBe('@local');
    expect(shell['accountName']({ acct: 'remote@example.social', display_name: '' } as never)).toBe(
      '@remote@example.social',
    );
    expect(shell['accountName']({ display_name: 'Pretty name', username: 'local' } as never)).toBe(
      'Pretty name',
    );
    drainRailRequests();
  });

  it('renders the two menu signals independently', () => {
    const fixture = createShell();
    const indicators = TestBed.inject(MenuIndicators);
    indicators.chat.set(true);
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('a[href="/conversations"] .activity-dot'),
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector('a[href="/notifications"] .activity-dot'),
    ).toBeNull();
    indicators.ordinary.set(true);
    indicators.chat.set(false);
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('a[href="/notifications"] .activity-dot'),
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector('a[href="/conversations"] .activity-dot'),
    ).toBeNull();
    drainRailRequests();
  });
  it('keeps both menu signals on their Mastodon tabs and off the other modes', () => {
    const fixture = createShell();
    const indicators = TestBed.inject(MenuIndicators);
    indicators.chat.set(true);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('a[href="/conversations"] .activity-dot')).toBeTruthy();
    expect(host.querySelector('a[href="/notifications"] .activity-dot')).toBeNull();
    indicators.ordinary.set(true);
    indicators.chat.set(false);
    fixture.detectChanges();
    expect(host.querySelector('a[href="/notifications"] .activity-dot')).toBeTruthy();

    // Outside Mastodon the dots have no tab to sit on, and none is borrowed.
    TestBed.inject(AppModeService).set('rss');
    fixture.detectChanges();
    expect(host.querySelector('.primary-nav .activity-dot')).toBeNull();
    drainRailRequests();
  });

  // on a loaded machine; the work is synchronous, just heavy.
  it('switching restores the target instance and verifies against it', { timeout: 20_000 }, () => {
    const fixture = createShell();
    const social = auth.sessions().find((s) => s.token === 'social-token')!;

    fixture.componentInstance.switchTo(social);

    // Must hit mastodon.social — not the previously-active mastodon.art.
    const req = httpMock.expectOne('https://mastodon.social/api/v1/accounts/verify_credentials');
    req.flush({ id: '2', username: 'socialite' } as never);

    expect(auth.token()).toBe('social-token');
    expect(server.baseUrl()).toBe('https://mastodon.social');
  });

  it(
    'offers one Add account entry that asks for the network in a dialog',
    { timeout: 20_000 },
    () => {
      const fixture = createShell();
      fixture.detectChanges();
      drainRailRequests();
      const root = fixture.nativeElement as HTMLElement;
      expect(root.textContent).toContain('+ Add account');
      expect(root.textContent).not.toContain('+ Add Mastodon account');
      expect(root.textContent).not.toContain('+ Add Bluesky account');

      const add = Array.from(root.querySelectorAll<HTMLButtonElement>('button.menu-action')).find(
        (button) => button.textContent?.includes('+ Add account'),
      )!;
      add.click();
      fixture.detectChanges();
      const hrefs = Array.from(
        root.querySelectorAll<HTMLAnchorElement>('app-add-account-dialog a.door'),
      ).map((a) => a.getAttribute('href'));
      expect(hrefs).toContain('login/mastodon?add=1');
      expect(hrefs).toContain('login/bluesky?add=1');
    },
  );

  /** Drive a switch to the social account and have its instance reject the token. */
  function failSwitchToSocial(): any {
    const fixture = createShell();
    const cmp = fixture.componentInstance as any;
    const social = auth.sessions().find((s) => s.token === 'social-token')!;
    cmp.switchTo(social);
    httpMock
      .expectOne('https://mastodon.social/api/v1/accounts/verify_credentials')
      .flush('nope', { status: 401, statusText: 'Unauthorized' });
    return cmp;
  }

  it(
    'a failed switch reverts to the previous account and keeps the session',
    { timeout: 20_000 },
    () => {
      const cmp = failSwitchToSocial();

      // Reverted, not logged out: still on the art account and server.
      expect(auth.token()).toBe('art-token');
      expect(server.baseUrl()).toBe('https://mastodon.art');
      // The rejected session is NOT deleted.
      expect(auth.sessions().some((s) => s.token === 'social-token')).toBe(true);
      // The user gets an actionable dialog, not a toast that leaves them stuck.
      expect(cmp.deadSession()?.token).toBe('social-token');
    },
  );

  it(
    'a switch that hits full storage releases the switch lock, so trying again works',
    { timeout: 20_000 },
    () => {
      const fixture = createShell();
      const cmp = fixture.componentInstance as any;
      const social = auth.sessions().find((s) => s.token === 'social-token')!;
      const original = Storage.prototype.setItem;
      const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
        this: Storage,
        key: string,
        value: string,
      ) {
        if (key === 'mastodon_mock_token')
          throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
        original.call(this, key, value);
      });

      expect(() => cmp.switchTo(social)).toThrow(/quota/);
      write.mockRestore();
      expect(cmp.switchingServer()).toBeNull();
      expect(auth.token()).toBe('art-token');

      // With room again, the same click goes through instead of being ignored.
      cmp.switchTo(social);
      httpMock.expectOne('https://mastodon.social/api/v1/accounts/verify_credentials');
      expect(auth.token()).toBe('social-token');
    },
  );

  // The bug this guards: the failed switch leaves the broken account *inactive*,
  // so the account menu's Log out (which acts on the active account) can never
  // reach it. Without this the account is unusable and undeletable.
  it('a rejected account can be removed without becoming active', { timeout: 20_000 }, () => {
    const cmp = failSwitchToSocial();

    cmp.forgetDeadSession();

    expect(auth.sessions().some((s) => s.token === 'social-token')).toBe(false);
    // The account the user was actually using is untouched.
    expect(auth.token()).toBe('art-token');
    expect(server.baseUrl()).toBe('https://mastodon.art');
    expect(cmp.deadSession()).toBeNull();
  });

  // Boot is the other half of the same trap: the stored token was rejected on
  // load and the old code called logout(), silently deleting the account.
  it('a token rejected on boot offers the dialog instead of deleting', { timeout: 20_000 }, () => {
    const fixture = TestBed.createComponent(Shell);
    fixture.detectChanges();
    httpMock
      .expectOne('https://mastodon.art/api/v1/accounts/verify_credentials')
      .flush('nope', { status: 401, statusText: 'Unauthorized' });
    drainRailRequests();
    const cmp = fixture.componentInstance as any;

    expect(cmp.deadSession()?.token).toBe('art-token');
    // The saved session survives, so Reauthenticate has something to refresh.
    expect(auth.sessions().some((s) => s.token === 'art-token')).toBe(true);
    // ...but the known-bad token is no longer active.
    expect(auth.token()).toBeNull();
  });

  // A household board on Wi-Fi drops a request now and then; the browser reports
  // status 0 (Firefox: "CORS request did not succeed"). That says nothing about
  // the token, and used to sign the user out on every flaky boot.
  it('a boot verify that gets no reply retries and keeps the account', { timeout: 20_000 }, () => {
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(Shell);
      fixture.detectChanges();
      const url = 'https://mastodon.art/api/v1/accounts/verify_credentials';
      httpMock.expectOne(url).error(new ProgressEvent('error'), { status: 0 });
      vi.advanceTimersByTime(VERIFY_RETRY_DELAYS_MS[0]);
      httpMock.expectOne(url).flush('busy', { status: 503, statusText: 'Service Unavailable' });
      vi.advanceTimersByTime(VERIFY_RETRY_DELAYS_MS[1]);
      httpMock.expectOne(url).flush({ id: '1', username: 'arty' } as never);
      drainRailRequests();
      const cmp = fixture.componentInstance as any;

      expect(auth.token()).toBe('art-token');
      expect(auth.account()?.username).toBe('arty');
      expect(cmp.deadSession()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it(
    'a boot verify that never gets through stays signed in, without the dialog',
    { timeout: 20_000 },
    () => {
      vi.useFakeTimers();
      try {
        const fixture = TestBed.createComponent(Shell);
        fixture.detectChanges();
        const url = 'https://mastodon.art/api/v1/accounts/verify_credentials';
        httpMock.expectOne(url).error(new ProgressEvent('error'), { status: 0 });
        for (const delay of VERIFY_RETRY_DELAYS_MS) {
          vi.advanceTimersByTime(delay);
          httpMock.expectOne(url).error(new ProgressEvent('error'), { status: 0 });
        }
        drainRailRequests();
        const cmp = fixture.componentInstance as any;

        expect(auth.token()).toBe('art-token');
        expect(auth.sessions().some((s) => s.token === 'art-token')).toBe(true);
        expect(cmp.deadSession()).toBeNull();
      } finally {
        vi.useRealTimers();
      }
    },
  );

  it('a 401 after a dropped reply still offers the dialog', { timeout: 20_000 }, () => {
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(Shell);
      fixture.detectChanges();
      const url = 'https://mastodon.art/api/v1/accounts/verify_credentials';
      httpMock.expectOne(url).error(new ProgressEvent('error'), { status: 0 });
      vi.advanceTimersByTime(VERIFY_RETRY_DELAYS_MS[0]);
      httpMock.expectOne(url).flush('nope', { status: 401, statusText: 'Unauthorized' });
      drainRailRequests();
      const cmp = fixture.componentInstance as any;

      expect(cmp.deadSession()?.token).toBe('art-token');
      expect(auth.token()).toBeNull();
      // A 401 is final: no further retry.
      vi.advanceTimersByTime(60_000);
      httpMock.expectNone(url);
      // The rails refresh on their own timers meanwhile; not under test here.
      drainRailRequests();
    } finally {
      vi.useRealTimers();
    }
  });

  it('a switch whose server does not answer reverts without calling the account dead', () => {
    const fixture = createShell();
    const cmp = fixture.componentInstance as any;
    const social = auth.sessions().find((s) => s.token === 'social-token')!;
    cmp.switchTo(social);
    httpMock
      .expectOne('https://mastodon.social/api/v1/accounts/verify_credentials')
      .error(new ProgressEvent('error'), { status: 0 });

    expect(auth.token()).toBe('art-token');
    expect(server.baseUrl()).toBe('https://mastodon.art');
    expect(auth.sessions().some((s) => s.token === 'social-token')).toBe(true);
    expect(cmp.deadSession()).toBeNull();
  });

  it('reauthenticating points at the dead account instance without activating it', () => {
    auth.prepareReauth('social-token');

    // Login opens against the account's own host...
    expect(server.baseUrl()).toBe('https://mastodon.social');
    // ...but the known-bad token is not active, or every request would 401.
    expect(auth.token()).toBeNull();
    // The session survives, so cancelling the login leaves it in the switcher.
    expect(auth.sessions().some((s) => s.token === 'social-token')).toBe(true);
  });

  it(
    'boots Anonymous without verifying credentials and preserves saved sessions',
    { timeout: 20_000 },
    () => {
      auth.enterAnonymous('https://mastodon.social');

      const fixture = TestBed.createComponent(Shell);
      fixture.detectChanges();

      httpMock.expectNone('https://mastodon.social/api/v1/accounts/verify_credentials');
      drainRailRequests();
      expect(auth.sessions().map((session) => session.token)).toEqual([
        'art-token',
        'social-token',
      ]);
      expect(auth.account()?.display_name).toBe('Anonymous');
      expect(fixture.nativeElement.querySelector('.login-nav')).toBeNull();
      expect(fixture.nativeElement.textContent).not.toContain('+ Add an account');
      // Observability now sits in Even more, behind this row (Explore, Sprint 5).
      expect(fixture.nativeElement.textContent).toContain('Even more…');
      const findFriends = fixture.nativeElement.querySelector(
        'a[href="/find-friends"]',
      ) as HTMLAnchorElement;
      expect(findFriends.textContent).toContain('Find Friends');
      expect(fixture.nativeElement.querySelector('.anonymous-post-login')).toBeNull();
      // Anonymous has one rail card of its own: the way back to its own profile.
      expect(
        fixture.nativeElement.querySelector('app-profile-stack .stack')?.textContent,
      ).toContain('Anonymous');
    },
  );

  it('hides the Canary destination from the More menu on the Canary build', () => {
    const fixture = createShell();
    const component = fixture.componentInstance as unknown as { isCanary: boolean };
    component.isCanary = true;
    fixture.detectChanges();
    drainRailRequests();

    const links = [...(fixture.nativeElement as HTMLElement).querySelectorAll('a')];
    expect(links.some((link) => link.textContent?.includes('Canary'))).toBe(false);
  });

  it('marks the test deployment with a permanent banner', () => {
    const fixture = createShell();
    const component = fixture.componentInstance as unknown as { isTest: boolean };
    component.isTest = true;
    fixture.detectChanges();
    drainRailRequests();

    const banner = fixture.nativeElement.querySelector('.test-build-banner') as HTMLElement | null;
    expect(banner?.textContent).toContain('nothing here is real');
    // Says where the real app is, because the reader who needs this banner is
    // the one who thought they were already there.
    expect(banner?.querySelector('a')?.getAttribute('href')).toBe('https://mawkingbird.com/');
  });

  it('hides the plan badge entirely when Plus is flagged off', () => {
    // Shipped broken: the flag defaults to `test`, so production showed a
    // "Free" badge whose card pitched a $30/year subscription and linked to a
    // route the guard bounced. Off means the badge is not there at all.
    TestBed.inject(FeatureFlags).setState('mawkingbird-plus', 'off');
    const fixture = createShell();

    expect(fixture.nativeElement.querySelector('.plan-badge')).toBeNull();
    expect(fixture.nativeElement.querySelector('.plan-popover')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('a year');
  });

  it('links the Free and Plus plan badges to an accurate benefits card', () => {
    // The badge only renders where Plus can actually be bought; see the flag
    // test below.
    TestBed.inject(FeatureFlags).setState('mawkingbird-plus', 'production');
    const fixture = createShell();
    const plan = TestBed.inject(PlusBadgeEntitlement) as unknown as FakePlusBadgeEntitlement;
    const badge = () => fixture.nativeElement.querySelector('.plan-badge') as HTMLButtonElement;
    const popover = fixture.nativeElement.querySelector('.plan-popover') as HTMLElement;

    expect(badge().textContent).toContain('Free');
    // The badge no longer navigates: it discloses. The link to the Plus page is
    // inside the card, where a pointer can actually reach it.
    expect(badge().tagName).toBe('BUTTON');
    expect(popover.querySelector('.plan-cta')?.getAttribute('href')).toBe(
      '/settings/mawkingbird-plus',
    );
    expect(popover.textContent).toContain('Mawkingbird Free');
    // The free column is shown to a free reader and the Plus column beside it,
    // so the badge is a comparison. No numbers: the popover has no room to say
    // what "60 a minute" means, and a number nobody can scale is worse than a
    // plain sentence. They live on /plans.
    expect(popover.textContent).toContain('A couple of full articles a day');
    expect(popover.textContent).toContain('Open as many as you like');
    expect(popover.textContent).toContain('$42.00 / 1 year');

    // The card is a disclosure, not a hover popover: it opens on click and
    // survives the pointer leaving the badge, which is the whole point of the
    // change. Nothing but an explicit dismissal closes it.
    expect(badge().getAttribute('aria-expanded')).toBe('false');
    expect(popover.classList.contains('plan-popover-open')).toBe(false);

    badge().click();
    fixture.detectChanges();
    expect(badge().getAttribute('aria-expanded')).toBe('true');
    expect(popover.classList.contains('plan-popover-open')).toBe(true);

    // Escape closes it and hands focus back to the badge.
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(popover.classList.contains('plan-popover-open')).toBe(false);
    expect(document.activeElement).toBe(badge());

    // An outside click closes it too.
    badge().click();
    fixture.detectChanges();
    expect(popover.classList.contains('plan-popover-open')).toBe(true);
    document.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    fixture.detectChanges();
    expect(popover.classList.contains('plan-popover-open')).toBe(false);

    plan.state.set('plus');
    fixture.detectChanges();

    expect(badge().textContent).toContain('Plus');
    expect(popover.textContent).toContain('your subscription is active');
    // A subscriber is told what they have, not what they are missing.
    expect(popover.textContent).not.toContain('A couple of full articles a day');
    expect(popover.textContent).toContain('Open as many as you like');
    drainRailRequests();
  });

  it('shows no such banner on production or canary', () => {
    const fixture = createShell();
    fixture.detectChanges();
    drainRailRequests();

    expect(fixture.nativeElement.querySelector('.test-build-banner')).toBeNull();
  });

  // Starter Kits and "Find my friends" were separate rows here until they were
  // collapsed into the Find Friends hub; this asserts the surviving entry point.
  it('always includes Find Friends in the More menu for signed-in users', () => {
    const fixture = createShell();
    const link = fixture.nativeElement.querySelector(
      'a[href="/find-friends"]',
    ) as HTMLAnchorElement;
    const canary = fixture.nativeElement.querySelector('a[href="canary/"]') as HTMLAnchorElement;

    expect(link.textContent).toContain('Find Friends');
    expect(canary.textContent).toContain('Canary');
  });

  it('lists Site News just above Help, and leaves Pastes and Links to Write', () => {
    TestBed.inject(FeatureFlags).setState('pastebin', 'production');
    TestBed.inject(FeatureFlags).setState('links', 'production');
    const fixture = createShell();
    const menu = fixture.nativeElement.querySelector('details.more-menu') as HTMLElement;
    // Static sites outside the app: base-relative plain hrefs, not routerLinks.
    const news = menu.querySelector('a[href="news/"]:not([routerLink])') as HTMLAnchorElement;
    expect(news.textContent?.trim()).toBe('Site News');
    expect(news.nextElementSibling?.getAttribute('href')).toBe('help/');
    expect(menu.querySelector('a[href="/pastes"]')).toBeNull();
    expect(menu.querySelector('a[href="/links"]')).toBeNull();
  });

  /** The … menu's rows, in order, as a reader scans them. */
  function moreRows(fixture: ReturnType<typeof createShell>): string[] {
    const panel = fixture.nativeElement.querySelector(
      'details.more-menu .menu-panel',
    ) as HTMLElement;
    return [...panel.querySelectorAll('a, button')].map((el) =>
      (el.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );
  }

  /**
   * LOCKED (owner, 2026-11-26; spec/sprint/explore-2026-11.md, Sprint 5). The …
   * menu is full, and rows were added and removed without asking. Changing
   * this list needs the owner's say-so; new features go in Even more.
   */
  it('keeps the … menu to its agreed rows, signed in', () => {
    const fixture = createShell();
    expect(moreRows(fixture)).toEqual([
      'Settings',
      'Likes, bookmarks, history',
      'Write',
      'Scheduled posts',
      'Find Friends',
      'Invites',
      'Tools…',
      'Even more…',
      'My server mastodon.art',
      'Site News',
      'Help',
      // This test build is not canary, and has the mock server's tooling.
      'Canary ↗',
      'Faults',
      'API Docs ↗',
    ]);
    drainRailRequests();
  });

  it('opens Tools from the … menu, closing the menu', () => {
    const fixture = createShell();
    const menu = fixture.nativeElement.querySelector('details.more-menu') as HTMLDetailsElement;
    menu.open = true;
    const entry = [...menu.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Tools…',
    ) as HTMLButtonElement;
    entry.click();
    fixture.detectChanges();
    expect(menu.open).toBe(false);
    // The dialog itself is deferred and has its own spec (tools-menu.spec.ts).
    expect((fixture.componentInstance as unknown as { toolsOpen(): boolean }).toolsOpen()).toBe(
      true,
    );
  });

  it('opens Even more from the … menu, closing the menu, and onboarding from there', () => {
    const fixture = createShell();
    const menu = fixture.nativeElement.querySelector('details.more-menu') as HTMLDetailsElement;
    menu.open = true;
    const entry = [...menu.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Even more…',
    ) as HTMLButtonElement;
    entry.click();
    fixture.detectChanges();
    expect(menu.open).toBe(false);
    const dialog = fixture.nativeElement.querySelector('app-even-more') as HTMLElement;
    expect(dialog).not.toBeNull();
    expect(dialog.querySelector('a[href="/observability"]')).not.toBeNull();

    const onboarding = [...dialog.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Onboarding',
    ) as HTMLButtonElement;
    onboarding.click();
    fixture.detectChanges();
    expect(TestBed.inject(OnboardingLauncher).mode()).toBe('menu');
    expect(fixture.nativeElement.querySelector('app-even-more')).toBeNull();
    drainRailRequests();
  });
  it(
    'hides the old account content throughout a slow verification and restores it on failure',
    { timeout: 20000 },
    () => {
      const fixture = createShell();
      const social = auth.sessions().find((session) => session.token === 'social-token')!;
      fixture.componentInstance.switchTo(social);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.switching-server').textContent).toContain(
        'mastodon.social',
      );
      expect(fixture.nativeElement.querySelector('.topbar').closest('[hidden]')).not.toBeNull();
      httpMock
        .expectOne('https://mastodon.social/api/v1/accounts/verify_credentials')
        .flush('No', { status: 401, statusText: 'Unauthorized' });
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.switching-server')).toBeNull();
      expect(fixture.nativeElement.querySelector('.topbar').closest('[hidden]')).toBeNull();
      drainRailRequests();
    },
  );
});

/**
 * The two zens are different features and the shell is where that shows.
 *
 * Global zen (`ClientPrefs.zenMode`) drops the rails and keeps the header and
 * footer. Writing zen drops everything. The interesting case is both at once:
 * writing zen hides a strict superset, so the result must be indistinguishable
 * from writing zen alone.
 */
@Component({
  selector: 'app-page-rail',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '<p class="page-rail">page rail</p>',
})
class PageRail {}

describe('Shell app-mode nav', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr(), withInterceptors([serverInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: PlusCatalogue, useFactory: fakePlusCatalogue },
        { provide: PlusBadgeEntitlement, useValue: new FakePlusBadgeEntitlement() },
        { provide: MenuIndicators, useFactory: fakeIndicators },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    TestBed.inject(Auth).mode.set('anonymous');
  });

  afterEach(() => {
    httpMock.match(() => true);
    httpMock.verify();
  });

  function render() {
    const fixture = TestBed.createComponent(Shell);
    fixture.detectChanges();
    return fixture;
  }

  function tabs(fixture: ReturnType<typeof render>): string[] {
    const nav = (fixture.nativeElement as HTMLElement).querySelector('.primary-nav')!;
    return [...nav.children].map((child) =>
      child.tagName === 'APP-MODE-SWITCH' ? 'switch' : (child.getAttribute('href') ?? ''),
    );
  }

  it('keeps the … menu to its agreed rows, for Anonymous (locked; see the signed-in case)', () => {
    TestBed.inject(Server).baseUrl.set('https://mastodon.social');
    const panel = render().nativeElement.querySelector(
      'details.more-menu .menu-panel',
    ) as HTMLElement;
    const rows = [...panel.querySelectorAll('a, button')].map((el) =>
      (el.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );
    expect(rows).toEqual([
      'Settings',
      'Bookmarks, history',
      'Write',
      'Find Friends',
      'Invites',
      'Tools…',
      'Even more…',
      'My server mastodon.social',
      'Site News',
      'Help',
      // This test build is not canary, and has the mock server's tooling.
      'Canary ↗',
      'Faults',
      'API Docs ↗',
    ]);
  });

  it('leaves Videos, Watch parties, Manage RSS feeds and Drafts out of the ... menu', () => {
    const host = render().nativeElement as HTMLElement;
    const links = [...host.querySelectorAll('.menu-panel a')].map((a) => a.getAttribute('href'));
    // The YouTube and Fedi Video apps, in the switcher (owner, 2026-11-27).
    expect(links).not.toContain('/videos');
    expect(links).not.toContain('/videos/parties');
    // Manage is RSS's tab; Drafts is Write's Manage button.
    expect(links).not.toContain('/settings/rss');
    expect(links).not.toContain('/drafts');
    expect(links).toContain('/write');
  });

  it('keeps Drafts reachable from the ... menu when Write is switched off', () => {
    TestBed.inject(FeatureFlags).setState('write', 'off');
    const host = render().nativeElement as HTMLElement;
    const links = [...host.querySelectorAll('.menu-panel a')].map((a) => a.getAttribute('href'));
    expect(links).toContain('/drafts');
    expect(links).not.toContain('/write');
  });

  it('puts Home first and the switcher last in every mode', () => {
    const fixture = render();
    const mode = TestBed.inject(AppModeService);
    const login = TestBed.inject(Auth).shouldOfferLogin ? ['/login'] : [];

    const mastodon = tabs(fixture);
    expect(mastodon[0]).toBe('/home');
    expect(mastodon).toContain('/search');
    expect(mastodon).not.toContain('/rss');
    expect(mastodon.slice(-1 - login.length)).toEqual([...login, 'switch']);

    mode.set('rss');
    fixture.detectChanges();
    expect(tabs(fixture)).toEqual([
      '/home',
      '/rss',
      '/rss?filter=starred',
      '/bookmarks?tab=read-later&kind=rss',
      '/rss?view=kits',
      '/settings/rss',
      ...login,
      'switch',
    ]);
    expect(fixture.nativeElement.querySelector('.primary-nav').textContent).toContain('Read');

    mode.set('video');
    fixture.detectChanges();
    expect(tabs(fixture)).toEqual([
      '/home',
      // Subscriptions, the mode's landing, comes first (spec/youtube-client.md, S4).
      '/videos',
      '/videos/queue',
      '/bookmarks?view=video',
      '/videos/search',
      ...login,
      'switch',
    ]);

    mode.set('fedivideo');
    fixture.detectChanges();
    expect(tabs(fixture)).toEqual([
      '/home',
      '/videos/fedi',
      '/videos/parties',
      '/videos/search',
      ...login,
      'switch',
    ]);
  });

  it('the switcher is labelled Apps in every app mode', () => {
    const fixture = render();
    const face = () =>
      (fixture.nativeElement as HTMLElement)
        .querySelector('.mode-switch .label')!
        .textContent!.trim();
    expect(face()).toBe('Apps');
    TestBed.inject(AppModeService).set('video');
    fixture.detectChanges();
    expect(face()).toBe('Apps');
  });

  it('the switcher lists every mode and marks the current one', () => {
    TestBed.inject(AppModeService).set('rss');
    const fixture = render();
    const host = fixture.nativeElement as HTMLElement;
    const rows = [...host.querySelectorAll('app-mode-switch [popover] a')];
    // Feed management is RSS's fifth tab now, not a switcher row.
    expect(rows.map((row) => row.getAttribute('href'))).toEqual([
      '/home',
      // Blog second: the switcher is how people find it (spec/blog-mode.md).
      '/blog',
      // Crafting your feed (spec/sprint/explore-2026-11.md).
      '/explore/tags',
      '/rss',
      // YouTube, then video on the fediverse (owner, 2026-11-27).
      '/videos',
      '/videos/fedi',
      '/singles',
      '/forum',
      // Twitter to Mastodon, last (spec/sprint/unbird-2026-11.md).
      '/unbird',
      '/m/home',
    ]);
    expect(rows.filter((row) => row.getAttribute('aria-current') === 'true')).toHaveLength(1);
    expect(rows[3].getAttribute('aria-current')).toBe('true');
    expect(rows.at(-1)?.textContent?.trim()).toBe('Lite');
    expect(rows.at(-1)?.querySelector('svg[aria-hidden="true"] path')).not.toBeNull();
    expect(host.querySelector('.mode-switch')!.getAttribute('aria-label')).toBe('Apps');
  });

  it('gives a focused mini-app only Home and its own tabs, without switcher or rails', async () => {
    const router = TestBed.inject(Router);
    router.resetConfig([{ path: '**', component: PageRail }]);
    const fixture = render();
    await router.navigateByUrl('/twitter-to-mastodon/invite');
    fixture.detectChanges();

    expect(tabs(fixture)).toEqual(['/home', '/twitter-to-mastodon', '/twitter-to-mastodon/invite']);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.primary-nav a[aria-current="page"]')?.getAttribute('href')).toBe(
      '/twitter-to-mastodon/invite',
    );
    expect(host.querySelector('.rail-left')).toBeNull();
    expect(host.querySelector('.rail-right')).toBeNull();
    // The account menu and the … menu are the app's own, unchanged.
    expect(host.querySelector('.more-menu')).not.toBeNull();
  });

  it('links from a topic back to Communities between Home and Builder', async () => {
    const router = TestBed.inject(Router);
    router.resetConfig([{ path: '**', component: PageRail }]);
    const fixture = render();
    await router.navigateByUrl('/plant-based-living-on-mastodon');
    fixture.detectChanges();
    expect(tabs(fixture).slice(0, 3)).toEqual([
      '/home',
      '/communities',
      '/plant-based-living-on-mastodon',
    ]);
    const link = fixture.nativeElement.querySelector(
      '.primary-nav a[href="/communities"]',
    ) as HTMLAnchorElement;
    expect(link.querySelector('svg')).not.toBeNull();
    link.click();
    await fixture.whenStable();
    expect(router.url).toBe('/communities');
  });

  it('shows a page’s own rail in place of the default, and the default again after', () => {
    const outlet = TestBed.inject(RailOutlet);
    const page = {};
    outlet.show(page, { left: { component: PageRail, labelKey: 'forum.facets.rail' } });
    const fixture = render();
    const host = fixture.nativeElement as HTMLElement;
    const left = host.querySelector('.rail-left')!;
    expect(left.querySelector('.page-rail')).not.toBeNull();
    expect(left.querySelector('app-left-rail')).toBeNull();
    expect(left.getAttribute('aria-label')).toBe('Discussion filters');
    expect(host.querySelector('.rail-right app-right-rail')).not.toBeNull();

    outlet.release(page);
    fixture.detectChanges();
    expect(left.querySelector('app-left-rail')).not.toBeNull();
  });
});

describe('Shell zen modes', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr(), withInterceptors([serverInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: PlusCatalogue, useFactory: fakePlusCatalogue },
        { provide: PlusBadgeEntitlement, useValue: new FakePlusBadgeEntitlement() },
        { provide: MenuIndicators, useFactory: fakeIndicators },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    // Anonymous: no verify_credentials, so the shell renders in one pass.
    TestBed.inject(Auth).mode.set('anonymous');
  });

  afterEach(() => {
    httpMock.match(() => true);
    httpMock.verify();
  });

  function render() {
    const fixture = TestBed.createComponent(Shell);
    fixture.detectChanges();
    return fixture;
  }

  function chrome(fixture: ReturnType<typeof render>) {
    const host = fixture.nativeElement as HTMLElement;
    return {
      header: !!host.querySelector('.topbar'),
      skipLink: !!host.querySelector('.skip-link'),
      footer: !!host.querySelector('app-app-footer'),
      leftRail: !!host.querySelector('.rail-left'),
      rightRail: !!host.querySelector('.rail-right'),
    };
  }

  it('shows the whole chrome by default', () => {
    expect(chrome(render())).toEqual({
      header: true,
      skipLink: true,
      footer: true,
      leftRail: true,
      rightRail: true,
    });
  });

  it('groups footer links by purpose and points to the maintained source and license', () => {
    const originalBuild = { ...BUILD_INFO };
    Object.assign(BUILD_INFO, {
      builtAt: '2026-11-20T23:14:00.000Z',
      commit: 'f3b7c3c0',
      commitUrl: 'https://example.com/commit/f3b7c3c0',
      runUrl: 'https://example.com/actions/runs/1',
    });
    try {
      const footer = render().nativeElement.querySelector('app-app-footer') as HTMLElement;
      const rows = [...footer.querySelectorAll('.footer-row')];
      expect(
        rows.map((row) =>
          [...row.querySelectorAll('a, button')]
            .map((link) => link.textContent?.trim())
            .join(' · '),
        ),
      ).toEqual([
        'Server rules & terms · Privacy · About & legal',
        'Source · MIT License',
        'Feedback · Fail whale',
        'Discover · Help · News · ? Keyboard',
        // Last, under the rest: desktop downloads remain available from the web app.
        'Install the app',
      ]);
      // The static help site is outside the Angular app: a base-relative plain href.
      expect(footer.querySelector('a[href="help/"]:not([routerLink])')?.textContent?.trim()).toBe(
        'Help',
      );
      // So is the static news blog (news/, built by fediblog).
      expect(footer.querySelector('a[href="news/"]:not([routerLink])')?.textContent?.trim()).toBe(
        'News',
      );
      expect(
        footer.querySelector('a[href="https://github.com/matthewdeanmartin/mawkingbird/"]'),
      ).not.toBeNull();
      expect(
        footer.querySelector(
          'a[href="https://github.com/matthewdeanmartin/mawkingbird/blob/main/LICENSE"]',
        ),
      ).not.toBeNull();
      expect(footer.querySelector('[mbContentLink]')).toBeNull();
      const built = footer.querySelector('.build-info')!;
      expect([...built.children].map((part) => part.textContent?.trim())).toEqual([
        'Built 2026-11-20',
        '·',
        'commit',
        '·',
        'build log',
      ]);
      expect([...built.querySelectorAll('a')].map((link) => link.textContent?.trim())).toEqual([
        'commit',
        'build log',
      ]);
      expect(built.querySelector('a .footer-separator')).toBeNull();
    } finally {
      Object.assign(BUILD_INFO, originalBuild);
    }
  });

  it('global zen drops the rails but keeps the header and footer', () => {
    const fixture = render();
    TestBed.inject(ClientPrefs).zenMode.set(true);
    fixture.detectChanges();

    expect(chrome(fixture)).toEqual({
      header: true,
      skipLink: true,
      footer: true,
      leftRail: false,
      rightRail: false,
    });
  });

  it('writing zen drops everything, header and footer included', () => {
    const fixture = render();
    TestBed.inject(WritingZen).enter();
    fixture.detectChanges();

    expect(chrome(fixture)).toEqual({
      header: false,
      skipLink: false,
      footer: false,
      leftRail: false,
      rightRail: false,
    });
  });

  it('both zens at once is indistinguishable from writing zen alone', () => {
    const fixture = render();
    TestBed.inject(WritingZen).enter();
    fixture.detectChanges();
    const writingZenOnly = chrome(fixture);

    TestBed.inject(ClientPrefs).zenMode.set(true);
    fixture.detectChanges();

    expect(chrome(fixture)).toEqual(writingZenOnly);
  });

  it('restores the chrome when writing zen ends', () => {
    const fixture = render();
    const zen = TestBed.inject(WritingZen);
    zen.enter();
    fixture.detectChanges();
    zen.exit();
    fixture.detectChanges();

    expect(chrome(fixture)).toEqual({
      header: true,
      skipLink: true,
      footer: true,
      leftRail: true,
      rightRail: true,
    });
  });
});

/**
 * The first-run modal, and the requirement it exists to satisfy: the visitor is
 * looking at the *app* — rails, header, footer and a real timeline — while
 * being asked whether to sign in. Its predecessor was a standalone page with
 * none of those things, which is the whole reason for sprint 2b.
 */
describe('Shell first-run modal', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr(), withInterceptors([serverInterceptor])),
        provideHttpClientTesting(),
        // The anonymous answer navigates to the kits now, so the route has to
        // exist here or every test that answers the modal logs a rejected
        // navigation. Blank component: this suite is about the shell.
        provideRouter([{ path: 'bundled-starter-kits', children: [] }]),
        { provide: PlusBadgeEntitlement, useValue: new FakePlusBadgeEntitlement() },
        { provide: MenuIndicators, useFactory: fakeIndicators },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    TestBed.inject(Auth).mode.set('anonymous');
  });

  afterEach(() => {
    httpMock.match(() => true);
    httpMock.verify();
  });

  function render() {
    const fixture = TestBed.createComponent(Shell);
    fixture.detectChanges();
    return fixture;
  }

  it('stays out of the way when no preview is running', () => {
    const host = render().nativeElement as HTMLElement;

    expect(host.querySelector('app-first-run-modal')).toBeNull();
  });

  /**
   * The shortcuts are global and navigational, so "g" then "h" would move the
   * app *behind* a modal that cannot be dismissed — leaving the visitor staring
   * at a question about a page that is no longer underneath it.
   */
  it('holds the keyboard shortcuts back until the modal is answered', () => {
    TestBed.inject(PreviewSeed).markEmpty('https://mastodon.social');
    const hotkeys = TestBed.inject(Hotkeys);
    const start = vi.spyOn(hotkeys, 'start');
    const fixture = render();

    expect(start).not.toHaveBeenCalled();

    fixture.componentInstance['answerFirstRun']('anonymous');

    expect(start).toHaveBeenCalled();
  });

  it('starts the shortcuts normally when there is no modal', () => {
    const start = vi.spyOn(TestBed.inject(Hotkeys), 'start');
    render();

    expect(start).toHaveBeenCalled();
  });

  /** Exit criterion 2: the modal appears *over the app*, not instead of it. */
  it('shows the modal over the full three-column chrome', () => {
    TestBed.inject(PreviewSeed).markEmpty('https://mastodon.social');
    const host = render().nativeElement as HTMLElement;

    expect(host.querySelector('app-first-run-modal')).not.toBeNull();
    expect(host.querySelector('.topbar')).not.toBeNull();
    expect(host.querySelector('.rail-left')).not.toBeNull();
    expect(host.querySelector('.rail-right')).not.toBeNull();
    expect(host.querySelector('app-app-footer')).not.toBeNull();
  });

  /**
   * Exit criterion 4, and the thing that makes "continue without logging in"
   * safe to treat as durable: having declined once, the visitor is never asked
   * again, so the header button is their only way in later. If this disappears,
   * anonymous becomes a dead end.
   */
  it('leaves a visible Log in button after the visitor continues anonymously', () => {
    TestBed.inject(PreviewSeed).markEmpty('https://mastodon.social');
    const fixture = render();

    fixture.componentInstance['answerFirstRun']('anonymous');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.login-nav')).not.toBeNull();
    expect(host.querySelector('app-first-run-modal')).toBeNull();
  });

  /**
   * Watching a first-time user: they answered "continue", the seeded timeline
   * vanished with the seed, and the empty state's single button did not read as
   * the next step. Staying on Home left them with nothing to do — so the answer
   * navigates to the one screen that turns a stranger into a working timeline in
   * one press, rather than to the hub that asks which method they would like.
   */
  it('takes an anonymous visitor to people they can follow', async () => {
    TestBed.inject(PreviewSeed).markEmpty('https://mastodon.social');
    const fixture = render();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    fixture.componentInstance['answerFirstRun']('anonymous');

    expect(navigate).toHaveBeenCalledWith('/bundled-starter-kits');
  });

  it('clears the seed and dismisses when the visitor continues anonymously', () => {
    const preview = TestBed.inject(PreviewSeed);
    preview.markEmpty('https://mastodon.social');
    const fixture = render();

    fixture.componentInstance['answerFirstRun']('anonymous');
    fixture.detectChanges();

    expect(preview.active).toBe(false);
    expect(TestBed.inject(Auth).isAnonymous).toBe(true);
    expect((fixture.nativeElement as HTMLElement).querySelector('app-first-run-modal')).toBeNull();
  });

  /**
   * The seed is temporary on *every* path. Someone who signs in must not find
   * an anonymous account in their switcher carrying three follows they never
   * chose — which is what made "clear it only on continue" the wrong rule.
   */
  it.each(['mastodon', 'bluesky'] as const)(
    'clears the seed before leaving for the %s login',
    (network) => {
      const preview = TestBed.inject(PreviewSeed);
      preview.markEmpty('https://mastodon.social');
      const fixture = render();
      // jsdom will not navigate and will not let `location.assign` be spied in
      // place; `stubLocation` swaps the whole object and test-setup restores it.
      const assigned: string[] = [];
      stubLocation({ onAssign: (url) => assigned.push(url) });

      fixture.componentInstance['answerFirstRun'](network);

      expect(preview.active).toBe(false);
      expect(assigned).toEqual([`login/${network}`]);
    },
  );

  it('records the choice, so the front door does not ask again', () => {
    const auth = TestBed.inject(Auth);
    auth.enterAnonymous('https://mastodon.social', { implicit: true });
    TestBed.inject(PreviewSeed).markEmpty('https://mastodon.social');
    const fixture = render();
    expect(auth.choseAnonymous).toBe(false);

    fixture.componentInstance['answerFirstRun']('anonymous');

    expect(auth.choseAnonymous).toBe(true);
  });

  it('goes back to the page that led here, undecided', () => {
    const preview = TestBed.inject(PreviewSeed);
    preview.markEmpty('https://mastodon.social', { url: '/crosspost/', title: 'Crosspost' });
    const fixture = render();
    const assigned: string[] = [];
    stubLocation({ onAssign: (url) => assigned.push(url) });

    fixture.componentInstance['answerFirstRun']('back');

    expect(assigned).toEqual(['crosspost/']);
    expect(preview.active).toBe(false);
    expect(TestBed.inject(Auth).isAuthenticated).toBe(false);
  });

  /** Signing in from a landing page never passes through the modal's own buttons. */
  it('ends the preview for someone who signed in by another door', () => {
    const preview = TestBed.inject(PreviewSeed);
    preview.markEmpty('https://mastodon.social');
    TestBed.inject(Auth).setToken('token');
    const host = render().nativeElement as HTMLElement;

    expect(host.querySelector('app-first-run-modal')).toBeNull();
    expect(preview.active).toBe(false);
  });

  /** Anonymous has to be left behind, or the login page bounces them home. */
  it('leaves the anonymous account when heading for a login page', () => {
    TestBed.inject(PreviewSeed).markEmpty('https://mastodon.social');
    const fixture = render();
    stubLocation();

    fixture.componentInstance['answerFirstRun']('mastodon');

    expect(TestBed.inject(Auth).isAuthenticated).toBe(false);
  });
});
