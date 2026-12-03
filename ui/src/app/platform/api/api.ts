import { AppDialogs } from '../../shell/app-dialogs';
import { stampPublished } from '../storage/publish-stamp';
import { TranslocoService } from '@jsverse/transloco';
import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  EMPTY,
  Observable,
  Subject,
  catchError,
  of,
  defer,
  expand,
  map,
  reduce,
  switchMap,
  tap,
  throwError,
} from 'rxjs';
import { accountScopeSuffix } from '../session/account-scope';
import { PrivateMedia } from '../../publishing/private-media';
import { Pseudonymity } from '../../accounts/pseudonymity';
import { cleanPostLinks } from '../../publishing/post-link-cleaning';
import { SearchServer, searchServerRequest } from '../http/search-server';
import { signInRequest } from '../http/sign-in-request';
import { SERVER_ROLE, serverRole } from '../http/server-role';
import { readPolicy } from '../network/request-policy';
import {
  Account,
  Announcement,
  Collection,
  CollectionItem,
  CollectionWithAccounts,
  ComposeOptions,
  ContentFilter,
  Context,
  Conversation,
  CustomEmoji,
  FeaturedTag,
  FilterAction,
  FilterContext,
  FilterKeyword,
  FilterKeywordDraft,
  FilterStatus,
  InstanceInfo,
  InstanceRule,
  TrendLink,
  MastodonNotification,
  MarkerTimeline,
  Markers,
  MediaAttachment,
  OAuthApp,
  OAuthTokenResponse,
  Poll,
  Preferences,
  Relationship,
  ScheduledStatus,
  SearchResults,
  Status,
  StatusEdit,
  StatusSource,
  Tag,
  TermsOfService,
  PrivacyPolicy,
  FollowSuggestion,
  ModeratedServer,
  Translation,
  UserList,
  ListRepliesPolicy,
  FamiliarFollowers,
  OwnProfile,
  AnnualReports,
  AnnualReportState,
} from './models';
import { TrendLanguageFilter } from '../../language/trend-language-filter';
import { PeopleCursorSource, nextMaxIdFrom, peopleCursorFrom } from './people-cursor';
import type { StatusEditBody } from '../../publishing/status-edit/status-edit';

// Re-exported: it lived here first and several specs and callers import it from
// this module. Its home is now `people-cursor.ts`, beside the fallback that uses it.
export { nextMaxIdFrom } from './people-cursor';

/**
 * Server-side narrowing of a hashtag timeline (Mastodon's `all[]`, `none[]`,
 * `local`). The server reads at most four tags per list.
 */
export interface TagRefine {
  all?: readonly string[];
  none?: readonly string[];
  local?: boolean;
}

export interface HomeTimelinePage {
  statuses: Status[];
  nextMaxId: string | null;
  cursorSource: 'link' | 'last-status' | 'none';
}

/** Filters/paging for an account's statuses (Mastodon query params). */
export interface AccountStatusesOptions {
  excludeReplies?: boolean;
  excludeReblogs?: boolean;
  pinned?: boolean;
  /**
   * Only posts carrying attachments (`only_media=true`).
   *
   * Server-side, so the profile's media wall fills from one or two requests
   * instead of paging through a text-heavy account hunting for pictures. The
   * non-Mastodon providers have no equivalent and scrape their own bodies
   * instead — see `pages/profile/media/profile-media-item.ts`.
   */
  onlyMedia?: boolean;
  /** Only posts carrying this hashtag (`tagged=`, no `#`). */
  tagged?: string;
  maxId?: string;
  limit?: number;
}

/** Editable Mastodon collection fields (4.6+). */
export interface CollectionSettings {
  tag_name?: string | null;
  name?: string;
  description?: string;
  discoverable?: boolean;
  sensitive?: boolean;
  /** ISO 639-1 code; omit to leave the server default. */
  language?: string;
}

/**
 * Thin wrapper over the Mastodon REST API.
 *
 * Every endpoint here is public Mastodon, so this class works against any
 * compliant instance as well as the bundled mock server. Mock-server-only
 * endpoints (`/api/v1/_mock/*`) live on {@link MockApi}, which is file-replaced
 * in the standalone Mocking Bird build so those URLs never ship.
 */
@Injectable({ providedIn: 'root' })
// i18n permissions.muteFailed: Your post was published, but its notifications could not be turned off. Try again from the post menu.
export class Api {
  private dialogs = inject(AppDialogs);
  private i18n = inject(TranslocoService);
  readonly tagChanges = new Subject<{ scope: string; tag: Tag }>();
  private tagMutation(request: Observable<Tag>): Observable<Tag> {
    return defer(() => {
      const scope = accountScopeSuffix();
      return request.pipe(tap((tag) => this.tagChanges.next({ scope, tag })));
    });
  }

  readonly accountChanges = new Subject<{ scope: string; kind: 'profile' | 'tags' }>();

  private accountMutation<T>(request: Observable<T>, kind: 'profile' | 'tags'): Observable<T> {
    return defer(() => {
      const scope = accountScopeSuffix();
      return request.pipe(tap(() => this.accountChanges.next({ scope, kind })));
    });
  }
  private privateMedia = inject(PrivateMedia);
  private pseudonymity = inject(Pseudonymity);
  private http = inject(HttpClient);
  private trendLangFilter = inject(TrendLanguageFilter);
  private searchServer = inject(SearchServer);

  // --- auth / account ---
  verifyCredentials(): Observable<Account> {
    return this.http.get<Account>('/api/v1/accounts/verify_credentials');
  }

  /** Whose token this is, without making it the active one: for connecting an account. */
  verifyToken(token: string): Observable<Account> {
    return this.http.get<Account>('/api/v1/accounts/verify_credentials', {
      headers: { Authorization: `Bearer ${token}` },
      context: signInRequest(),
    });
  }

  getAccount(id: string): Observable<Account> {
    return this.http.get<Account>(`/api/v1/accounts/${id}`);
  }

  /**
   * Resolve a `username@host` handle to an account.
   *
   * Exact match, no webfinger — this server answers for accounts it already knows, and
   * 404s for anyone it doesn't. That is the right shape for client lists, which store
   * handles and need to know which of them this instance can actually show.
   */
  lookupAccount(acct: string): Observable<Account> {
    return this.http.get<Account>('/api/v1/accounts/lookup', {
      params: new HttpParams().set('acct', acct),
    });
  }

  /**
   * Accounts the viewer follows whose handle or name matches `query`, from the
   * viewer's own server. No webfinger (`resolve=false`): suggestions, not lookups.
   */
  searchFollowedAccounts(query: string, limit = 8): Observable<Account[]> {
    return this.http
      .get<SearchResults>('/api/v2/search', {
        params: new HttpParams()
          .set('q', query)
          .set('type', 'accounts')
          .set('following', 'true')
          .set('resolve', 'false')
          .set('limit', limit),
        context: serverRole('background'),
      })
      .pipe(map((results) => results.accounts));
  }

  /** Resolve recipients on the posting server, never on an alternate search server. */
  resolveReplyMention(handle: string): Observable<SearchResults> {
    return this.http.get<SearchResults>('/api/v2/search', {
      params: new HttpParams()
        .set('q', handle)
        .set('type', 'accounts')
        .set('resolve', 'true')
        .set('limit', 5),
    });
  }

  getAccountStatuses(id: string, opts: AccountStatusesOptions = {}): Observable<Status[]> {
    let params = new HttpParams();
    if (opts.excludeReplies) {
      params = params.set('exclude_replies', 'true');
    }
    if (opts.excludeReblogs) {
      params = params.set('exclude_reblogs', 'true');
    }
    if (opts.pinned) {
      params = params.set('pinned', 'true');
    }
    if (opts.onlyMedia) {
      params = params.set('only_media', 'true');
    }
    if (opts.tagged) {
      params = params.set('tagged', opts.tagged);
    }
    if (opts.maxId) {
      params = params.set('max_id', opts.maxId);
    }
    if (opts.limit) {
      params = params.set('limit', String(opts.limit));
    }
    return this.http.get<Status[]>(`/api/v1/accounts/${id}/statuses`, { params });
  }

  /**
   * Fetch many accounts in one call (Mastodon 4.3+ `GET /api/v1/accounts`).
   *
   * The full account entity, which the thin ones returned by some providers are
   * missing — `last_status_at` above all, the field "when did this person last
   * post" needs. Verified against mastodon.social: 200 with both a local and a
   * remote id, each carrying `last_status_at` as a plain date ("2026-08-07").
   *
   * Ids the server doesn't know are simply absent from the response rather than
   * erroring the batch, so callers must match on what came back, not on order.
   */
  getAccounts(ids: string[]): Observable<Account[]> {
    let params = new HttpParams();
    for (const id of ids) {
      params = params.append('id[]', id);
    }
    return this.http.get<Account[]>('/api/v1/accounts', { params });
  }

  relationships(ids: string[]): Observable<Relationship[]> {
    let params = new HttpParams();
    for (const id of ids) {
      params = params.append('id[]', id);
    }
    return this.http.get<Relationship[]>('/api/v1/accounts/relationships', { params });
  }

  /**
   * Follow, or change an existing follow. `languages` limits which of their
   * posts reach Home; `null` means every language.
   */
  follow(
    id: string,
    options?: { reblogs?: boolean; languages?: string[] | null },
  ): Observable<Relationship> {
    return this.accountMutation(
      this.http.post<Relationship>(`/api/v1/accounts/${id}/follow`, options ?? {}),
      'profile',
    );
  }

  /** Accounts this account features on its profile ("collections"; Mastodon 4.4+). */
  /**
   * Feature (endorse) an account you follow on your own profile. Mastodon 4.4
   * renamed `/pin` to `/endorse`; older servers only know `/pin`, so a 404 or
   * 405 from the new route retries the old one.
   */
  setAccountFeatured(id: string, featured: boolean): Observable<Relationship> {
    const [current, legacy] = featured ? ['endorse', 'pin'] : ['unendorse', 'unpin'];
    return this.http
      .post<Relationship>(`/api/v1/accounts/${id}/${current}`, {})
      .pipe(
        catchError((error: unknown) =>
          error instanceof HttpErrorResponse && (error.status === 404 || error.status === 405)
            ? this.http.post<Relationship>(`/api/v1/accounts/${id}/${legacy}`, {})
            : throwError(() => error),
        ),
      );
  }

  /**
   * Accounts the viewer follows that also follow `id` (Mastodon 3.5+). Not the
   * same thing as a mutual follow between the viewer and `id`.
   */
  familiarFollowers(id: string): Observable<Account[]> {
    return this.http
      .get<FamiliarFollowers[]>('/api/v1/accounts/familiar_followers', {
        params: new HttpParams().append('id[]', id),
        context: serverRole('background'),
      })
      .pipe(map((rows) => rows.find((row) => row.id === id)?.accounts ?? []));
  }

  /** {@link familiarFollowers} for several accounts in one request. */
  familiarFollowersOf(ids: string[]): Observable<FamiliarFollowers[]> {
    let params = new HttpParams();
    for (const id of ids) {
      params = params.append('id[]', id);
    }
    return this.http.get<FamiliarFollowers[]>('/api/v1/accounts/familiar_followers', { params });
  }

  accountEndorsements(id: string): Observable<Account[]> {
    return this.http.get<Account[]>(`/api/v1/accounts/${id}/endorsements`);
  }

  /** The hashtags an account features on its profile (`GET /accounts/:id/featured_tags`). */
  accountFeaturedTags(id: string): Observable<FeaturedTag[]> {
    return this.http.get<FeaturedTag[]>(`/api/v1/accounts/${id}/featured_tags`);
  }

  /** One page of an account's followers (Mastodon caps limit at 80). */
  accountFollowers(id: string, maxId?: string, limit = 80): Observable<Account[]> {
    let params = new HttpParams().set('limit', String(limit));
    if (maxId) {
      params = params.set('max_id', maxId);
    }
    return this.http.get<Account[]>(`/api/v1/accounts/${id}/followers`, { params });
  }

  /** One page of the accounts this account follows (Mastodon caps limit at 80). */
  accountFollowing(id: string, maxId?: string, limit = 80): Observable<Account[]> {
    let params = new HttpParams().set('limit', String(limit));
    if (maxId) {
      params = params.set('max_id', maxId);
    }
    return this.http.get<Account[]>(`/api/v1/accounts/${id}/following`, { params });
  }

  /**
   * One followers page with Mastodon's opaque next cursor from the Link header.
   *
   * The followers counterpart of {@link accountFollowingPage}, and required for
   * the same reason: `/followers` paginates by an internal *relationship* id
   * that appears nowhere in the account objects it returns. Walking it with the
   * last account's `id` re-reads page one forever — a 3,000-follower account
   * happily yields 9,000 "accounts" that way.
   *
   * When the `Link` header does not reach us at all — anything that drops
   * `Access-Control-Expose-Headers: Link` hides it from the browser — the walk
   * falls back to that imperfect account-id cursor rather than stopping at one
   * page. {@link peopleCursorFrom} explains why that trade is the right one and
   * how it is fenced; `source` reports which cursor is in play.
   */
  accountFollowersPage(
    id: string,
    maxId?: string,
    limit = 80,
  ): Observable<{
    accounts: Account[];
    nextMaxId: string | null;
    source: PeopleCursorSource;
  }> {
    let params = new HttpParams().set('limit', String(limit));
    if (maxId) {
      params = params.set('max_id', maxId);
    }
    return this.http
      .get<Account[]>(`/api/v1/accounts/${id}/followers`, { params, observe: 'response' })
      .pipe(
        map((response) => {
          const accounts = response.body ?? [];
          return {
            accounts,
            ...peopleCursorFrom(response.headers.get('Link'), accounts, limit),
          };
        }),
      );
  }

  /**
   * One following page with Mastodon's opaque next cursor from the Link header.
   * Account ids are not pagination cursors on every server, so bulk walkers must
   * use this instead of guessing `max_id` from the last account in the body —
   * except when the header never arrives, where {@link peopleCursorFrom} prefers
   * the imperfect guess to a list that stops at 80. `source` says which happened.
   */
  accountFollowingPage(
    id: string,
    maxId?: string,
    limit = 80,
  ): Observable<{
    accounts: Account[];
    nextMaxId: string | null;
    source: PeopleCursorSource;
  }> {
    let params = new HttpParams().set('limit', String(limit));
    if (maxId) {
      params = params.set('max_id', maxId);
    }
    return this.http
      .get<Account[]>(`/api/v1/accounts/${id}/following`, {
        params,
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const accounts = response.body ?? [];
          return {
            accounts,
            ...peopleCursorFrom(response.headers.get('Link'), accounts, limit),
          };
        }),
      );
  }

  /** The server's own follow suggestions, with why (`GET /api/v2/suggestions`). */
  followSuggestions(limit = 20): Observable<FollowSuggestion[]> {
    return this.http.get<FollowSuggestion[]>('/api/v2/suggestions', {
      params: new HttpParams().set('limit', String(limit)),
    });
  }

  /** Never suggest this account again (`DELETE /api/v1/suggestions/:id`). */
  dismissSuggestion(accountId: string): Observable<unknown> {
    return this.http.delete(`/api/v1/suggestions/${accountId}`);
  }

  unfollow(id: string): Observable<Relationship> {
    return this.accountMutation(
      this.http.post<Relationship>(`/api/v1/accounts/${id}/unfollow`, {}),
      'profile',
    );
  }

  /**
   * Set the viewer's private note about an account; an empty comment clears it.
   * Mastodon stores the note server-side and shows it only to its author.
   */
  setAccountNote(id: string, comment: string): Observable<Relationship> {
    return this.http.post<Relationship>(`/api/v1/accounts/${id}/note`, { comment });
  }

  removeFollower(id: string): Observable<Relationship> {
    return this.http.post<Relationship>(`/api/v1/accounts/${id}/remove_from_followers`, {});
  }

  // --- directory ---
  /**
   * The instance's profile directory: accounts that opted in to discovery.
   *
   * Offset-paged rather than cursor-paged (it is the one listing endpoint that
   * is), and capped at 80 per page server-side. `local=false` lets remote
   * accounts the server knows about appear too. Public — no token required —
   * though some instances disable the directory entirely, which surfaces as an
   * error rather than an empty page (see the directory page's probe).
   */
  directory(options: {
    order: 'active' | 'new';
    local: boolean;
    limit?: number;
    offset?: number;
  }): Observable<Account[]> {
    let params = new HttpParams()
      .set('order', options.order)
      .set('local', String(options.local))
      .set('limit', String(options.limit ?? 80));
    if (options.offset) {
      params = params.set('offset', String(options.offset));
    }
    return this.http.get<Account[]>('/api/v1/directory', { params });
  }

  // --- timelines ---
  /** `limit` is capped at 40 by Mastodon; the default page is 20. */
  homeTimeline(maxId?: string, limit?: number): Observable<Status[]> {
    let params = this.pageParams(maxId);
    if (limit) params = params.set('limit', String(limit));
    return this.http.get<Status[]>('/api/v1/timelines/home', { params, context: readPolicy() });
  }

  /** Home must follow pagination, not infer exhaustion from response length. */
  homeTimelinePage(maxId?: string): Observable<HomeTimelinePage> {
    return this.http
      .get<Status[]>('/api/v1/timelines/home', {
        params: this.pageParams(maxId),
        observe: 'response',
        context: readPolicy(),
      })
      .pipe(
        map((response) => {
          const statuses = response.body ?? [];
          const link = response.headers.get('Link');
          const fromLink = nextMaxIdFrom(link);
          // If CORS hides Link, status IDs are valid max_id cursors for timelines.
          // Even a short page can have older posts. One final empty request proves
          // the end; the aggregator guards a cursor that fails to advance.
          const nextMaxId = fromLink ?? (link === null ? (statuses.at(-1)?.id ?? null) : null);
          return {
            statuses,
            nextMaxId,
            cursorSource: fromLink ? 'link' : nextMaxId ? 'last-status' : 'none',
          };
        }),
      );
  }

  /**
   * The public timeline. `remote` keeps only other servers' posts and
   * `onlyMedia` only posts with attachments; both are filtered by the server.
   */
  publicTimeline(
    local: boolean,
    maxId?: string,
    options: { remote?: boolean; onlyMedia?: boolean } = {},
  ): Observable<Status[]> {
    let params = this.pageParams(maxId);
    if (local) {
      params = params.set('local', 'true');
    } else if (options.remote) {
      params = params.set('remote', 'true');
    }
    if (options.onlyMedia) params = params.set('only_media', 'true');
    return this.http.get<Status[]>('/api/v1/timelines/public', { params });
  }

  /**
   * Posts sharing one link (`GET /api/v1/timelines/link`, Mastodon 4.3+).
   * The server answers only for links it is currently trending; anything else
   * is a 404, which callers should present as "no list for this link".
   */
  linkTimeline(url: string, maxId?: string): Observable<Status[]> {
    const params = this.pageParams(maxId).set('url', url);
    return this.http.get<Status[]>('/api/v1/timelines/link', { params });
  }

  /**
   * `limit` is capped at 40 by Mastodon; analytics pages at the cap to halve calls.
   * `any` widens the timeline to posts carrying any of those tags as well, one
   * stream for a union of hashtags (Mastodon's `any[]`).
   */
  tagTimeline(
    tag: string,
    maxId?: string,
    limit?: number,
    onlyMedia = false,
    any: readonly string[] = [],
    refine: TagRefine = {},
  ): Observable<Status[]> {
    let params = this.pageParams(maxId);
    if (limit) {
      params = params.set('limit', String(limit));
    }
    if (onlyMedia) params = params.set('only_media', 'true');
    for (const other of any) params = params.append('any[]', other);
    for (const other of refine.all ?? []) params = params.append('all[]', other);
    for (const other of refine.none ?? []) params = params.append('none[]', other);
    if (refine.local) params = params.set('local', 'true');
    return this.http.get<Status[]>(`/api/v1/timelines/tag/${encodeURIComponent(tag)}`, {
      params,
      context: serverRole('tag'),
    });
  }

  // --- statuses ---
  getStatus(id: string): Observable<Status> {
    return this.http.get<Status>(`/api/v1/statuses/${id}`, { context: readPolicy() });
  }

  /**
   * Several statuses in one request (`GET /api/v1/statuses?id[]=`, Mastodon 4.3+).
   * Ids the server cannot show are absent from the reply, so match on id, not order.
   */
  getStatuses(ids: string[]): Observable<Status[]> {
    let params = new HttpParams();
    for (const id of ids) {
      params = params.append('id[]', id);
    }
    return this.http.get<Status[]>('/api/v1/statuses', { params });
  }

  getContext(id: string): Observable<Context> {
    return this.http.get<Context>(`/api/v1/statuses/${id}/context`, {
      context: readPolicy(),
    });
  }

  postStatus(
    status: string,
    options: ComposeOptions = {},
    idempotencyKey?: string,
  ): Observable<Status> {
    // The backend accepts JSON for statuses, including a nested poll object and a
    // media_ids array, so a plain JSON body suffices (no `key[]` form encoding).
    const body: Record<string, unknown> = {
      status: this.pseudonymity.cleanLinks() ? cleanPostLinks(status).text : status,
    };
    if (options.inReplyToId) {
      body['in_reply_to_id'] = options.inReplyToId;
    }
    if (options.quotedStatusId) {
      body['quoted_status_id'] = options.quotedStatusId;
    }
    if (options.quoteApprovalPolicy) body['quote_approval_policy'] = options.quoteApprovalPolicy;
    if (options.visibility) {
      body['visibility'] = options.visibility;
    }
    if (options.spoilerText) {
      body['spoiler_text'] = options.spoilerText;
    }
    if (options.sensitive) {
      body['sensitive'] = true;
    }
    if (options.mediaIds?.length) {
      body['media_ids'] = options.mediaIds;
    }
    if (options.poll) {
      body['poll'] = {
        options: options.poll.options,
        expires_in: options.poll.expiresIn,
        multiple: options.poll.multiple,
      };
    }
    if (options.scheduledAt) {
      // With a far-enough scheduled_at the server returns a ScheduledStatus,
      // not a Status — callers that schedule must not treat the result as one.
      body['scheduled_at'] = options.scheduledAt;
    }
    if (options.language) {
      body['language'] = options.language;
    }
    const headers = idempotencyKey
      ? new HttpHeaders().set('Idempotency-Key', idempotencyKey)
      : undefined;
    const postingScope = accountScopeSuffix();
    const request = this.http.post<Status>('/api/v1/statuses', body, { headers });
    if (options.scheduledAt) return request;
    const published = options.muteNotifications
      ? request.pipe(
          switchMap((status) => {
            if (postingScope !== accountScopeSuffix()) {
              void this.dialogs.alert(this.i18n.translate('permissions.muteFailed'));
              return of(status);
            }
            return this.muteStatus(status.id).pipe(
              catchError(() => {
                void this.dialogs.alert(this.i18n.translate('permissions.muteFailed'));
                return of(status);
              }),
            );
          }),
        )
      : request;
    // Caches built from posts (Blog) go stale the moment a post exists.
    return this.accountMutation(published.pipe(tap(() => stampPublished())), 'profile');
  }

  // --- scheduled statuses ---
  scheduledStatuses(): Observable<ScheduledStatus[]> {
    return this.http.get<ScheduledStatus[]>('/api/v1/scheduled_statuses');
  }

  /**
   * One page of scheduled statuses and the cursor to the next. The plain call
   * above stops at the server's default page (20), which undercounts anyone
   * who schedules in bulk; the scheduler needs every row to check the limits.
   */
  scheduledStatusesPage(
    maxId?: string,
  ): Observable<{ rows: ScheduledStatus[]; nextMaxId: string | null }> {
    let params = new HttpParams().set('limit', '40');
    if (maxId) {
      params = params.set('max_id', maxId);
    }
    return this.http
      .get<ScheduledStatus[]>('/api/v1/scheduled_statuses', { params, observe: 'response' })
      .pipe(
        map((response) => ({
          rows: response.body ?? [],
          nextMaxId: nextMaxIdFrom(response.headers.get('Link')),
        })),
      );
  }

  /**
   * Every scheduled status, following `Link` pagination up to `maxPages`.
   *
   * The first request is the same plain call as {@link scheduledStatuses}
   * (the server's default page), so a short list costs exactly what it did;
   * only an account with more rows pays for the extra pages. Counting limits
   * and listing parked drafts both need every row, not the first twenty.
   */
  allScheduledStatuses(maxPages = 10): Observable<ScheduledStatus[]> {
    const first = this.http
      .get<ScheduledStatus[]>('/api/v1/scheduled_statuses', { observe: 'response' })
      .pipe(
        map((response) => ({
          rows: response.body ?? [],
          nextMaxId: nextMaxIdFrom(response.headers.get('Link')),
        })),
      );
    return first.pipe(
      expand((page, index) =>
        page.nextMaxId && page.rows.length && index + 1 < maxPages
          ? this.scheduledStatusesPage(page.nextMaxId)
          : EMPTY,
      ),
      reduce((all, page) => [...all, ...page.rows], [] as ScheduledStatus[]),
    );
  }

  /**
   * Move a scheduled status to a new time. Mastodon's PUT only accepts
   * `scheduled_at`; changing the text means scheduling a replacement.
   */
  rescheduleStatus(id: string, scheduledAt: string): Observable<ScheduledStatus> {
    return this.http.put<ScheduledStatus>(`/api/v1/scheduled_statuses/${id}`, {
      scheduled_at: scheduledAt,
    });
  }

  cancelScheduledStatus(id: string): Observable<void> {
    return this.http.delete<void>(`/api/v1/scheduled_statuses/${id}`);
  }

  // --- media ---
  uploadMedia(file: File, description?: string): Observable<MediaAttachment> {
    return this.privateMedia.prepare(file).pipe(
      switchMap((prepared) => {
        const form = new FormData();
        form.append('file', prepared, prepared instanceof File ? prepared.name : 'photo');
        if (description?.trim()) {
          form.append('description', description.trim());
        }
        return this.http.post<MediaAttachment>('/api/v2/media', form);
      }),
    );
  }

  updateCoverArt(id: string, image: File): Observable<MediaAttachment> {
    return this.privateMedia.prepare(image).pipe(
      switchMap((prepared) => {
        const form = new FormData();
        form.append('thumbnail', prepared, prepared instanceof File ? prepared.name : 'cover');
        return this.http.put<MediaAttachment>(`/api/v1/media/${id}`, form);
      }),
    );
  }

  /** One attachment; `url` stays null while the server is still processing it. */
  getMedia(id: string): Observable<MediaAttachment> {
    return this.http.get<MediaAttachment>(`/api/v1/media/${id}`);
  }

  /** Description, and optionally the focal point as "x,y" (crops centre on it). */
  updateMedia(id: string, description: string, focus?: string): Observable<MediaAttachment> {
    return this.http.put<MediaAttachment>(
      `/api/v1/media/${id}`,
      focus ? { description, focus } : { description },
    );
  }

  // --- polls ---
  /** Current counts for one poll (`GET /api/v1/polls/:id`). */
  getPoll(pollId: string): Observable<Poll> {
    return this.http.get<Poll>(`/api/v1/polls/${pollId}`);
  }

  votePoll(pollId: string, choices: number[]): Observable<Poll> {
    return this.http.post<Poll>(`/api/v1/polls/${pollId}/votes`, { choices });
  }

  deleteStatus(id: string): Observable<Status> {
    return this.accountMutation(
      this.http.delete<Status>(`/api/v1/statuses/${id}`).pipe(tap(() => stampPublished())),
      'profile',
    );
  }

  getStatusSource(id: string): Observable<StatusSource> {
    return this.http.get<StatusSource>(`/api/v1/statuses/${id}/source`);
  }

  editStatus(
    id: string,
    status: string,
    spoilerText?: string,
    mediaIds?: string[],
  ): Observable<Status> {
    const body: Record<string, string | string[]> = {
      status: this.pseudonymity.cleanLinks() ? cleanPostLinks(status).text : status,
    };
    if (spoilerText !== undefined) {
      body['spoiler_text'] = spoilerText;
    }
    if (mediaIds !== undefined) {
      body['media_ids'] = mediaIds;
    }
    return this.http.put<Status>(`/api/v1/statuses/${id}`, body).pipe(tap(() => stampPublished()));
  }

  /**
   * A full Mastodon edit (`PUT /api/v1/statuses/:id`). Send the poll again to
   * keep it: Mastodon deletes a poll an edit leaves out.
   */
  updateStatus(id: string, body: StatusEditBody): Observable<Status> {
    const status = this.pseudonymity.cleanLinks() ? cleanPostLinks(body.status).text : body.status;
    return this.http
      .put<Status>(`/api/v1/statuses/${id}`, { ...body, status })
      .pipe(tap(() => stampPublished()));
  }

  favourite(id: string): Observable<Status> {
    return this.http.post<Status>(`/api/v1/statuses/${id}/favourite`, {});
  }

  unfavourite(id: string): Observable<Status> {
    return this.http.post<Status>(`/api/v1/statuses/${id}/unfavourite`, {});
  }

  reblog(id: string): Observable<Status> {
    return this.http.post<Status>(`/api/v1/statuses/${id}/reblog`, {});
  }

  unreblog(id: string): Observable<Status> {
    return this.http.post<Status>(`/api/v1/statuses/${id}/unreblog`, {});
  }

  bookmark(id: string): Observable<Status> {
    return this.http.post<Status>(`/api/v1/statuses/${id}/bookmark`, {});
  }

  unbookmark(id: string): Observable<Status> {
    return this.http.post<Status>(`/api/v1/statuses/${id}/unbookmark`, {});
  }

  pin(id: string): Observable<Status> {
    return this.http.post<Status>(`/api/v1/statuses/${id}/pin`, {});
  }

  unpin(id: string): Observable<Status> {
    return this.http.post<Status>(`/api/v1/statuses/${id}/unpin`, {});
  }

  muteStatus(id: string): Observable<Status> {
    return this.http.post<Status>(`/api/v1/statuses/${id}/mute`, {});
  }

  unmuteStatus(id: string): Observable<Status> {
    return this.http.post<Status>(`/api/v1/statuses/${id}/unmute`, {});
  }

  /**
   * Server translation. `lang` is the **target**; the source is always the post's
   * declared language (Mastodon's TranslateStatusService) and cannot be overridden.
   */
  translate(id: string, lang?: string): Observable<Translation> {
    return this.http.post<Translation>(`/api/v1/statuses/${id}/translate`, lang ? { lang } : {});
  }

  /**
   * Which source → target pairs this server can translate (Mastodon 4.1+). Public.
   * `{}` means no translation provider is configured; older servers answer 404.
   */
  translationLanguages(): Observable<Record<string, string[]>> {
    return this.http.get<Record<string, string[]>>('/api/v1/instance/translation_languages', {
      context: serverRole('background'),
    });
  }

  statusHistory(id: string): Observable<StatusEdit[]> {
    return this.http.get<StatusEdit[]>(`/api/v1/statuses/${id}/history`);
  }

  /** Posts quoting this one (Mastodon 4.5 and newer). */
  quotesOf(id: string): Observable<Status[]> {
    return this.http.get<Status[]>(`/api/v1/statuses/${id}/quotes`);
  }

  favouritedBy(id: string): Observable<Account[]> {
    return this.http.get<Account[]>(`/api/v1/statuses/${id}/favourited_by`);
  }

  /** Who boosted a status; one page. `limit` is capped at 80 by Mastodon. */
  rebloggedBy(id: string, limit?: number): Observable<Account[]> {
    return this.http.get<Account[]>(`/api/v1/statuses/${id}/reblogged_by`, {
      params: limit ? { limit } : {},
    });
  }

  setInteractionPolicy(id: string, policy: string): Observable<Status> {
    return this.http.put<Status>(`/api/v1/statuses/${id}/interaction_policy`, {
      quote_approval_policy: policy,
    });
  }

  revokeQuote(quotedId: string, quotingId: string): Observable<Status> {
    return this.http.post<Status>(`/api/v1/statuses/${quotedId}/quotes/${quotingId}/revoke`, {});
  }

  // --- markers (server-side read position, shared across the reader's devices) ---

  /** `GET /api/v1/markers` for the home timeline and notifications. */
  markers(): Observable<Markers> {
    const params = new HttpParams()
      .append('timeline[]', 'home')
      .append('timeline[]', 'notifications');
    return this.http.get<Markers>('/api/v1/markers', { params });
  }

  /**
   * `POST /api/v1/markers`. A 409 means another device moved the marker at the
   * same moment; callers re-read rather than retry blindly.
   */
  saveMarkers(
    update: Partial<Record<MarkerTimeline, { last_read_id: string }>>,
  ): Observable<Markers> {
    return this.http.post<Markers>('/api/v1/markers', update);
  }

  // --- notifications ---
  notifications(
    maxId?: string,
    opts: { types?: string[]; limit?: number } = {},
  ): Observable<MastodonNotification[]> {
    let params = new HttpParams();
    if (maxId) {
      params = params.set('max_id', maxId);
    }
    for (const type of opts.types ?? []) params = params.append('types[]', type);
    if (opts.limit) params = params.set('limit', String(opts.limit));
    return this.http.get<MastodonNotification[]>('/api/v1/notifications', {
      params,
      context: readPolicy(),
    });
  }

  // --- favourites / bookmarks ---
  favourites(): Observable<Status[]> {
    return this.http.get<Status[]>('/api/v1/favourites');
  }

  /**
   * One page of favourites, plus where the next page starts.
   *
   * Favourites paginate by *favourite* id, which — like mutes and blocks above —
   * appears nowhere in the statuses returned, so the cursor is only ever in the
   * `Link` header. The plain `favourites()` above reads the first page and is
   * what the Favourites screen wants; this is for walking the whole list.
   */
  favouritesPage(
    maxId?: string,
    limit = 40,
  ): Observable<{ statuses: Status[]; nextMaxId: string | null }> {
    let params = new HttpParams().set('limit', String(limit));
    if (maxId) {
      params = params.set('max_id', maxId);
    }
    return this.http.get<Status[]>('/api/v1/favourites', { params, observe: 'response' }).pipe(
      map((response) => ({
        statuses: response.body ?? [],
        nextMaxId: nextMaxIdFrom(response.headers.get('Link')),
      })),
    );
  }

  /**
   * One page of bookmarks, plus where the next page starts. Like favourites,
   * bookmarks paginate by an id that appears only in the `Link` header, so this
   * is what walks the whole list (the bookmark exporter).
   */
  bookmarksPage(
    maxId?: string,
    limit = 40,
  ): Observable<{ statuses: Status[]; nextMaxId: string | null }> {
    let params = new HttpParams().set('limit', String(limit));
    if (maxId) {
      params = params.set('max_id', maxId);
    }
    return this.http.get<Status[]>('/api/v1/bookmarks', { params, observe: 'response' }).pipe(
      map((response) => ({
        statuses: response.body ?? [],
        nextMaxId: nextMaxIdFrom(response.headers.get('Link')),
      })),
    );
  }

  bookmarks(maxId?: string, limit?: number): Observable<Status[]> {
    let params = new HttpParams();
    if (maxId) {
      params = params.set('max_id', maxId);
    }
    if (limit) {
      params = params.set('limit', String(limit));
    }
    return this.http.get<Status[]>('/api/v1/bookmarks', { params });
  }

  // --- search ---
  search(
    q: string,
    type?: 'accounts' | 'statuses' | 'hashtags' | 'collections',
    opts?: { resolve?: boolean; limit?: number; offset?: number; homeServer?: boolean },
  ): Observable<SearchResults> {
    let params = new HttpParams().set('q', q);
    if (type) {
      params = params.set('type', type);
    }
    if (opts?.resolve && !this.searchServer.active()) {
      // Asks the server to webfinger accounts it hasn't seen yet (needs auth) —
      // pointless against a search server, where we're anonymous by design.
      params = params.set('resolve', 'true');
    }
    if (opts?.limit) {
      params = params.set('limit', String(opts.limit));
    }
    if (opts?.offset) {
      // Mastodon's /api/v2/search paginates by offset (not max_id) — how "load
      // more" pulls the next page of results for the same query.
      params = params.set('offset', String(opts.offset));
    }
    // Tagged so the server/auth interceptors can divert this one call to a
    // separately chosen search server (see search-server.ts). No-op when none is set.
    return this.http.get<SearchResults>('/api/v2/search', {
      params,
      // The role rides on the *same* context as the diversion flag: search may
      // already be talking to a different host, which is exactly why its failures
      // must not be read as the home server being down.
      context: opts?.homeServer
        ? serverRole('search')
        : searchServerRequest().set(SERVER_ROLE, 'search'),
    });
  }

  /**
   * Ask the signed-in server for its own copy of a remote post, by URL.
   *
   * Deliberately not {@link search}: that may be diverted to a separately
   * chosen search server, whose ids mean nothing on the home server — and
   * `resolve` is skipped there anyway. A deep link needs the home server's id.
   */
  resolveStatusOnHome(url: string): Observable<Status | null> {
    const params = new HttpParams()
      .set('q', url)
      .set('type', 'statuses')
      .set('resolve', 'true')
      .set('limit', '1');
    return this.http
      .get<SearchResults>('/api/v2/search', { params })
      .pipe(map((results) => results.statuses[0] ?? null));
  }

  // --- lists ---
  lists(): Observable<UserList[]> {
    return this.http.get<UserList[]>('/api/v1/lists');
  }

  getList(id: string): Observable<UserList> {
    return this.http.get<UserList>(`/api/v1/lists/${id}`);
  }

  /** `limit` is capped at 40 by Mastodon; analytics pages at the cap to halve calls. */
  listTimeline(id: string, maxId?: string, limit?: number): Observable<Status[]> {
    let params = this.pageParams(maxId);
    if (limit) {
      params = params.set('limit', String(limit));
    }
    return this.http.get<Status[]>(`/api/v1/timelines/list/${id}`, { params });
  }

  // create_list / update_list take form-encoded params, not JSON.
  createList(title: string, repliesPolicy?: ListRepliesPolicy): Observable<UserList> {
    let body = new HttpParams().set('title', title);
    if (repliesPolicy) {
      body = body.set('replies_policy', repliesPolicy);
    }
    return this.http.post<UserList>('/api/v1/lists', body);
  }

  /** Preserve the list title and reply policy when changing Home visibility. */
  updateList(list: UserList, exclusive: boolean): Observable<UserList> {
    return this.editList(list, { exclusive });
  }

  /**
   * Rename a list, change its reply policy, or toggle exclusivity. Mastodon's
   * PUT resets omitted fields to their defaults, so each unchanged field is
   * resent from `list`. Membership is a separate resource and is untouched.
   */
  editList(
    list: UserList,
    changes: { title?: string; replies_policy?: ListRepliesPolicy; exclusive?: boolean },
  ): Observable<UserList> {
    const body = new HttpParams()
      .set('title', changes.title ?? list.title)
      .set('replies_policy', changes.replies_policy ?? list.replies_policy ?? 'list')
      .set('exclusive', String(changes.exclusive ?? !!list.exclusive));
    return this.http.put<UserList>(`/api/v1/lists/${list.id}`, body);
  }

  deleteList(id: string): Observable<unknown> {
    return this.http.delete(`/api/v1/lists/${id}`);
  }

  /** `limit` 0 asks Mastodon for every member in one response, unpaginated. */
  listAccounts(id: string, limit?: number): Observable<Account[]> {
    const params = limit === undefined ? undefined : new HttpParams().set('limit', String(limit));
    return this.http.get<Account[]>(`/api/v1/lists/${id}/accounts`, { params });
  }

  /**
   * One page of a list's members, plus where the next page starts.
   *
   * {@link listAccounts} takes whatever the server gives in one response, which
   * is fine for rendering the Members tab. Anything that acts on *every* member
   * needs the whole list, and Mastodon caps this endpoint at 80 per page with
   * the cursor in the `Link` header — see {@link accountListPage} for why the
   * header is the only place to get it.
   */
  listAccountsPage(
    id: string,
    maxId?: string,
    limit = 80,
  ): Observable<{ accounts: Account[]; nextMaxId: string | null; paginationKnown: boolean }> {
    let params = new HttpParams().set('limit', String(limit));
    if (maxId) {
      params = params.set('max_id', maxId);
    }
    return this.http
      .get<Account[]>(`/api/v1/lists/${id}/accounts`, { params, observe: 'response' })
      .pipe(
        map((response) => ({
          accounts: response.body ?? [],
          nextMaxId: nextMaxIdFrom(response.headers.get('Link')),
          // A full page without an exposed Link header cannot prove completeness.
          paginationKnown: response.headers.has('Link') || (response.body ?? []).length < limit,
        })),
      );
  }

  // --- collections (Mastodon 4.6+) ---
  // Note: the local mock's collection endpoints are stateless stubs (empty
  // lists / 404s), so these are mainly exercised against a real server.
  // The account-scoped lists live under /accounts/{id}/... (verified against
  // mastodon.social) and wrap their payload in `{collections: [...]}`.

  /** Collections curated by the given account. */
  accountCollections(accountId: string): Observable<Collection[]> {
    return this.http
      .get<{ collections: Collection[] }>(`/api/v1/accounts/${accountId}/collections`)
      .pipe(map((r) => r.collections ?? []));
  }

  /** Collections the given account is featured in ("who has me in a collection"). */
  accountInCollections(accountId: string): Observable<Collection[]> {
    return this.http
      .get<{ collections: Collection[] }>(`/api/v1/accounts/${accountId}/in_collections`)
      .pipe(map((r) => r.collections ?? []));
  }

  getCollection(id: string): Observable<CollectionWithAccounts> {
    return this.http.get<CollectionWithAccounts>(`/api/v1/collections/${id}`);
  }

  createCollection(
    name: string,
    description?: string,
    options: Pick<CollectionSettings, 'sensitive' | 'discoverable' | 'language' | 'tag_name'> = {},
  ): Observable<{ collection: Collection }> {
    // mastodon.social rejects the create (422) unless `sensitive` and
    // `discoverable` are present, so send explicit defaults (verified live).
    const body: Record<string, unknown> = {
      name,
      sensitive: options.sensitive ?? false,
      discoverable: options.discoverable ?? false,
    };
    if (description?.trim()) {
      body['description'] = description.trim();
    }
    if (options.tag_name) body['tag_name'] = options.tag_name;
    if (options.language) {
      body['language'] = options.language;
    }
    return this.http.post<{ collection: Collection }>('/api/v1/collections', body);
  }

  updateCollection(
    id: string,
    changes: CollectionSettings,
  ): Observable<{ collection: Collection }> {
    return this.http.patch<{ collection: Collection }>(`/api/v1/collections/${id}`, changes);
  }

  deleteCollection(id: string): Observable<unknown> {
    return this.http.delete(`/api/v1/collections/${id}`);
  }

  addCollectionAccount(
    collectionId: string,
    accountId: string,
  ): Observable<{ collection_item: CollectionItem }> {
    return this.http.post<{ collection_item: CollectionItem }>(
      `/api/v1/collections/${collectionId}/items`,
      { account_id: accountId },
    );
  }

  /** Owner removes an item (a member) from their collection. */
  removeCollectionItem(collectionId: string, itemId: string): Observable<unknown> {
    return this.http.delete(`/api/v1/collections/${collectionId}/items/${itemId}`);
  }

  /** The featured user removes *themselves* from someone else's collection. */
  revokeCollectionItem(collectionId: string, itemId: string): Observable<unknown> {
    return this.http.post(`/api/v1/collections/${collectionId}/items/${itemId}/revoke`, {});
  }

  addToList(id: string, accountId: string): Observable<unknown> {
    return this.http.post(`/api/v1/lists/${id}/accounts`, { account_ids: [accountId] });
  }

  /** Add several accounts in one Mastodon list-membership request. */
  addManyToList(id: string, accountIds: string[]): Observable<unknown> {
    return this.http.post(`/api/v1/lists/${id}/accounts`, { account_ids: accountIds });
  }

  removeFromList(id: string, accountId: string): Observable<unknown> {
    return this.http.request('delete', `/api/v1/lists/${id}/accounts`, {
      body: { account_ids: [accountId] },
    });
  }

  /** Remove several accounts in one Mastodon list-membership request. */
  removeManyFromList(id: string, accountIds: string[]): Observable<unknown> {
    return this.http.request('delete', `/api/v1/lists/${id}/accounts`, {
      body: { account_ids: accountIds },
    });
  }

  dismissNotification(id: string): Observable<unknown> {
    return this.http.post(`/api/v1/notifications/${encodeURIComponent(id)}/dismiss`, {});
  }

  // --- reports ---
  report(
    accountId: string,
    category: string,
    comment: string,
    statusIds?: string[],
    options: { ruleIds?: string[]; forward?: boolean; collectionIds?: string[] } = {},
  ): Observable<unknown> {
    const body: Record<string, unknown> = { account_id: accountId, category };
    if (comment.trim()) {
      body['comment'] = comment.trim();
    }
    if (statusIds?.length) {
      body['status_ids'] = statusIds;
    }
    // Rule ids only mean something on a rule-violation report.
    if (category === 'violation' && options.ruleIds?.length) {
      body['rule_ids'] = options.ruleIds;
    }
    if (options.forward) {
      body['forward'] = true;
    }
    if (options.collectionIds?.length) {
      body['collection_ids'] = options.collectionIds;
    }
    return this.http.post('/api/v1/reports', body);
  }

  // --- announcements ---
  announcements(): Observable<Announcement[]> {
    return this.http.get<Announcement[]>('/api/v1/announcements');
  }

  dismissAnnouncement(id: string): Observable<unknown> {
    return this.http.post(`/api/v1/announcements/${id}/dismiss`, {});
  }

  addAnnouncementReaction(id: string, name: string): Observable<unknown> {
    return this.http.put(`/api/v1/announcements/${id}/reactions/${encodeURIComponent(name)}`, {});
  }

  removeAnnouncementReaction(id: string, name: string): Observable<unknown> {
    return this.http.delete(`/api/v1/announcements/${id}/reactions/${encodeURIComponent(name)}`);
  }

  // --- conversations (DMs) ---
  /**
   * `GET /api/v1/conversations`, newest first. Mastodon pages these by the
   * conversation's last status, so `maxId` is the oldest row's
   * `last_status.id`. 40 is the server's maximum page size.
   */
  conversations(maxId?: string, limit = 40): Observable<Conversation[]> {
    let params = new HttpParams().set('limit', String(limit));
    if (maxId) params = params.set('max_id', maxId);
    return this.http.get<Conversation[]>('/api/v1/conversations', { params });
  }

  markConversationRead(id: string): Observable<Conversation> {
    return this.http.post<Conversation>(`/api/v1/conversations/${id}/read`, {});
  }

  /** `POST /api/v1/conversations/:id/unread` (Mastodon 4.4+). */
  markConversationUnread(id: string): Observable<Conversation> {
    return this.http.post<Conversation>(`/api/v1/conversations/${id}/unread`, {});
  }

  /** Drop a conversation from the list; its posts stay where they are. */
  removeConversation(id: string): Observable<unknown> {
    return this.http.delete(`/api/v1/conversations/${id}`);
  }

  // --- profile / settings ---
  // --- server annual reports ("Wrapstodon") ---

  /** Every report the server has generated for you (Mastodon 4.3+). */
  annualReports(): Observable<AnnualReports> {
    return this.http.get<AnnualReports>('/api/v1/annual_reports');
  }

  /** One year's report (Mastodon 4.4+); 404 when there is none. */
  annualReport(year: number): Observable<AnnualReports> {
    return this.http.get<AnnualReports>(`/api/v1/annual_reports/${year}`);
  }

  /** Whether a report for `year` exists or can be generated (Mastodon 4.6+). */
  annualReportState(year: number): Observable<AnnualReportState> {
    return this.http
      .get<{ state: AnnualReportState }>(`/api/v1/annual_reports/${year}/state`, {
        context: serverRole('background'),
      })
      .pipe(map((body) => body.state));
  }

  /** Ask the server to build the report; it is ready later, not in the response. */
  generateAnnualReport(year: number): Observable<unknown> {
    return this.http.post(`/api/v1/annual_reports/${year}/generate`, {});
  }

  /**
   * The Profile API (Mastodon 4.6, API version 8+; image descriptions from 9).
   * Older servers 404, which callers treat as "not available".
   */
  ownProfile(): Observable<OwnProfile> {
    return this.http.get<OwnProfile>('/api/v1/profile', { context: serverRole('background') });
  }

  /** Set avatar/header descriptions through the Profile API. */
  updateProfileImageDescriptions(
    changes: Partial<Pick<OwnProfile, 'avatar_description' | 'header_description'>>,
  ): Observable<OwnProfile> {
    return this.http.patch<OwnProfile>('/api/v1/profile', changes);
  }

  /** Profile tab switches and author attribution (`PATCH /api/v1/profile`, 4.6). */
  updateProfileSettings(
    changes: Partial<
      Pick<
        OwnProfile,
        'show_media' | 'show_media_replies' | 'show_featured' | 'attribution_domains'
      >
    >,
  ): Observable<OwnProfile> {
    return this.http.patch<OwnProfile>('/api/v1/profile', changes);
  }

  /** Remove the avatar or header without uploading a replacement (Mastodon 4.2+). */
  deleteProfileImage(which: 'avatar' | 'header'): Observable<Account> {
    return this.http.delete<Account>(`/api/v1/profile/${which}`);
  }

  updateCredentials(form: FormData): Observable<Account> {
    return this.http.patch<Account>('/api/v1/accounts/update_credentials', form);
  }

  mutes(): Observable<Account[]> {
    return this.http.get<Account[]>('/api/v1/mutes');
  }

  blocks(): Observable<Account[]> {
    return this.http.get<Account[]>('/api/v1/blocks');
  }

  /**
   * One page of the mute or block list, plus where the next page starts.
   *
   * These two lists are the app's only `Link`-paginated reads. Everywhere else
   * pages by the last item's own id, which cannot work here: Mastodon paginates
   * mutes and blocks by *relationship* id, a value that appears nowhere in the
   * account objects it returns. The cursor is only ever in the `Link` header, so
   * reading the whole list means reading that header.
   *
   * A server that returns no `Link` (our mock, which answers with the entire
   * list at once) simply yields `nextMaxId: null` and the caller stops.
   */
  accountListPage(
    kind: 'mutes' | 'blocks',
    maxId?: string,
    limit = 80,
  ): Observable<{ accounts: Account[]; nextMaxId: string | null }> {
    let params = new HttpParams().set('limit', String(limit));
    if (maxId) {
      params = params.set('max_id', maxId);
    }
    return this.http.get<Account[]>(`/api/v1/${kind}`, { params, observe: 'response' }).pipe(
      map((response) => ({
        accounts: response.body ?? [],
        nextMaxId: nextMaxIdFrom(response.headers.get('Link')),
      })),
    );
  }

  /**
   * One page of the domains the user has blocked (`GET /api/v1/domain_blocks`).
   *
   * Returns bare strings, not entities — `AccountDomainBlock` ids are never
   * exposed, so as with {@link accountListPage} the only cursor is the `Link`
   * header. Mastodon defaults to 100 and caps at 200.
   */
  domainBlocksPage(
    maxId?: string,
    limit = 100,
  ): Observable<{ domains: string[]; nextMaxId: string | null }> {
    let params = new HttpParams().set('limit', String(limit));
    if (maxId) {
      params = params.set('max_id', maxId);
    }
    return this.http.get<string[]>('/api/v1/domain_blocks', { params, observe: 'response' }).pipe(
      map((response) => ({
        domains: response.body ?? [],
        nextMaxId: nextMaxIdFrom(response.headers.get('Link')),
      })),
    );
  }

  /**
   * Block a domain: hides its public posts and notifications, drops its
   * followers, and stops new follows from it.
   *
   * Sent as `FormData` rather than JSON because the documented parameter is
   * form data, and our mock declares it as `Form()` — FormData is the one
   * encoding both it and real Mastodon accept. Succeeds even when the domain is
   * already blocked or doesn't exist; only a blank or malformed domain 422s.
   */
  /**
   * How many of your follows and followers a domain block would cut
   * (`GET /api/v1/domain_blocks/preview`, Mastodon 4.4+).
   */
  domainBlockPreview(
    domain: string,
  ): Observable<{ following_count: number; followers_count: number }> {
    return this.http.get<{ following_count: number; followers_count: number }>(
      '/api/v1/domain_blocks/preview',
      { params: new HttpParams().set('domain', domain) },
    );
  }

  blockDomain(domain: string): Observable<unknown> {
    const form = new FormData();
    form.append('domain', domain);
    return this.http.post('/api/v1/domain_blocks', form);
  }

  /**
   * Unblock a domain (`DELETE /api/v1/domain_blocks`).
   *
   * The parameter rides in the query string: `HttpClient.delete` has no body
   * overload that survives every proxy, and the mock reads the query first for
   * exactly this reason. Idempotent — unblocking something that was never
   * blocked is a 200.
   */
  unblockDomain(domain: string): Observable<unknown> {
    return this.http.delete('/api/v1/domain_blocks', {
      params: new HttpParams().set('domain', domain),
    });
  }

  /** Mute an account, optionally auto-expiring after `duration` seconds. */
  muteAccount(id: string, duration?: number): Observable<Relationship> {
    return this.http.post<Relationship>(
      `/api/v1/accounts/${id}/mute`,
      duration ? { duration } : {},
    );
  }

  unmuteAccount(id: string): Observable<Relationship> {
    return this.http.post<Relationship>(`/api/v1/accounts/${id}/unmute`, {});
  }

  block(id: string): Observable<Relationship> {
    return this.http.post<Relationship>(`/api/v1/accounts/${id}/block`, {});
  }

  unblockAccount(id: string): Observable<Relationship> {
    return this.http.post<Relationship>(`/api/v1/accounts/${id}/unblock`, {});
  }

  followRequests(): Observable<Account[]> {
    return this.http.get<Account[]>('/api/v1/follow_requests');
  }

  authorizeFollowRequest(id: string): Observable<Relationship> {
    return this.http.post<Relationship>(`/api/v1/follow_requests/${id}/authorize`, {});
  }

  rejectFollowRequest(id: string): Observable<Relationship> {
    return this.http.post<Relationship>(`/api/v1/follow_requests/${id}/reject`, {});
  }

  // --- tags ---
  getTag(name: string): Observable<Tag> {
    return this.http.get<Tag>(`/api/v1/tags/${encodeURIComponent(name)}`);
  }

  followTag(name: string): Observable<Tag> {
    return this.accountMutation(
      this.tagMutation(this.http.post<Tag>(`/api/v1/tags/${encodeURIComponent(name)}/follow`, {})),
      'tags',
    );
  }

  unfollowTag(name: string): Observable<Tag> {
    return this.accountMutation(
      this.tagMutation(
        this.http.post<Tag>(`/api/v1/tags/${encodeURIComponent(name)}/unfollow`, {}),
      ),
      'tags',
    );
  }

  featureTag(name: string): Observable<Tag> {
    return this.tagMutation(
      this.http.post<Tag>(`/api/v1/tags/${encodeURIComponent(name)}/feature`, {}),
    );
  }

  unfeatureTag(name: string): Observable<Tag> {
    return this.tagMutation(
      this.http.post<Tag>(`/api/v1/tags/${encodeURIComponent(name)}/unfeature`, {}),
    );
  }

  followedTags(): Observable<Tag[]> {
    return this.http.get<Tag[]>('/api/v1/followed_tags');
  }

  /**
   * One page of followed hashtags, plus where the next page starts.
   *
   * Followed tags paginate by the *tag-follow* id, which — like favourites and
   * the mute/block lists — appears nowhere in the `Tag` objects returned, so the
   * cursor is only ever in the `Link` header. The plain `followedTags()` above
   * reads the first page and is what the Feeds screen wants; this is for
   * walking the whole list, which exporting has to do.
   */
  followedTagsPage(
    maxId?: string,
    limit = 100,
    background = false,
  ): Observable<{ tags: Tag[]; nextMaxId: string | null }> {
    let params = new HttpParams().set('limit', String(limit));
    if (maxId) {
      params = params.set('max_id', maxId);
    }
    return this.http
      .get<Tag[]>('/api/v1/followed_tags', {
        params,
        observe: 'response',
        context: serverRole(background ? 'background' : 'home'),
      })
      .pipe(
        map((response) => ({
          tags: response.body ?? [],
          nextMaxId: nextMaxIdFrom(response.headers.get('Link')),
        })),
      );
  }

  /**
   * Hashtags the account posts with but does not feature yet
   * (`GET /api/v1/featured_tags/suggestions`). Explore → Tags offers them to follow.
   */
  featuredTagSuggestions(): Observable<Tag[]> {
    return this.http.get<Tag[]>('/api/v1/featured_tags/suggestions', {
      context: serverRole('background'),
    });
  }

  featuredTags(): Observable<FeaturedTag[]> {
    return this.http.get<FeaturedTag[]>('/api/v1/featured_tags', {
      context: serverRole('background'),
    });
  }

  // --- explore / discovery (anonymous-friendly) ---
  instanceInfo(): Observable<InstanceInfo> {
    return this.http.get<InstanceInfo>('/api/v2/instance', { context: serverRole('background') });
  }

  trendingStatuses(): Observable<Status[]> {
    return this.http.get<Status[]>('/api/v1/trends/statuses', {
      context: serverRole('background'),
    });
  }

  /**
   * Trending hashtags. Applies the client-side {@link TrendLanguageFilter}
   * centrally so every trending-tag surface (left rail, Explore, Search)
   * respects the "exclude languages I don't know" setting without its own wiring.
   */
  trendingTags(): Observable<Tag[]> {
    return this.http
      .get<Tag[]>('/api/v1/trends/tags', { context: serverRole('background') })
      .pipe(map((tags) => this.trendLangFilter.apply(tags)));
  }

  trendingLinks(): Observable<TrendLink[]> {
    return this.http.get<TrendLink[]>('/api/v1/trends/links', {
      context: serverRole('background'),
    });
  }

  // --- instance "about" info ---
  instanceRules(): Observable<InstanceRule[]> {
    return this.http.get<InstanceRule[]>('/api/v1/instance/rules', {
      context: serverRole('background'),
    });
  }

  // The endpoint 404s when no ToS is configured; callers treat that as "none".
  termsOfService(): Observable<TermsOfService> {
    return this.http.get<TermsOfService>('/api/v1/instance/terms_of_service', {
      context: serverRole('background'),
    });
  }

  /** The server's privacy policy (`GET /api/v1/instance/privacy_policy`, 4.0+). */
  privacyPolicy(): Observable<PrivacyPolicy> {
    return this.http.get<PrivacyPolicy>('/api/v1/instance/privacy_policy', {
      context: serverRole('background'),
    });
  }

  /**
   * Servers this one limits or suspends (`GET /api/v1/instance/domain_blocks`).
   * Admins choose who may see it, so a 401/403 means "not public", not an error.
   */
  moderatedServers(): Observable<ModeratedServer[]> {
    return this.http.get<ModeratedServer[]>('/api/v1/instance/domain_blocks', {
      context: serverRole('background'),
    });
  }

  customEmojis(): Observable<CustomEmoji[]> {
    return this.http.get<CustomEmoji[]>('/api/v1/custom_emojis', {
      context: serverRole('background'),
    });
  }

  /**
   * Self-service signup. Needs an app token (client_credentials) so the call is
   * authenticated the way a real client would be; returns the new account's token.
   */
  register(
    appToken: string,
    body: { username: string; email: string; password: string; agreement: boolean },
  ): Observable<OAuthTokenResponse> {
    const form = new HttpParams()
      .set('username', body.username)
      .set('email', body.email)
      .set('password', body.password)
      .set('agreement', String(body.agreement));
    // Bypass the global interceptor's active token: registration uses the app token.
    return this.http.post<OAuthTokenResponse>('/api/v1/accounts', form, {
      headers: { Authorization: `Bearer ${appToken}` },
    });
  }

  /** Acquire an app-scoped token via the client_credentials grant. */
  clientCredentialsToken(clientId: string, clientSecret: string): Observable<OAuthTokenResponse> {
    const body = new HttpParams()
      .set('grant_type', 'client_credentials')
      .set('client_id', clientId)
      .set('client_secret', clientSecret)
      .set('scope', 'read write follow');
    return this.http.post<OAuthTokenResponse>('/oauth/token', body);
  }

  /** Exercise the email-confirmation endpoint (the mock accepts and no-ops). */
  confirmEmail(): Observable<unknown> {
    return this.http.post('/api/v1/emails/confirmations', {});
  }

  // --- full OAuth flow (alternative to dev-login) ---
  registerApp(
    clientName: string,
    redirectUri: string,
    scopes = 'read write follow',
  ): Observable<OAuthApp> {
    return this.http.post<OAuthApp>(
      '/api/v1/apps',
      { client_name: clientName, redirect_uris: redirectUri, scopes },
      { context: signInRequest() },
    );
  }

  /**
   * Redeem an authorization code. `codeVerifier` is the PKCE secret that was
   * hashed into the `code_challenge` on the authorize request; instances that
   * support PKCE (Mastodon 4.3+) bind the code to it, and instances that don't
   * ignore the extra parameter — so it is always sent.
   */
  exchangeCode(params: {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    code: string;
    codeVerifier?: string;
  }): Observable<OAuthTokenResponse> {
    let body = new HttpParams()
      .set('grant_type', 'authorization_code')
      .set('client_id', params.clientId)
      .set('client_secret', params.clientSecret)
      .set('redirect_uri', params.redirectUri)
      .set('code', params.code);
    if (params.codeVerifier) {
      body = body.set('code_verifier', params.codeVerifier);
    }
    return this.http.post<OAuthTokenResponse>('/oauth/token', body);
  }

  // --- preferences ---
  preferences(): Observable<Preferences> {
    return this.http.get<Preferences>('/api/v1/preferences');
  }

  // --- filters (v2) ---
  filters(): Observable<ContentFilter[]> {
    return this.http.get<ContentFilter[]>('/api/v2/filters');
  }

  getFilter(id: string): Observable<ContentFilter> {
    return this.http.get<ContentFilter>(`/api/v2/filters/${id}`);
  }

  createFilter(draft: {
    title: string;
    context: FilterContext[];
    filter_action: FilterAction;
    expires_in?: number | null;
    keywords_attributes?: FilterKeywordDraft[];
  }): Observable<ContentFilter> {
    return this.http.post<ContentFilter>('/api/v2/filters', draft);
  }

  updateFilter(
    id: string,
    changes: {
      title?: string;
      context?: FilterContext[];
      filter_action?: FilterAction;
      expires_in?: number | null;
    },
  ): Observable<ContentFilter> {
    return this.http.put<ContentFilter>(`/api/v2/filters/${id}`, changes);
  }

  deleteFilter(id: string): Observable<unknown> {
    return this.http.delete(`/api/v2/filters/${id}`);
  }

  addFilterKeyword(
    filterId: string,
    keyword: string,
    wholeWord: boolean,
  ): Observable<FilterKeyword> {
    return this.http.post<FilterKeyword>(`/api/v2/filters/${filterId}/keywords`, {
      keyword,
      whole_word: wholeWord,
    });
  }

  deleteFilterKeyword(keywordId: string): Observable<unknown> {
    return this.http.delete(`/api/v2/filters/keywords/${keywordId}`);
  }

  /** Filter one specific post (`POST /api/v2/filters/:id/statuses`). */
  addFilterStatus(filterId: string, statusId: string): Observable<FilterStatus> {
    return this.http.post<FilterStatus>(`/api/v2/filters/${filterId}/statuses`, {
      status_id: statusId,
    });
  }

  /** Stop filtering a post; `id` is the FilterStatus id, not the post's. */
  removeFilterStatus(id: string): Observable<unknown> {
    return this.http.delete(`/api/v2/filters/statuses/${id}`);
  }

  private pageParams(maxId?: string): HttpParams {
    let params = new HttpParams().set('limit', '20');
    if (maxId) {
      params = params.set('max_id', maxId);
    }
    return params;
  }
}
