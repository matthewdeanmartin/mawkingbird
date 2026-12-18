import { inject, Injectable, InjectionToken, signal } from '@angular/core';
import { defer, Observable, ReplaySubject, takeUntil, throwError } from 'rxjs';
import { Account, Status } from '../../platform/api/models';
import { TwitterApi } from './twitter-api';

export interface TwitterPage {
  statuses: Status[];
  cursor: string | null;
  hasMore: boolean;
  skipped: number;
}

/** A snapshot is already in hand. Reading it must never start an observation. */
export interface TwitterSnapshot {
  statuses: Status[];
  observedAt: number;
  complete: boolean;
}

export interface TwitterReader {
  savedHome?(): Observable<TwitterSnapshot>;
  getUserPosts?(
    ref: { userId?: string; username?: string },
    cursor?: string,
  ): Observable<TwitterPage>;
  getPost?(id: string): Observable<Status | null>;
  getReplies?(id: string, cursor?: string): Observable<TwitterPage>;
  getProfile?(handle: string): Observable<Account>;
  search?(query: string): Observable<TwitterPage>;
  batchAvailable?(): boolean;
}

/** A private viewer gets a fresh injector and cache on every sign-in. */
export class TwitterSessionScope {
  private readonly end = new ReplaySubject<void>(1);
  readonly ended = this.end.asObservable();
  private readonly disconnected = signal(false);
  readonly closed = this.disconnected.asReadonly();
  constructor(
    readonly supplier: string,
    readonly viewer: string,
  ) {}
  close(): void {
    this.disconnected.set(true);
    this.end.next();
    this.end.complete();
  }
}

export interface TwitterBinding {
  scope: 'twitterapi-io' | TwitterSessionScope;
  reader: TwitterReader;
}

export const TWITTER_READER = new InjectionToken<TwitterBinding>('Twitter reader', {
  providedIn: 'root',
  factory: () => ({ scope: 'twitterapi-io', reader: inject(TwitterApi) }),
});

/** All content reads use exactly one supplier. Billing and imports remain connector operations. */
@Injectable({ providedIn: 'root' })
export class TwitterReads {
  private readonly binding = inject(TWITTER_READER);
  private readonly reader = this.binding.reader;
  readonly session = this.binding.scope === 'twitterapi-io' ? null : this.binding.scope;
  readonly hasHome = !!this.reader.savedHome;
  readonly hasReplies = !!this.reader.getReplies;

  private run<T>(request: () => Observable<T> | undefined): Observable<T> {
    const read = defer(() => request() ?? throwError(() => ({ code: 'UNSUPPORTED_TWITTER_READ' })));
    return this.session ? read.pipe(takeUntil(this.session.ended)) : read;
  }
  batchAvailable(): boolean {
    return this.reader.batchAvailable?.() ?? false;
  }
  savedHome() {
    return this.run(() => this.reader.savedHome?.());
  }
  getProfile(handle: string) {
    return this.run(() => this.reader.getProfile?.(handle));
  }
  getPost(id: string) {
    return this.run(() => this.reader.getPost?.(id));
  }
  getReplies(id: string) {
    return this.run(() => this.reader.getReplies?.(id));
  }
  search(query: string) {
    return this.run(() => this.reader.search?.(query));
  }
  getUserPosts(ref: { userId?: string; username?: string }) {
    return this.run(() => this.reader.getUserPosts?.(ref));
  }
}
