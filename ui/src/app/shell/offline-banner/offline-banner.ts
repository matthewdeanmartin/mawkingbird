import {
  Component,
  computed,
  DOCUMENT,
  inject,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router, RouterLink } from '@angular/router';
import { LiteMode, sustainedBad } from '../../lite/lite-mode';
import { ConnectionMeter } from '../../platform/network/connection-meter';
import { Auth } from '../../platform/session/auth';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { MbButton } from '../../design-system/button/button';
import { ConnectionState } from '../../platform/network/connection-state';
import { OutboxSummary } from '../../platform/offline/outbox-summary';
import { ReadCache } from '../../platform/offline/read-cache';
import { Server } from '../../platform/http/server';

// i18n offlineBanner.offline: You're offline. What's already on screen stays readable.
// i18n offlineBanner.checking: Checking your connection…
// i18n offlineBanner.tryNow: Try now
// i18n offlineBanner.trying: Trying…
// i18n offlineBanner.details: Details
// i18n offlineBanner.savedCopy: Showing a copy saved {{minutes}} min ago.
// i18n offlineBanner.savedCopyJustNow: Showing a copy saved just now.
// i18n offlineBanner.serverSaved: Your server didn't answer. Showing a copy saved {{age}}.
// i18n offlineBanner.serverSavedDevice: Your server didn't answer. Showing posts saved on this device.
// i18n offlineBanner.namedServerSaved: {{server}} didn't answer. Showing a copy saved {{age}}.
// i18n offlineBanner.namedServerSavedDevice: {{server}} didn't answer. Showing posts saved on this device.
// i18n offlineBanner.tryAgain: Try again
// i18n offlineBanner.dismiss: Dismiss
// i18n offlineBanner.queued: Waiting to send: {{count}}
// i18n offlineBanner.held: Outbox posts waiting for you: {{count}}
// i18n offlineBanner.review: Review
// i18n offlineBanner.liteOffer: Your connection has been slow for a while. Lite loads less and works better on it.
// i18n offlineBanner.liteSwitch: Switch to Lite
// i18n offlineBanner.liteNotNow: Not now

/**
 * The calm replacement for the fail whale when the problem is the reader's
 * own connection. It sits at the bottom of the window and covers nothing:
 * posts already loaded can still be read, drafts still typed. The whale is
 * kept for the case it was built for — a server that is down while the
 * network works.
 */
@Component({
  selector: 'app-offline-banner',
  imports: [MbButton, RouterLink, TranslocoPipe],
  template: `
    @if (surface(); as s) {
      @if (s === 'offline' || s === 'checking') {
        <div class="banner" role="status" [attr.data-surface]="s">
          <span>{{ 'offlineBanner.' + s | transloco }}</span>
          @if (s === 'offline' && savedMinutes() !== null) {
            <span>{{
              savedMinutes() === 0
                ? ('offlineBanner.savedCopyJustNow' | transloco)
                : ('offlineBanner.savedCopy' | transloco: { minutes: savedMinutes() })
            }}</span>
          }
          @if (s === 'offline' && outbox.waiting()) {
            <a routerLink="/outbox">{{
              'offlineBanner.queued' | transloco: { count: outbox.waiting() }
            }}</a>
          }
          @if (s === 'offline') {
            <button
              mbButton
              variant="outline"
              size="small"
              type="button"
              [disabled]="trying()"
              (click)="tryNow()"
            >
              {{ (trying() ? 'offlineBanner.trying' : 'offlineBanner.tryNow') | transloco }}
            </button>
          }
          <a mbButton variant="link" size="small" routerLink="/connection">{{
            'offlineBanner.details' | transloco
          }}</a>
        </div>
      } @else if (readCache.stale(); as copy) {
        <div class="banner" role="status" data-surface="saved">
          @if (serverName(copy.url); as server) {
            <span>{{
              copy.savedAt === null
                ? ('offlineBanner.namedServerSavedDevice' | transloco: { server })
                : ('offlineBanner.namedServerSaved' | transloco: { server, age: age(copy.savedAt) })
            }}</span>
          } @else {
            <span>{{
              copy.savedAt === null
                ? ('offlineBanner.serverSavedDevice' | transloco)
                : ('offlineBanner.serverSaved' | transloco: { age: age(copy.savedAt) })
            }}</span>
          }
          <button mbButton variant="outline" size="small" type="button" (click)="reload()">
            {{ 'offlineBanner.tryAgain' | transloco }}
          </button>
          <button
            mbButton
            variant="link"
            size="small"
            type="button"
            (click)="readCache.stale.set(null)"
          >
            {{ 'offlineBanner.dismiss' | transloco }}
          </button>
        </div>
      } @else if (liteOffer()) {
        <div class="banner" role="status" data-surface="lite">
          <span>{{ 'offlineBanner.liteOffer' | transloco }}</span>
          <button mbButton size="small" type="button" (click)="switchToLite()">
            {{ 'offlineBanner.liteSwitch' | transloco }}
          </button>
          <button mbButton variant="link" size="small" type="button" (click)="lite.dismissOffer()">
            {{ 'offlineBanner.liteNotNow' | transloco }}
          </button>
        </div>
      } @else if (outbox.held()) {
        <div class="banner" role="status" data-surface="held">
          <span>{{ 'offlineBanner.held' | transloco: { count: outbox.held() } }}</span>
          <a mbButton variant="outline" size="small" routerLink="/outbox">{{
            'offlineBanner.review' | transloco
          }}</a>
        </div>
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    .banner {
      position: fixed;
      inset-inline: 16px;
      inset-block-end: calc(16px + env(safe-area-inset-bottom, 0px));
      z-index: 900;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 8px 12px;
      max-inline-size: 560px;
      margin-inline: auto;
      padding: 10px 16px;
      border: 1px solid var(--border);
      border-inline-start: 4px solid var(--ds-error-text);
      border-radius: 14px;
      background: var(--col-bg);
      color: var(--text);
      box-shadow: 0 8px 28px rgb(15 20 25 / 16%);
      font-size: 14px;
    }
    .banner[data-surface='lite'] {
      border-inline-start-color: var(--ds-warning-text);
    }
    .banner[data-surface='saved'],
    .banner[data-surface='held'] {
      border-inline-start-color: var(--ds-warning-text);
    }
    .banner[data-surface='checking'] {
      border-inline-start-color: var(--ds-warning-text);
    }
  `,
})
export class OfflineBanner {
  private readonly state = inject(ConnectionState);
  protected readonly surface = this.state.surface;
  protected readonly trying = signal(false);
  protected readonly outbox = inject(OutboxSummary);
  protected readonly readCache = inject(ReadCache);
  /** Minutes since the oldest saved copy on screen was saved, or null when nothing is a copy. */
  protected readonly savedMinutes = computed(() => {
    const savedAt = this.readCache.servedSavedAt();
    return savedAt === null ? null : Math.max(0, Math.round((Date.now() - savedAt) / 60_000));
  });

  protected readonly lite = inject(LiteMode);
  private readonly meter = inject(ConnectionMeter);
  private readonly auth = inject(Auth);
  private readonly server = inject(Server);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly document = inject(DOCUMENT);

  constructor() {
    // The note is about the page it appeared on.
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart) this.readCache.stale.set(null);
    });
  }

  /** The host that failed to answer, so the reader knows which account's server it was. */
  protected serverName(url: string): string | null {
    try {
      // Most reads are still relative here: the home server is added later.
      return new URL(url, this.server.baseUrl() || undefined).hostname || null;
    } catch {
      return null;
    }
  }

  /** "2 hours ago", in the reader's language. */
  protected age(savedAt: number): string {
    const minutes = Math.max(0, Math.round((Date.now() - savedAt) / 60_000));
    const [value, unit]: [number, Intl.RelativeTimeFormatUnit] =
      minutes < 60
        ? [minutes, 'minute']
        : minutes < 24 * 60
          ? [Math.round(minutes / 60), 'hour']
          : [Math.round(minutes / (24 * 60)), 'day'];
    return new Intl.RelativeTimeFormat(this.transloco.getActiveLang()).format(-value, unit);
  }

  protected reload(): void {
    this.document.defaultView?.location.reload();
  }

  /**
   * Offer Lite (moved here from Sprint 3) once the connection has been bad for
   * a couple of minutes running — not on the first slow request — to a
   * Mastodon reader who isn't already in Lite and hasn't said "Not now" this
   * session.
   */
  protected readonly liteOffer = computed(
    () =>
      !this.lite.on() &&
      !this.lite.offerDismissed() &&
      (this.auth.kind() === 'mastodon' || this.auth.isBlueskyPrimary) &&
      this.meter.bad() &&
      sustainedBad(this.meter.historySnapshot(), Date.now()),
  );

  protected switchToLite(): void {
    this.lite.enter(this.router.url);
  }

  protected async tryNow(): Promise<void> {
    this.trying.set(true);
    try {
      await this.state.retryNow();
    } finally {
      this.trying.set(false);
    }
  }
}
