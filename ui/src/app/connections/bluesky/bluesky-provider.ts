import { inject, Injectable, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, defer, map, Observable, of, throwError } from 'rxjs';
import { HomeDiagnostics, httpErrorCode } from '../../feeds/home-diagnostics';
import { FeedPage, FeedProvider, lastPage } from '../provider';
import { adaptFeedItem } from './bluesky-adapter';
import { BlueskyApi } from './bluesky-api';
import { BlueskySession } from './bluesky-session';
import { BlueskySignInRequiredError } from './bluesky-auth-error';
import { BlueskyModerationState } from './bluesky-moderation-state';
import { filterHomeFeed } from './bluesky-reading-prefs';

/**
 * Bluesky as a home-timeline source: pages `app.bsky.feed.getTimeline` with its
 * cursor and adapts each item to a Mastodon-shaped Status. A fetch failure
 * (expired refresh token, network) surfaces in `errors` and propagates to the
 * aggregator, which logs it and preserves the other networks' posts.
 */
@Injectable({ providedIn: 'root' })
export class BlueskyProvider implements FeedProvider {
  private api = inject(BlueskyApi);
  private session = inject(BlueskySession);
  private diagnostics = inject(HomeDiagnostics);
  private moderationState = inject(BlueskyModerationState);

  readonly id = 'bluesky' as const;
  readonly label = 'Bluesky';
  readonly badge = '🦋 Bsky';
  readonly linked = this.session.linked;
  readonly errors = signal<string[]>([]);
  readonly authenticationFailed = signal(false);

  private cursor: string | null = null;
  private exhausted = false;

  reset(): void {
    this.cursor = null;
    this.exhausted = false;
    // A signed-out session stays signed out until a request succeeds. Clearing
    // it on every reload made Home's warning flash and vanish when the
    // Mastodon half of the feed reloaded.
    if (!this.authenticationFailed()) this.errors.set([]);
  }

  fetchPage(): Observable<FeedPage> {
    if (this.exhausted) {
      return of(lastPage());
    }
    this.diagnostics.info('bluesky:page-start', {
      primary: this.session.isPrimaryIdentity,
      linked: this.session.linked(),
      authMethod: this.session.session()?.authMethod ?? 'app-password',
      hasCursor: this.cursor !== null,
    });
    return defer(() => this.api.getTimeline(this.cursor)).pipe(
      map((timeline) => {
        if (this.authenticationFailed()) {
          this.authenticationFailed.set(false);
          this.errors.set([]);
        }
        const previousCursor = this.cursor;
        this.cursor = timeline.cursor ?? null;
        if (!this.cursor || this.cursor === previousCursor || !timeline.feed.length) {
          this.exhausted = true;
        }
        this.diagnostics.info('bluesky:page-success', {
          posts: timeline.feed.length,
          hasCursor: this.cursor !== null,
          exhausted: this.exhausted,
        });
        // The account's Following-feed preferences, once the shell has read
        // them; until then nothing is hidden, rather than hiding on a guess.
        const items = this.moderationState.readingPrefsLoaded()
          ? filterHomeFeed(
              timeline.feed,
              this.moderationState.homeFeedPrefs(),
              this.session.session()?.did,
            )
          : timeline.feed;
        return { items: items.map(adaptFeedItem), hasMore: !this.exhausted };
      }),
      catchError((err: unknown) => {
        this.exhausted = true;
        const code = httpErrorCode(err);
        this.authenticationFailed.set(
          err instanceof BlueskySignInRequiredError ||
            (err instanceof HttpErrorResponse &&
              (err.status === 401 ||
                (err.status === 400 && (code === 'ExpiredToken' || code === 'InvalidToken')))),
        );
        const operation =
          err instanceof HttpErrorResponse &&
          err.url?.includes('/com.atproto.server.refreshSession')
            ? 'Bluesky session refresh'
            : 'Bluesky timeline request';
        this.errors.set([
          err instanceof HttpErrorResponse
            ? err.status === 0
              ? `${operation} could not reach the server (network request failed).`
              : `${operation} failed (HTTP ${err.status}${code ? `; ${code}` : ''}).`
            : err instanceof BlueskySignInRequiredError
              ? err.message
              : err instanceof Error
                ? `${err.name}: ${err.message}`
                : 'Bluesky timeline unavailable.',
        ]);
        this.diagnostics.error('bluesky:page-error', err, {
          primary: this.session.isPrimaryIdentity,
          authMethod: this.session.session()?.authMethod ?? 'app-password',
          hasCursor: this.cursor !== null,
        });
        // Let the aggregator isolate and log the failure instead of reporting
        // a successful empty timeline. Keep errors for Home's recovery message.
        return throwError(() => err);
      }),
    );
  }
}
