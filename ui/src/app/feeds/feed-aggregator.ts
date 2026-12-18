import { inject, Injectable, signal } from '@angular/core';
import {
  catchError,
  forkJoin,
  map,
  Observable,
  of,
  switchMap,
  tap,
  defaultIfEmpty,
  defer,
  Subject,
  take,
  takeUntil,
  timeout,
  TimeoutError,
} from 'rxjs';
import { Api } from '../platform/api/api';
import { Auth } from '../platform/session/auth';
import { ClientPrefs, homeWindowMs } from '../platform/storage/client-prefs';
import { HomeDiagnostics } from './home-diagnostics';
import { Status } from '../platform/api/models';
import { byNewestFirst } from './status-sort';
import { MastodonConnector } from '../connections/mastodon/mastodon-connector';
import { MastodonHomePager } from '../connections/mastodon/mastodon-home-pager';
import { FeedPager, lastPage } from '../connections/provider';
import { ProviderRegistry } from '../connections/provider-registry';
import { PrivateFollowFeeds, withoutPrivateFollowDuplicates } from './private-follow-feeds';
import { FeatureFlags } from '../platform/build/feature-flags';

/** Target for sources that fill a round across multiple pages. */
const SOURCE_PAGE_SIZE = 20;

// A fast provider can return an unbounded run of filtered or duplicate pages
// before the deadline fires. Yield to the next round without losing its cursor.
const MAX_EMPTY_PAGES = 4;

/**
 * How long one source may hold up the whole round.
 *
 * The round is a `forkJoin`, so Home renders nothing until every source settles
 * — which means the slowest source sets the time-to-first-post for all of them.
 * That was fine while "slow" meant a sluggish RSS host. It stopped being fine
 * when the free CORS proxies this app depends on started refusing in bulk:
 * a provider that retries with backoff behind a dead proxy can legitimately take
 * a minute to fail, and for that minute Home looked frozen with a spinner.
 *
 * Ten seconds is past any healthy response and well short of the retry budget
 * that caused the freeze. A source that misses it is dropped **from this round
 * only** — it is not marked exhausted, because a timeout is not evidence the
 * source is empty, and its own cache may well answer instantly next round.
 */
const SOURCE_TIMEOUT_MS = 10_000;

/**
 * The most posts one source may contribute to a single round, whatever it says.
 *
 * `SOURCE_PAGE_SIZE` is a *quota* — "keep paging until you have at least this
 * many" — and it stops the loop, but it cannot stop a source that answers the
 * very first call with more than the loop ever intended to collect. Nothing
 * downstream did either, so an oversized page went straight into the feed.
 *
 * Which is what happened: one RSS feed returned 15,291 items in a single page,
 * Home stored 15,411 posts against a configured `feedMax` of 500, and rendering
 * that many status cards froze the tab.
 *
 * This is the backstop rather than the fix — the RSS provider now caps its own
 * output, which is the right place for a fix to live. But "no provider can flood
 * Home" should be an invariant of the thing that merges providers, not a promise
 * each provider is trusted to keep, because the next provider to break it will
 * be a new one and Home will look broken again.
 *
 * Generous on purpose. It is not a paging parameter and must never bite a
 * well-behaved source; it exists so a misbehaving one is truncated instead of
 * fatal.
 */
const SOURCE_HARD_CAP = 500;

interface Source {
  provider: FeedPager;
  kind: 'timeline' | 'linked' | 'private';
  reason: FeedSourceReason;
}

export type FeedSourceReason =
  'active' | 'disabled' | 'empty' | 'end' | 'window' | 'error' | 'cursor-stalled' | 'oversized';
export interface FeedSourceState {
  provider: string;
  reason: FeedSourceReason;
}

/**
 * Loads the home feed in per-source rounds, then merges each round newest-first.
 *
 * Mastodon contributes one native page. Other sources keep whole pages up to
 * and including the page crossing the quota, so busy feeds cannot crowd them out.
 */
@Injectable({ providedIn: 'root' })
export class FeedAggregator {
  private api = inject(Api);
  private auth = inject(Auth);
  private prefs = inject(ClientPrefs);
  private registry = inject(ProviderRegistry);
  private connector = inject(MastodonConnector);
  private diagnostics = inject(HomeDiagnostics);
  private privateFeeds = inject(PrivateFollowFeeds);
  private flags = inject(FeatureFlags);

  private sources: Source[] = [];
  private readonly resetVisit = new Subject<void>();
  /** Epoch ms before which posts are not loaded, or null for no limit. */
  private cutoff: number | null = null;

  /**
   * How many posts the current window dropped, so Home can offer to widen it.
   *
   * Counted rather than inferred: "you are only seeing today" is useful, but
   * only if the app can say there is actually something older to see.
   */
  readonly droppedByWindow = signal(0);
  /** Reasons describe the loading session, rather than guessing from its posts. */
  readonly sourceStates = signal<FeedSourceState[]>([]);
  readonly failedSources = signal<string[]>([]);
  private round = 0;

  private reportState(): void {
    this.sourceStates.set(
      this.sources.map(({ provider, reason }) => ({ provider: provider.id, reason })),
    );
    this.failedSources.set(
      this.sourceStates()
        .filter((source) => ['error', 'cursor-stalled', 'oversized'].includes(source.reason))
        .map((source) => source.provider),
    );
  }

  /**
   * Whether a post is inside the loading window.
   *
   * An unparseable date counts as *inside*. `normalizeTimestamp` already yields
   * null rather than now() for a bad date, and those statuses carry epoch 0 —
   * dropping them would silently hide a post because its provider sent a date
   * we could not read, which is a worse failure than showing it.
   */
  private withinWindow(status: Status): boolean {
    if (this.cutoff === null) {
      return true;
    }
    const ms = Date.parse(status.created_at);
    return Number.isNaN(ms) || ms === 0 || ms >= this.cutoff;
  }

  /**
   * Start over from the top using the providers currently visible to the user.
   *
   * `cutoffMs` replaces Home's window with an explicit epoch-ms boundary. Catch-up
   * uses it, from its own component-scoped instance so Home's state is untouched,
   * to load exactly "since last time" and stop.
   */
  reset(cutoffMs?: number): void {
    this.resetVisit.next();
    this.round = 0;
    const windowMs = homeWindowMs(this.prefs.homeWindow());
    this.cutoff =
      cutoffMs !== undefined ? cutoffMs : windowMs === null ? null : Date.now() - windowMs;
    this.droppedByWindow.set(0);
    const connectorFeedsHome = this.auth.isBlueskyPrimary && this.connector.signedIn();
    const eligible = !this.auth.isAnonymous && (!this.auth.isForeignPrimary || connectorFeedsHome);
    let timeline = eligible && this.prefs.isProviderVisible('mastodon');
    const linked = this.registry.linked();
    const selected = linked.filter((provider) => this.prefs.isProviderVisible(provider.id));
    // Recover a hidden primary before adding supplemental private follows.
    if (!timeline && !selected.length) {
      const primary = this.auth.isForeignPrimary && linked.find((p) => p.id === this.auth.kind());
      if (primary) {
        this.prefs.toggleProvider(primary.id);
        selected.push(primary);
        this.diagnostics.warn('aggregator:all-sources-hidden-fallback', { provider: primary.id });
      } else if (eligible) {
        this.prefs.toggleProvider('mastodon');
        timeline = true;
        this.diagnostics.warn('aggregator:all-sources-hidden-fallback');
      }
    }
    this.sources = [
      {
        provider: new MastodonHomePager(this.api),
        kind: 'timeline',
        reason: timeline ? 'active' : 'disabled',
      },
    ];
    for (const provider of selected)
      this.sources.push({ provider, kind: 'linked', reason: 'active' });
    for (const provider of this.privateFeeds.sources()) {
      if (!this.prefs.isProviderVisible(provider.id)) continue;
      if (provider.id === 'bluesky' && !this.flags.enabled('connector-bluesky')) continue;
      this.sources.push({ provider, kind: 'private', reason: 'active' });
    }
    for (const source of this.sources) source.provider.reset();
    this.reportState();
    this.diagnostics.info('aggregator:reset', {
      mode: this.auth.mode() ?? 'unauthenticated',
      mastodonVisible: this.prefs.isProviderVisible('mastodon'),
      mastodonEnabled: timeline,
      mastodonConnector: this.connector.current().state,
      linkedProviders: linked.map((provider) => provider.id),
      enabledForeignProviders: this.sources.slice(1).map((source) => source.provider.id),
      window: this.prefs.homeWindow(),
      cutoff: this.cutoff,
    });
  }

  hasMore(): boolean {
    return this.sourceStates().some((source) => source.reason === 'active');
  }

  nextPage(): Observable<Status[]> {
    return defer(() => this.loadRound());
  }

  private loadRound(): Observable<Status[]> {
    const started = Date.now();
    const round = ++this.round;
    const active = this.sources.filter((s) => s.reason === 'active');
    this.diagnostics.info('aggregator:round-start', {
      round,
      mastodonEnabled: active.some((s) => s.kind === 'timeline'),
      foreignProviders: active.filter((s) => s.kind !== 'timeline').map((s) => s.provider.id),
      sourceTimeoutMs: SOURCE_TIMEOUT_MS,
    });
    if (!active.length) {
      this.diagnostics.warn('aggregator:no-enabled-sources');
      return of([]);
    }
    return forkJoin(active.map((source) => this.fetchRound(source, round, started))).pipe(
      takeUntil(this.resetVisit),
      map((pages) => withoutPrivateFollowDuplicates(pages.flat()).sort(byNewestFirst)),
      tap((items) =>
        this.diagnostics.info('aggregator:round-success', {
          round,
          posts: items.length,
          elapsedMs: Date.now() - started,
          providerCounts: this.providerCounts(items),
          hasMore: this.hasMore(),
          sources: this.sourceStates(),
        }),
      ),
    );
  }

  private fetchRound(source: Source, round: number, started: number): Observable<Status[]> {
    const { provider, kind } = source;
    const prefix = kind === 'timeline' ? 'mastodon' : 'foreign';
    const context = { round, provider: provider.id, kind };
    const collected: Status[] = [];
    let emptyPages = 0;
    let pages = 0;
    let outcome = 'quota';

    const read = (): Observable<Status[]> => {
      const pageStart = Date.now();
      const remaining = SOURCE_TIMEOUT_MS - (pageStart - started);
      if (remaining <= 0) {
        outcome = 'deadline';
        this.diagnostics.warn(prefix + ':round-deadline', {
          ...context,
          collected: collected.length,
          budgetMs: SOURCE_TIMEOUT_MS,
        });
        return of(collected);
      }
      return defer(() => provider.fetchPage()).pipe(
        timeout(remaining),
        take(1),
        defaultIfEmpty(lastPage()),
        catchError((error: unknown) => {
          const details = {
            ...context,
            waitedMs: Date.now() - pageStart,
            collected: collected.length,
          };
          if (error instanceof TimeoutError) {
            outcome = 'timeout';
            this.diagnostics.warn(prefix + ':page-timeout', {
              ...details,
              budgetMs: SOURCE_TIMEOUT_MS,
            });
          } else {
            source.reason = 'error';
            outcome = 'error';
            this.reportState();
            this.diagnostics.error(prefix + ':page-error', error, details);
          }
          return of(null);
        }),
        switchMap((page) => {
          if (!page) return of(collected);
          pages++;
          const { items, hasMore, cursor } = page;
          const oversized = items.length > SOURCE_HARD_CAP;
          const bounded = oversized ? items.slice(0, SOURCE_HARD_CAP) : items;
          const fresh = bounded.filter((item) => this.withinWindow(item));
          const dropped = bounded.length - fresh.length;
          if (dropped) this.droppedByWindow.update((n) => n + dropped);
          collected.push(...fresh);
          if (oversized) {
            source.reason = 'oversized';
            this.diagnostics.warn(prefix + ':page-oversized', {
              ...context,
              returned: items.length,
              cap: SOURCE_HARD_CAP,
            });
          } else if (dropped && !provider.unorderedPages) source.reason = 'window';
          else if (cursor?.stalled) source.reason = 'cursor-stalled';
          else if (!hasMore) source.reason = items.length ? 'end' : 'empty';

          const details = {
            ...context,
            received: items.length,
            withinWindow: fresh.length,
            droppedByWindow: dropped,
            cursorSource: cursor?.source,
            cursorAdvanced: cursor?.advanced ?? hasMore,
            reason: source.reason,
            elapsedMs: Date.now() - pageStart,
          };
          if (kind === 'timeline') {
            this.diagnostics.info('mastodon:page-state', details);
            this.diagnostics.info('mastodon:page-success', {
              posts: fresh.length,
              exhausted: source.reason !== 'active',
            });
          } else this.diagnostics.info('foreign:page-success', details);

          emptyPages = fresh.length ? 0 : emptyPages + 1;
          if (source.reason !== 'active') {
            this.reportState();
            outcome = source.reason;
            this.diagnostics.info(prefix + ':source-stopped', {
              ...context,
              reason: source.reason,
              collected: collected.length,
              dropped,
            });
          } else if (provider.singlePagePerRound) outcome = 'single-page';
          else if (emptyPages >= MAX_EMPTY_PAGES) outcome = 'filtered-limit';
          else if (collected.length < SOURCE_PAGE_SIZE) return read();
          return of(collected);
        }),
      );
    };
    return defer(read).pipe(
      tap(() =>
        this.diagnostics.info('aggregator:source-round', {
          ...context,
          pages,
          posts: collected.length,
          elapsedMs: Date.now() - started,
          outcome,
          reason: source.reason,
        }),
      ),
    );
  }

  private providerCounts(statuses: Status[]): Record<string, number> {
    return statuses.reduce<Record<string, number>>((counts, status) => {
      const provider = status.provider ?? 'mastodon';
      counts[provider] = (counts[provider] ?? 0) + 1;
      return counts;
    }, {});
  }
}
