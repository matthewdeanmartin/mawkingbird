import {
  Component,
  Signal,
  WritableSignal,
  computed,
  effect,
  inject,
  input,
  output,
  Injectable,
  linkedSignal,
  signal,
  untracked,
  ChangeDetectionStrategy,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import {
  Observable,
  catchError,
  finalize,
  forkJoin,
  map,
  of,
  shareReplay,
  switchMap,
  throwError,
} from 'rxjs';
import { serializeMastodonQuery } from '../discovery/search/mastodon-query-serializer';
import { UiLocale } from '../i18n/locale';
import { MS_ID, postLanguage } from '../language/account-language';
import { languageName } from '../language/language-catalog';
import { LiteBlueskyReader } from './lite-bluesky-reader';
import { LiteChatEditor } from './lite-chat-editor';
import { LiteIdentity } from './lite-identity';
import {
  directParticipants,
  sameDirectAudience,
} from '../publishing/conversations/direct-audience';
import { Auth } from '../platform/session/auth';
import { LiteProfileActions } from './lite-profile-actions';
import { KnownLanguages } from '../language/trend-language-filter';
import { qualifiedHandle } from '../accounts/account-handle';
import { accountProfilePath, parseAccountRoute } from '../accounts/account-route';
import { MbButton } from '../design-system/button/button';
import { Api } from '../platform/api/api';
import {
  Account,
  Context,
  Conversation,
  MastodonNotification,
  SearchResults,
  Status,
  UserList,
} from '../platform/api/models';
import { keepPortableAddress } from '../posts/copy-link/portable-address';
import { StatusCard } from '../posts/status-card/status-card';
import { Compose } from '../publishing/compose/compose';
import { LiteFeed, LitePageLoader, statusPages } from './lite-feed';
import { LiteNewPill } from './lite-new-pill';
import { keepPlace } from './lite-place';
import { LiteStatus } from './lite-status';
import { LiteStore, PageLoader, STALE_MS, ValueOptions, ValueState, byLastId } from './lite-store';

// i18n lite.request.approved: Follow request approved.
// i18n lite.request.denied: Follow request declined.
// i18n lite.noLists: You have no lists.
// i18n lite.searchLabel: Search posts, people and hashtags
// i18n lite.searchButton: Search
// i18n lite.people: People
// i18n lite.hashtags: Hashtags
// i18n lite.home.posted: Posted.
// i18n lite.posts: Posts
// i18n lite.noResults: No results.
// i18n lite.thread: Thread
// i18n lite.notFound: This post or profile isn't available.
// i18n lite.posts.count: {{count}} posts
// i18n lite.followers: {{count}} followers
// i18n lite.notification.favourite: {{name}} favourited your post
// i18n lite.notification.reblog: {{name}} boosted your post
// i18n lite.notification.follow: {{name}} followed you
// i18n lite.notification.follow_request: {{name}} asked to follow you
// i18n lite.notification.poll: A poll you took part in has ended
// i18n lite.notification.update: {{name}} edited a post you interacted with
// i18n lite.notification.other: {{name}}: {{type}}

/**
 * Page titles reuse the full app's short names (shell.nav.*, listDialog.lists,
 * pages.bookmarks.tab.bookmarks) so a screen is called the same thing in its
 * Lite nav link, its heading and the full app, in every language.
 *
 * Lite pages: one request per view, the shared status card, and everything
 * held in {@link LiteStore} for the visit — coming back to a screen is instant
 * and only the Refresh button reloads it.
 */
const PAGE = 20;

/** A route parameter as a signal; the page reacts when it changes in place. */
function param(name: string): Signal<string> {
  const route = inject(ActivatedRoute);
  const params = toSignal(route.paramMap, { initialValue: route.snapshot.paramMap });
  return computed(() => params().get(name) ?? '');
}

function queryParam(name: string): Signal<string> {
  const route = inject(ActivatedRoute);
  const params = toSignal(route.queryParamMap, { initialValue: route.snapshot.queryParamMap });
  return computed(() => params().get(name) ?? '');
}

/** Run `reload` when the reader presses Refresh while this screen is showing. */
function onRefresh(reload: () => void): void {
  const store = inject(LiteStore);
  let seen = store.refreshTick();
  effect(() => {
    const tick = store.refreshTick();
    if (tick === seen) return;
    seen = tick;
    untracked(reload);
  });
}

/** A held single value for a key that can change in place (another thread, profile). */
function heldValue<T>(
  key: Signal<string>,
  fetch: (key: string) => Observable<T>,
  options: (key: string) => ValueOptions<T> = () => ({}),
): Signal<WritableSignal<ValueState<T>>> {
  const store = inject(LiteStore);
  const held = computed(() => {
    const k = key();
    return store.valueState(
      k,
      () => fetch(k),
      untracked(() => options(k)),
    );
  });
  // Coming back to a held screen: check it once if it is out of date.
  effect(() => {
    const k = key();
    const state = held();
    untracked(() =>
      store.checkValueIfStale(state, () => fetch(k), options(k).staleMs ?? STALE_MS.feed),
    );
  });
  onRefresh(() => {
    const k = key();
    store.fetchValue(held(), () => fetch(k));
  });
  return held;
}

@Component({
  selector: 'app-lite-home',
  imports: [Compose, LiteFeed, TranslocoPipe],
  template: `<h1 class="lite-title">{{ 'shell.nav.home' | transloco }}</h1>
    <!-- The quick composer, as on the full app's Home; Write is the full writer. -->
    <div class="lite-quick-compose">
      <app-compose [compact]="true" draftContext="lite-home" (posted)="posted($event)" />
      <!-- Sent, queued or still a draft must be obvious after a shaky send:
           queued posts get compose's own Outbox message and the nav count. -->
      @if (justPosted()) {
        <p class="lite-posted" role="status">{{ 'lite.home.posted' | transloco }}</p>
      }
    </div>
    <app-lite-feed
      key="home"
      [load]="load"
      [savedPath]="auth.isBlueskyPrimary ? undefined : '/api/v1/timelines/home'"
    />`,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    .lite-quick-compose {
      padding: 0 16px 12px;
      border-block-end: 1px solid var(--border);
    }
    .lite-posted {
      margin: 6px 0 0;
      font-size: 14px;
      color: var(--muted);
    }
  `,
})
export class LiteHome {
  protected readonly auth = inject(Auth);
  private readonly bluesky = inject(LiteBlueskyReader);
  private readonly api = inject(Api);
  private readonly store = inject(LiteStore);
  protected readonly load: LitePageLoader = (maxId) =>
    this.auth.isBlueskyPrimary ? this.bluesky.home(maxId) : this.api.homeTimeline(maxId, PAGE);

  protected readonly justPosted = signal(false);
  private postedTimer: ReturnType<typeof setTimeout> | null = null;

  /** Show the reader's own post at the top of the held Home at once, and say it went out. */
  protected posted(status: Status): void {
    this.justPosted.set(true);
    if (this.postedTimer) clearTimeout(this.postedTimer);
    this.postedTimer = setTimeout(() => this.justPosted.set(false), 6_000);
    this.store
      .pagedState(
        'home',
        statusPages(this.load),
        this.auth.isBlueskyPrimary ? undefined : '/api/v1/timelines/home',
      )
      .update((s) => ({ ...s, items: [status, ...s.items.filter((x) => x.id !== status.id)] }));
  }
}

@Component({
  selector: 'app-lite-bookmarks',
  imports: [LiteFeed, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<h1 class="lite-title">{{ 'pages.bookmarks.tab.bookmarks' | transloco }}</h1>
    <app-lite-feed
      key="bookmarks"
      [load]="load"
      [savedPath]="auth.isBlueskyPrimary ? undefined : '/api/v1/bookmarks'"
    />`,
})
export class LiteBookmarks {
  protected readonly auth = inject(Auth);
  private readonly bluesky = inject(LiteBlueskyReader);
  private readonly api = inject(Api);
  protected readonly load: LitePageLoader = (maxId) =>
    this.auth.isBlueskyPrimary ? this.bluesky.bookmarks(maxId) : this.api.bookmarks(maxId, PAGE);
}

@Component({
  selector: 'app-lite-tag',
  imports: [LiteFeed],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<h1 class="lite-title">#{{ tag() }}</h1>
    <app-lite-feed [key]="'tag:' + tag()" [load]="load()" filterContext="public" />`,
})
export class LiteTag {
  protected readonly auth = inject(Auth);
  private readonly bluesky = inject(LiteBlueskyReader);
  protected readonly tag = param('tag');
  private readonly api = inject(Api);
  protected readonly load = computed<LitePageLoader>(() => {
    const tag = this.tag();
    if (this.auth.isBlueskyPrimary) return (cursor) => this.bluesky.tag(tag, cursor);
    return (maxId) => this.api.tagTimeline(tag, maxId, PAGE);
  });
}

@Component({
  selector: 'app-lite-list',
  imports: [LiteFeed],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<h1 class="lite-title">{{ list()().value?.title ?? '' }}</h1>
    <app-lite-feed
      [key]="'list:' + id()"
      [load]="load()"
      [savedPath]="auth.isBlueskyPrimary ? undefined : '/api/v1/timelines/list/' + id()"
    />`,
})
export class LiteListTimeline {
  protected readonly auth = inject(Auth);
  private readonly bluesky = inject(LiteBlueskyReader);
  protected readonly id = param('id');
  private readonly api = inject(Api);
  protected readonly list = heldValue(
    computed(() => `list-info:${this.id()}`),
    (key) =>
      this.auth.isBlueskyPrimary
        ? this.bluesky.list(key.slice('list-info:'.length))
        : this.api.getList(key.slice('list-info:'.length)),
  );
  protected readonly load = computed<LitePageLoader>(() => {
    const id = this.id();
    if (this.auth.isBlueskyPrimary) return (cursor) => this.bluesky.listFeed(id, cursor);
    return (maxId) => this.api.listTimeline(id, maxId, PAGE);
  });
}

@Component({
  selector: 'app-lite-lists',
  imports: [LiteStatus, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<h1 class="lite-title">{{ 'listDialog.lists' | transloco }}</h1>
    @let s = lists()();
    <app-lite-status
      [loading]="s.loading"
      [failed]="s.failed"
      [hasContent]="!!s.value"
      [loadedAt]="s.loadedAt"
      (retry)="retry()"
    />
    @if (s.value; as all) {
      <ul class="lite-rows">
        @for (list of all; track list.id) {
          <li>
            <a [routerLink]="['/m/lists', list.id]">{{ list.title }}</a>
          </li>
        } @empty {
          <li class="muted">{{ 'lite.noLists' | transloco }}</li>
        }
      </ul>
    }`,
})
export class LiteLists {
  protected readonly auth = inject(Auth);
  private readonly bluesky = inject(LiteBlueskyReader);
  private readonly api = inject(Api);
  private readonly store = inject(LiteStore);
  protected readonly lists = heldValue<UserList[]>(
    computed(() => 'lists'),
    () => (this.auth.isBlueskyPrimary ? this.bluesky.lists() : this.api.lists()),
  );

  protected retry(): void {
    this.store.fetchValue(this.lists(), () =>
      this.auth.isBlueskyPrimary ? this.bluesky.lists() : this.api.lists(),
    );
  }
}

@Injectable({ providedIn: 'root' })
class LiteFollowRequests {
  private readonly auth = inject(Auth);
  private readonly api = inject(Api);
  readonly decisions = linkedSignal<
    string,
    Record<string, 'approved' | 'denied' | 'pending' | 'failed'>
  >({
    source: () => this.auth.identityKey(),
    computation: () => ({}),
  });
  decide(n: MastodonNotification, approve: boolean): void {
    const owner = this.auth.identityKey();
    const previous = this.decisions()[n.id];
    if ((previous && previous !== 'failed') || !this.auth.matchesStoredAccount()) return;
    this.decisions.update((all) => ({ ...all, [n.id]: 'pending' }));
    const request = approve
      ? this.api.authorizeFollowRequest(n.account.id)
      : this.api.rejectFollowRequest(n.account.id);
    const finish = (state: 'approved' | 'denied' | 'failed') => {
      if (this.auth.identityKey() === owner && this.auth.matchesStoredAccount())
        this.decisions.update((all) => ({ ...all, [n.id]: state }));
    };
    request.subscribe({
      next: () => finish(approve ? 'approved' : 'denied'),
      error: () => finish('failed'),
    });
  }
}

/**
 * Notifications as one line each, with the post underneath when there is one.
 * No grouping, no relationship lookups, no extra requests per row.
 */
@Component({
  selector: 'app-lite-notifications',
  imports: [LiteNewPill, LiteStatus, MbButton, RouterLink, StatusCard, TranslocoPipe],
  template: `<h1 class="lite-title">{{ 'shell.nav.inbox' | transloco }}</h1>
    @let s = held();
    <app-lite-status
      [loading]="s.loading"
      [refreshing]="s.refreshing"
      [failed]="s.failed"
      [fromSaved]="s.fromSaved"
      [hasContent]="s.items.length > 0"
      [loadedAt]="s.loadedAt"
      (retry)="retry()"
    />
    <app-lite-new-pill [count]="s.incoming.length" (show)="place.showIncoming()" />
    @for (n of s.items; track n.id) {
      <section class="lite-notification" [attr.data-lite-item]="n.id">
        @if (n.type !== 'mention' && n.type !== 'status') {
          <p class="line">
            <a [routerLink]="['/m/accounts', n.account.id]">{{
              line(n) | transloco: { name: name(n.account), type: n.type }
            }}</a>
          </p>
        }
        @if (n.type === 'follow_request') {
          @let result = decisions()[n.id];
          @if (result === 'approved' || result === 'denied') {
            <p role="status">
              {{
                (result === 'approved' ? 'lite.request.approved' : 'lite.request.denied')
                  | transloco
              }}
            </p>
          } @else {
            <button mbButton [disabled]="result === 'pending'" (click)="decide(n, true)">
              {{ 'pages.notifications.requests.approve' | transloco }}
            </button>
            <button
              mbButton
              variant="link"
              [disabled]="result === 'pending'"
              (click)="decide(n, false)"
            >
              {{ 'pages.notifications.requests.deny' | transloco }}
            </button>
            @if (result === 'failed') {
              <p role="alert">{{ 'pages.notifications.requests.error' | transloco }}</p>
            }
          }
        }
        @if (n.type === 'mention' && n.status) {
          <a [routerLink]="['/m/statuses', n.status.id]">{{
            'trackResult.openThread' | transloco
          }}</a>
        }
        @if (n.status) {
          <app-status-card [status]="n.status" filterContext="notifications" />
        }
      </section>
    } @empty {
      @if (s.loadedAt !== null && !s.loading && !s.failed) {
        <p class="lite-intro">{{ 'pages.notifications.empty' | transloco }}</p>
      }
    }
    @if (s.items.length && !s.failed && !s.refreshing) {
      @if (s.loading) {
        <app-lite-status [loading]="true" />
      } @else if (!s.done) {
        <button mbButton variant="outline" type="button" class="lite-more" (click)="more()">
          {{ 'lite.feed.more' | transloco }}
        </button>
      }
    }`,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    .line {
      margin: 0;
      padding: 10px 16px 4px;
      font-size: 14px;
    }
    .lite-notification {
      border-block-end: 1px solid var(--border);
    }
  `,
})
export class LiteNotifications {
  protected readonly auth = inject(Auth);
  private readonly bluesky = inject(LiteBlueskyReader);
  private readonly requests = inject(LiteFollowRequests);
  protected readonly decisions = this.requests.decisions;
  protected decide(n: MastodonNotification, approve: boolean): void {
    this.requests.decide(n, approve);
  }
  private readonly api = inject(Api);
  private readonly store = inject(LiteStore);
  private readonly loader: PageLoader<MastodonNotification> = (cursor) =>
    this.auth.isBlueskyPrimary
      ? this.bluesky.notifications(cursor)
      : this.api.notifications(cursor, { limit: PAGE }).pipe(map(byLastId));
  private readonly state = this.store.pagedState(
    'notifications',
    this.loader,
    this.auth.isBlueskyPrimary ? undefined : '/api/v1/notifications',
  );
  protected readonly held = computed(() => this.state());
  protected readonly place = keepPlace(computed(() => this.state));

  constructor() {
    onRefresh(() => this.store.reload(this.state, this.loader));
    // Coming back: check once if it is out of date.
    queueMicrotask(() => this.store.checkIfStale(this.state, this.loader, STALE_MS.feed));
  }

  protected more(): void {
    this.store.more(this.state, this.loader);
  }

  protected retry(): void {
    if (this.state().items.length) this.store.reload(this.state, this.loader);
    else this.store.more(this.state, this.loader);
  }

  protected line(n: MastodonNotification): string {
    const known = ['favourite', 'reblog', 'follow', 'follow_request', 'poll', 'update'];
    return `lite.notification.${known.includes(n.type) ? n.type : 'other'}`;
  }

  protected name(account: Account): string {
    return account.display_name || account.username;
  }
}

/**
 * A post with its conversation. The post itself shows at once when the phone
 * has it (from the feed it was tapped in, or saved on disk); the replies load
 * separately, so a slow context request never hides text already on screen.
 */
@Component({
  selector: 'app-lite-thread',
  imports: [LiteStatus, StatusCard, TranslocoPipe],
  template: `<h1 class="lite-title">{{ 'lite.thread' | transloco }}</h1>
    @let f = focus()();
    @let c = context()();
    <app-lite-status
      [loading]="f.loading && !f.value"
      [refreshing]="(f.loading || c.loading) && !!f.value"
      [failed]="f.failed || c.failed"
      [fromSaved]="f.fromSaved"
      [hasContent]="!!f.value"
      [loadedAt]="f.loadedAt"
      (retry)="retry()"
    />
    @if (f.value; as post) {
      @for (p of c.value?.ancestors ?? []; track p.id) {
        <app-status-card [status]="p" filterContext="thread" />
      }
      <div class="focus">
        <app-status-card [status]="post" filterContext="thread" />
      </div>
      @for (p of c.value?.descendants ?? []; track p.id) {
        <app-status-card [status]="p" filterContext="thread" />
      }
    } @else if (f.failed) {
      <p class="lite-intro muted">{{ 'lite.notFound' | transloco }}</p>
    }`,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    .focus {
      border-inline-start: 3px solid var(--accent);
    }
  `,
})
export class LiteThread {
  protected readonly auth = inject(Auth);
  private readonly bluesky = inject(LiteBlueskyReader);
  private readonly id = param('id');
  private readonly api = inject(Api);
  private readonly store = inject(LiteStore);
  // The focus and replies share the same AT Protocol thread request on first open and refresh.
  private readonly pendingThreads = new Map<string, ReturnType<LiteBlueskyReader['thread']>>();
  private thread(id: string) {
    const held = this.pendingThreads.get(id);
    if (held) return held;
    const pending = this.bluesky.thread(id).pipe(
      finalize(() => this.pendingThreads.delete(id)),
      shareReplay({ bufferSize: 1, refCount: true }),
    );
    this.pendingThreads.set(id, pending);
    return pending;
  }
  private readonly fetchFocus = (key: string) =>
    this.auth.isBlueskyPrimary
      ? this.thread(key.slice('status:'.length)).pipe(map((t) => t.post))
      : this.api.getStatus(key.slice('status:'.length));
  // Let the store retain the conversation on failure and expose its retry state.
  private readonly fetchContext = (key: string) =>
    this.auth.isBlueskyPrimary
      ? this.thread(key.slice('context:'.length)).pipe(map((t) => t.context))
      : this.api.getContext(key.slice('context:'.length));
  protected readonly focus = heldValue<Status>(
    computed(() => `status:${this.id()}`),
    this.fetchFocus,
    (key) => {
      const id = key.slice('status:'.length);
      return {
        seed: this.store.knownStatus(id),
        savedPath: this.auth.isBlueskyPrimary ? undefined : `/api/v1/statuses/${id}`,
      };
    },
  );
  protected readonly context = heldValue<Context>(
    computed(() => `context:${this.id()}`),
    this.fetchContext,
    (key) => ({
      savedPath: this.auth.isBlueskyPrimary
        ? undefined
        : `/api/v1/statuses/${key.slice('context:'.length)}/context`,
    }),
  );
  /** Copied from the address bar, the link opens on any server. */
  private readonly portableAddress = keepPortableAddress(
    this.id,
    computed(() => this.focus()().value ?? null),
    'lite',
  );

  protected retry(): void {
    const id = this.id();
    this.store.fetchValue(this.focus(), () => this.fetchFocus(`status:${id}`));
    this.store.fetchValue(this.context(), () => this.fetchContext(`context:${id}`));
  }
}

/** A profile: who it is, and their posts. Pinned posts, media walls and analytics stay in the full app. */
@Component({
  selector: 'app-lite-profile',
  imports: [LiteFeed, LiteStatus, LiteProfileActions, TranslocoPipe],
  template: `@let s = profile()();
    <app-lite-status
      [loading]="s.loading && !s.value"
      [failed]="s.failed && !s.value"
      [hasContent]="!!s.value"
      [loadedAt]="s.loadedAt"
      (retry)="retry()"
    />
    @if (s.value; as a) {
      <header class="lite-profile">
        <h1 class="lite-title">{{ a.display_name || a.username }}</h1>
        <p class="muted">&#64;{{ a.acct }}</p>
        @if (a.note) {
          <div class="lite-bio" [innerHTML]="a.note"></div>
        }
        @for (subject of [a]; track subject.id) {
          <app-lite-profile-actions [account]="subject" />
        }
        <p class="muted">
          {{ 'lite.posts.count' | transloco: { count: a.statuses_count } }} ·
          {{ 'lite.followers' | transloco: { count: a.followers_count } }}
        </p>
      </header>
      <app-lite-feed
        [key]="'profile-posts:' + a.id"
        [load]="postsOf(a.id)"
        [savedPath]="auth.isBlueskyPrimary ? undefined : '/api/v1/accounts/' + a.id + '/statuses'"
        filterContext="account"
      />
    } @else if (s.failed) {
      <p class="lite-intro muted">{{ 'lite.notFound' | transloco }}</p>
    }`,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    .lite-bio {
      margin-inline: 16px;
      overflow-wrap: anywhere;
    }
    .lite-profile p {
      margin: 0 16px 6px;
    }
  `,
})
export class LiteProfile {
  protected readonly auth = inject(Auth);
  private readonly bluesky = inject(LiteBlueskyReader);
  private readonly id = param('id');
  private readonly handle = param('handle');
  private readonly api = inject(Api);
  private readonly store = inject(LiteStore);
  private readonly fetch = (key: string): Observable<Account> => {
    if (this.auth.isBlueskyPrimary)
      return this.bluesky.profile(key.slice('profile:'.length).split(' ')[0]);
    const ref = parseAccountRoute(key.slice('profile:'.length).split(' '));
    const handle = ref?.handle;
    return ref?.id
      ? this.api.getAccount(ref.id).pipe(
          // Another server's id can be a different person here: the handle decides.
          switchMap((account) =>
            handle && qualifiedHandle(account)?.toLowerCase() !== handle.toLowerCase()
              ? this.byHandle(handle)
              : of(account),
          ),
          catchError((error: { status?: number }) =>
            handle && error.status === 404 ? this.byHandle(handle) : throwError(() => error),
          ),
        )
      : handle
        ? this.byHandle(handle)
        : new Observable<Account>((sub) => sub.error(new Error('not a profile address')));
  };
  /** This server's copy of the account, fetched from its own server if it has none. */
  private byHandle(handle: string): Observable<Account> {
    return this.api.lookupAccount(handle).pipe(
      catchError((error: { status?: number }) =>
        error.status !== 404
          ? throwError(() => error)
          : this.api.resolveReplyMention(handle).pipe(
              map((result) => {
                const found = result.accounts.find(
                  (a) => qualifiedHandle(a)?.toLowerCase() === handle.toLowerCase(),
                );
                if (!found) throw error;
                return found;
              }),
            ),
      ),
    );
  }
  private readonly key = computed(() => `profile:${this.id()} ${this.handle()}`.trim());
  /** The author shows at once from the post that was tapped, or from disk; details refresh when stale. */
  protected readonly profile = heldValue<Account>(this.key, this.fetch, (key) => {
    const id = key.slice('profile:'.length).split(' ')[0];
    const numeric = /^\d+$/.test(id);
    return {
      seed: numeric ? this.store.knownAccount(id) : null,
      savedPath: numeric ? `/api/v1/accounts/${id}` : undefined,
      staleMs: STALE_MS.profile,
    };
  });
  private readonly loaders = new Map<string, LitePageLoader>();

  /** One stable loader per account, so the held list is reused. */
  protected postsOf(accountId: string): LitePageLoader {
    let loader = this.loaders.get(accountId);
    if (!loader) {
      loader = (maxId) =>
        this.auth.isBlueskyPrimary
          ? this.bluesky.author(accountId, maxId)
          : this.api.getAccountStatuses(accountId, { maxId, limit: PAGE });
      this.loaders.set(accountId, loader);
    }
    return loader;
  }

  protected retry(): void {
    const key = this.key();
    this.store.fetchValue(this.profile(), () => this.fetch(key));
  }
}

// i18n pages.search.writtenIn: Written in
@Component({
  selector: 'app-lite-search',
  imports: [FormsModule, LiteStatus, MbButton, RouterLink, StatusCard, TranslocoPipe],
  template: `<h1 class="lite-title">{{ 'shell.nav.search' | transloco }}</h1>
    <form class="lite-search" (submit)="submit($event)">
      <input
        type="search"
        name="q"
        [attr.aria-label]="'lite.searchLabel' | transloco"
        [placeholder]="'lite.searchLabel' | transloco"
        [(ngModel)]="query"
      />
      <button mbButton type="submit">{{ 'lite.searchButton' | transloco }}</button>
      <label>
        {{ 'pages.search.writtenIn' | transloco }}
        <select name="written" [(ngModel)]="written">
          <option value="">{{ 'feedLanguagePicker.allLanguages' | transloco }}</option>
          @for (code of choices(); track code) {
            <option [value]="code">{{ name(code) }}</option>
          }
        </select>
      </label>
    </form>
    @if (q()) {
      @let s = results()();
      <app-lite-status
        [loading]="s.loading"
        [refreshing]="s.loading && !!s.value"
        [failed]="s.failed"
        [hasContent]="!!s.value"
        [loadedAt]="s.loadedAt"
        (retry)="retry()"
      />
      @if (s.value; as r) {
        @if (!r.accounts.length && !r.hashtags.length && !r.statuses.length) {
          <p class="lite-intro muted">{{ 'lite.noResults' | transloco }}</p>
        }
        @if (r.accounts.length) {
          <h2 class="lite-subtitle">{{ 'lite.people' | transloco }}</h2>
          <ul class="lite-rows">
            @for (a of r.accounts; track a.id) {
              <li>
                <a [routerLink]="profileLink(a)">{{ a.display_name || a.username }}</a>
                <span class="muted"> &#64;{{ a.acct }}</span>
              </li>
            }
          </ul>
        }
        @if (r.hashtags.length) {
          <h2 class="lite-subtitle">{{ 'lite.hashtags' | transloco }}</h2>
          <ul class="lite-rows">
            @for (t of r.hashtags; track t.name) {
              <li>
                <a [routerLink]="['/m/tags', t.name]">#{{ t.name }}</a>
              </li>
            }
          </ul>
        }
        @if (r.statuses.length || facet() || language()) {
          <h2 class="lite-subtitle">{{ 'lite.posts' | transloco }}</h2>
          @if (r.statuses.length || facet()) {
            <label class="lite-facet">
              {{ 'pages.search.refine.filterLoadedResults' | transloco }}
              <select [ngModel]="facet()" (ngModelChange)="setFacet($event)">
                <option value="">{{ 'feedLanguagePicker.allLanguages' | transloco }}</option>
                @for (entry of facets(); track entry.code) {
                  <option [value]="entry.code">
                    {{ facetName(entry.code) }} ({{ entry.count }})
                  </option>
                }
              </select>
            </label>
          }
          @for (p of visiblePosts(); track p.id) {
            <app-status-card [status]="p" filterContext="public" />
          } @empty {
            <p class="lite-intro muted">{{ 'pages.profile.posts.noMatchesFilters' | transloco }}</p>
          }
        }
      }
    }`,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    .lite-search {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      padding: 0 16px 12px;
    }
    .lite-search label {
      flex-basis: 100%;
    }
    .lite-facet {
      display: block;
      margin: 0 16px 8px;
    }
    .lite-search input {
      flex: 1;
      min-width: 0;
      padding: 8px 10px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--col-bg);
      color: var(--text);
      font: inherit;
    }
  `,
})
export class LiteSearch {
  protected readonly auth = inject(Auth);
  private readonly bluesky = inject(LiteBlueskyReader);
  protected readonly q = queryParam('q');
  private readonly langParam = queryParam('lang');
  protected readonly language = computed(() =>
    /^[a-z]{2,3}$/i.test(this.langParam()) ? this.langParam().toLowerCase() : '',
  );
  protected readonly facet = queryParam('facet');
  protected readonly query = linkedSignal(this.q);
  protected readonly written = linkedSignal(this.language);
  private readonly known = inject(KnownLanguages);
  private readonly locale = inject(UiLocale);
  private readonly i18n = inject(TranslocoService);
  protected readonly choices = computed(() =>
    [...new Set([...this.known.codes(), this.language()])].filter(Boolean),
  );
  protected name(code: string): string {
    return languageName(code, this.locale.active());
  }
  protected facetName(code: string): string {
    if (code === 'und') return this.i18n.translate('pages.search.facet.languageUnknown');
    if (code === MS_ID) return this.i18n.translate('pages.search.facet.malayOrIndonesian');
    return this.name(code);
  }
  protected profileLink(account: Account): (string | number)[] {
    return ['/m/accounts', ...accountProfilePath(account).slice(1)];
  }
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly store = inject(LiteStore);
  private readonly key = computed(
    () => 'search:' + new URLSearchParams({ q: this.q().trim(), lang: this.language() }).toString(),
  );
  private readonly fetch = (key: string): Observable<SearchResults> => {
    const params = new URLSearchParams(key.slice('search:'.length));
    const q = params.get('q');
    if (!q) return of({ accounts: [], hashtags: [], statuses: [] });
    if (this.auth.isBlueskyPrimary) return this.bluesky.search(q, params.get('lang'));
    const mixed = this.api.search(q, undefined, { resolve: true, limit: 10 });
    const language = params.get('lang');
    if (!language) return mixed;
    const postQuery = q + ' ' + serializeMastodonQuery({ language });
    return forkJoin([mixed, this.api.search(postQuery, 'statuses', { limit: 10 })]).pipe(
      map(([all, posts]) => ({ ...all, statuses: posts.statuses })),
    );
  };
  protected readonly results = heldValue(this.key, this.fetch);
  private readonly rows = computed(() =>
    (this.results()().value?.statuses ?? []).map((post) => ({
      post,
      code: postLanguage(post.reblog ?? post) ?? 'und',
    })),
  );
  protected readonly facets = computed(() => {
    const counts = new Map<string, number>();
    for (const { code } of this.rows()) counts.set(code, (counts.get(code) ?? 0) + 1);
    if (this.facet() && !counts.has(this.facet())) counts.set(this.facet(), 0);
    return [...counts].map(([code, count]) => ({ code, count }));
  });
  protected readonly visiblePosts = computed(() =>
    this.rows()
      .filter((row) => !this.facet() || row.code === this.facet())
      .map((row) => row.post),
  );

  protected setFacet(facet: string): void {
    void this.router.navigate(['/m/search'], {
      queryParamsHandling: 'merge',
      queryParams: { facet: facet || null },
    });
  }

  /** The query lives in the address, so a search can be shared, reloaded and held. */
  protected submit(event: Event): void {
    event.preventDefault();
    const q = this.query().trim();
    if (q)
      void this.router.navigate(['/m/search'], {
        queryParams: { q, lang: this.written() || null },
      });
  }

  protected retry(): void {
    const key = this.key();
    this.store.fetchValue(this.results(), () => this.fetch(key));
  }
}

@Component({
  selector: 'app-lite-private-thread',
  imports: [LiteStatus, LiteChatEditor, StatusCard, TranslocoPipe],
  template: `@let focus = anchor()();
    @let ctx = context()();
    <app-lite-status
      [loading]="focus.loading || ctx.loading"
      [failed]="focus.failed || ctx.failed"
      [hasContent]="!!focus.value"
      (retry)="retry()"
    />
    @if (anchorPost(); as p) {
      @for (post of messages(); track post.id) {
        <app-status-card [status]="post" filterContext="thread" />
      }
      <app-lite-chat-editor [replyId]="p.id" [recipients]="handles()" (sent)="sent.emit($event)" />
    } @else if (!focus.loading) {
      <p>{{ 'lite.notFound' | transloco }}</p>
    }`,
})
export class LitePrivateThread {
  readonly id = input.required<string>();
  readonly seed = input<Status | null>(null);
  readonly sent = output<Status>();
  private readonly api = inject(Api);
  private readonly identity = inject(LiteIdentity);
  private readonly store = inject(LiteStore);
  private readonly fetchPost = (key: string) =>
    this.api.getStatus(key.slice('chat-status:'.length));
  private readonly fetchContext = (key: string) =>
    this.api.getContext(key.slice('chat-context:'.length));
  protected readonly anchor = heldValue(
    computed(() => 'chat-status:' + this.id()),
    this.fetchPost,
    () => ({ seed: this.seed() }),
  );
  protected readonly context = heldValue(
    computed(() => 'chat-context:' + this.id()),
    this.fetchContext,
  );
  protected readonly anchorPost = computed(() => {
    const p = this.anchor()().value;
    return this.identity.account() && p?.visibility === 'direct' ? p : null;
  });
  private readonly participants = computed(() => {
    const p = this.anchorPost();
    return p ? directParticipants(p, this.identity.account()?.id) : new Map<string, string>();
  });
  protected readonly handles = computed(() => [...this.participants().values()]);
  protected readonly messages = computed(() => {
    const focus = this.anchorPost();
    if (!focus) return [];
    const c = this.context()().value;
    const audience = new Set(this.participants().keys());
    return [...(c?.ancestors ?? []), focus, ...(c?.descendants ?? [])].filter((p) =>
      sameDirectAudience(p, this.identity.account()?.id, audience),
    );
  });
  protected retry(): void {
    this.store.fetchValue(this.anchor(), () => this.api.getStatus(this.id()));
    this.store.fetchValue(this.context(), () => this.api.getContext(this.id()));
  }
}

/** Chat opens on the latest direct message and keeps its audience throughout the thread. */
@Component({
  selector: 'app-lite-conversations',
  imports: [
    LiteNewPill,
    LiteStatus,
    LitePrivateThread,
    LiteChatEditor,
    RouterLink,
    MbButton,
    StatusCard,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<h1 class="lite-title">{{ 'shell.nav.chat' | transloco }}</h1>
    @if (message()) {
      @for (id of [message()]; track id) {
        <app-lite-private-thread [id]="id" [seed]="seed()" (sent)="sent($event)" />
      }
    } @else if (creating()) {
      <app-lite-chat-editor (sent)="sent($event)" />
    } @else {
      <a mbButton routerLink="/m/conversations" [queryParams]="{ new: 1 }">{{
        'lite.chat.new' | transloco
      }}</a>
      @let s = held();
      <app-lite-status
        [loading]="s.loading"
        [refreshing]="s.refreshing"
        [failed]="s.failed"
        [hasContent]="s.items.length > 0"
        [loadedAt]="s.loadedAt"
        (retry)="retry()"
      />
      <app-lite-new-pill [count]="s.incoming.length" (show)="place.showIncoming()" />
      @for (c of s.items; track c.id) {
        @if (c.last_status) {
          <a routerLink="/m/conversations" [queryParams]="{ message: c.last_status.id }"
            >{{ 'lite.chat.open' | transloco }}
            @for (a of c.accounts; track a.id) {
              <bdi> · &#64;{{ a.acct }}</bdi>
            }
          </a>
          <app-status-card
            [attr.data-lite-item]="c.id"
            [status]="c.last_status"
            filterContext="thread"
          />
        }
      }
      @if (!s.items.length && s.loadedAt !== null && !s.loading && !s.failed) {
        <p class="lite-intro">{{ 'lite.chat.empty' | transloco }}</p>
      }
      @if (s.items.length && !s.failed && !s.refreshing) {
        @if (s.loading) {
          <app-lite-status [loading]="true" />
        } @else if (!s.done) {
          <button mbButton variant="outline" type="button" class="lite-more" (click)="more()">
            {{ 'lite.feed.more' | transloco }}
          </button>
        }
      }
    }`,
})
export class LiteConversations {
  protected readonly message = queryParam('message');
  protected readonly creating = queryParam('new');
  private readonly router = inject(Router);
  private readonly justSent = signal<Status | null>(null);
  protected readonly seed = computed(() => {
    const id = this.message();
    const sent = this.justSent();
    return sent?.id === id
      ? sent
      : (this.held().items.find((c) => c.last_status?.id === id)?.last_status ?? null);
  });
  protected sent(post: Status): void {
    this.justSent.set(post);
    this.store.reload(this.state, this.loader);
    void this.router.navigate(['/m/conversations'], {
      queryParams: { message: post.id },
      replaceUrl: true,
    });
  }
  private readonly api = inject(Api);
  private readonly store = inject(LiteStore);
  private readonly loader: PageLoader<Conversation> = (cursor) =>
    this.api.conversations(cursor, PAGE).pipe(map(byLastId));
  private readonly state = this.store.pagedState('conversations', this.loader);
  protected readonly held = computed(() => this.state());
  protected readonly place = keepPlace(computed(() => this.state));

  constructor() {
    onRefresh(() => this.store.reload(this.state, this.loader));
    // Coming back: check once if it is out of date.
    queueMicrotask(() => this.store.checkIfStale(this.state, this.loader, STALE_MS.feed));
  }

  protected more(): void {
    this.store.more(this.state, this.loader);
  }

  protected retry(): void {
    if (this.state().items.length) this.store.reload(this.state, this.loader);
    else this.store.more(this.state, this.loader);
  }
}
