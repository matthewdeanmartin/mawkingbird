import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { firstValueFrom, map, tap } from 'rxjs';
import { BlueskyApi } from '../connections/bluesky/bluesky-api';
import { BlueskyChatApi, isChatScopeError } from '../connections/bluesky/bluesky-chat-api';
import {
  BSKY_DELETED_MESSAGE,
  BskyConvoView,
  BskyChatMember,
  BskyMessageView,
} from '../connections/bluesky/bluesky-types';
import { isSystemMessage, systemLine } from '../connections/bluesky/bluesky-group-chat';
import { MbButton } from '../design-system/button/button';
import { Auth } from '../platform/session/auth';
import { AccountSwitchDrafts } from '../publishing/compose/account-switch-drafts';
import { Drafts } from '../publishing/drafts';
import { LiteStore, PageLoader, STALE_MS } from './lite-store';
import { LiteStatus } from './lite-status';
import { ScreenShare } from '../shell/screen-share/screen-share';

@Component({
  selector: 'app-lite-bluesky-messages',
  imports: [MbButton, LiteStatus, TranslocoPipe, RouterLink],
  template: `
    @if (membersFailed()) {
      <p role="alert">
        {{ 'pages.conversations.threadError.bluesky' | transloco }}
        <button mbButton (click)="retryMembers()">{{ 'lite.status.retry' | transloco }}</button>
      </p>
    }
    @if (recipients().length) {
      @if (!share.enabled()) {
        <p>{{ 'lite.chat.sender' | transloco: { account: '@' + auth.account()?.acct } }}</p>
      }
      <p>{{ 'lite.chat.recipients' | transloco: { accounts: recipients() } }}</p>
      <p>{{ 'pages.conversations.badge.private' | transloco }}</p>
    }
    @let s = messages()();
    <app-lite-status
      [loading]="s.loading"
      [refreshing]="s.refreshing"
      [failed]="s.failed"
      [hasContent]="s.items.length > 0"
      (retry)="refresh()"
    />
    @if (s.cursor && !s.done) {
      <button mbButton [disabled]="s.loading" (click)="older()">
        {{ 'lite.feed.more' | transloco }}
      </button>
    }
    @for (m of ordered(); track m.id) {
      <article>
        @if (system(m); as line) {
          <p>{{ line.key | transloco: line.params }}</p>
        } @else {
          <bdi>{{ memberName(m.sender.did) }}</bdi>
          <p dir="auto">
            {{ m.$type === deleted ? ('pages.conversations.deletedMessage' | transloco) : m.text }}
          </p>
        }
      </article>
    }
    @if (recipients().length) {
      <form (submit)="$event.preventDefault(); send()">
        <label
          >{{ 'pages.conversations.replyPrivately' | transloco
          }}<textarea
            dir="auto"
            #box
            [disabled]="sending()"
            [value]="draft()"
            (input)="edit(box.value)"
          ></textarea>
        </label>
        <button mbButton type="submit" [disabled]="sending() || !draft().trim()">
          {{ 'pages.conversations.send' | transloco }}
        </button>
      </form>
    }
    @if (error()) {
      <p role="alert">{{ error() | transloco }}</p>
    }
    @if (scopeError()) {
      <p>
        {{ 'pages.conversations.bskyScopeHint.relink' | transloco }}
        <a routerLink="/settings/connections/bluesky">{{
          'pages.conversations.bskyScopeHint.link' | transloco
        }}</a>
      </p>
    }
  `,
  styles:
    'textarea { display:block; width:100%; box-sizing:border-box; } article p { white-space:pre-wrap; overflow-wrap:anywhere; }',
})
class LiteBlueskyMessages {
  readonly id = input.required<string>();
  readonly known = input<BskyConvoView>();
  protected readonly auth = inject(Auth);
  protected readonly share = inject(ScreenShare);
  private readonly chat = inject(BlueskyChatApi);
  private readonly store = inject(LiteStore);
  private readonly drafts = inject(Drafts).forCurrentAccount();
  private readonly key = computed(() => 'lite-bsky-dm:' + this.id());
  protected readonly draft = linkedSignal(
    () => this.drafts.loadAutosave(this.key())?.segments[0] ?? '',
  );
  protected readonly sending = signal(false);
  protected readonly error = signal('');
  protected readonly scopeError = signal(false);
  protected readonly membersFailed = signal(false);
  private readonly attempt = signal(0);
  private readonly fetched = signal<BskyChatMember[]>([]);
  private readonly members = computed(() => this.known()?.members ?? this.fetched());
  protected readonly recipients = computed(() =>
    this.members()
      .filter((m) => 'bsky:' + m.did !== this.auth.account()?.id)
      .map((m) => '@' + m.handle)
      .join(', '),
  );
  private readonly loader: PageLoader<BskyMessageView> = (cursor) =>
    this.chat.getMessages(this.id(), cursor).pipe(
      tap({
        next: () => this.scopeError.set(false),
        error: (e) => this.scopeError.set(isChatScopeError(e)),
      }),
      map((p) => ({ items: p.messages, cursor: p.cursor, done: !p.cursor || cursor === p.cursor })),
    );
  protected readonly messages = computed(() =>
    this.store.pagedState('bsky-chat-messages:' + this.id(), this.loader),
  );
  protected readonly ordered = computed(() => {
    const s = this.messages()();
    return [...s.incoming, ...s.items].reverse();
  });
  constructor() {
    inject(AccountSwitchDrafts).register(inject(DestroyRef), () =>
      this.sending() ? 'accountSwitch.finish' : this.save() ? null : 'drafts.saveFailed',
    );
    effect((cleanup) => {
      this.attempt();
      if (this.known()) return;
      this.membersFailed.set(false);
      const sub = this.chat.getMembers(this.id()).subscribe({
        next: (p) => this.fetched.set(p.members),
        error: (e) => {
          this.membersFailed.set(true);
          this.scopeError.set(isChatScopeError(e));
        },
      });
      cleanup(() => sub.unsubscribe());
    });
    let seen = this.store.refreshTick();
    effect(() => {
      const tick = this.store.refreshTick();
      const state = this.messages();
      untracked(() =>
        tick === seen ? this.store.checkIfStale(state, this.loader, STALE_MS.feed) : this.refresh(),
      );
      seen = tick;
    });
  }
  protected readonly deleted = BSKY_DELETED_MESSAGE;
  protected system(message: BskyMessageView) {
    return isSystemMessage(message) ? systemLine(message, this.members()) : null;
  }
  protected memberName(did: string): string {
    const m = this.members().find((a) => a.did === did);
    return m ? '@' + m.handle : did;
  }
  protected retryMembers(): void {
    this.attempt.update((n) => n + 1);
  }
  protected older(): void {
    this.store.more(this.messages(), this.loader);
  }
  protected refresh(): void {
    this.store.reload(this.messages(), this.loader);
  }
  protected edit(value: string): void {
    this.draft.set(value);
    this.error.set(this.save() ? '' : 'drafts.saveFailed');
  }
  private save(): boolean {
    return this.drafts.autosave(this.key(), {
      segments: [this.draft()],
      spoilerText: '',
      sensitive: false,
      visibility: 'direct',
      poll: null,
    }).durable;
  }
  protected async send(): Promise<void> {
    const original = this.draft();
    const text = original.trim();
    if (!text || this.sending() || !this.recipients() || !this.auth.matchesStoredAccount()) return;
    const state = this.messages(),
      key = this.key();
    this.sending.set(true);
    this.error.set('');
    try {
      const message = await firstValueFrom(this.chat.sendMessage(this.id(), text));
      state.update((s) => ({
        ...s,
        items: [message, ...s.items.filter((m) => m.id !== message.id)],
      }));
      this.draft.set('');
      if (
        this.drafts.loadAutosave(key)?.segments[0] === original &&
        !this.drafts.clearAutosave(key).durable
      )
        this.error.set('drafts.removeFailed');
    } catch (e) {
      this.error.set('pages.conversations.sendError.bluesky');
      this.scopeError.set(isChatScopeError(e));
    } finally {
      this.sending.set(false);
    }
  }
}

@Component({
  selector: 'app-lite-bluesky-chat',
  imports: [LiteBlueskyMessages, LiteStatus, TranslocoPipe, MbButton, RouterLink],
  template: `<h1 class="lite-title">{{ 'shell.nav.chat' | transloco }}</h1>
    <section class="lite-intro">
      @if (id(); as id) {
        @for (key of [id]; track key) {
          <app-lite-bluesky-messages [id]="key" [known]="known()" />
        }
      } @else if (creating()) {
        <form (submit)="$event.preventDefault(); start(handle.value)">
          <label
            >{{ 'pages.conversations.chatWith' | transloco
            }}<input #handle required dir="auto" autocapitalize="none"
          /></label>
          <button mbButton type="submit" [disabled]="starting()">
            {{ 'pages.conversations.startPrivate' | transloco }}
          </button>
        </form>
        @if (error()) {
          <p role="alert">{{ 'lite.chat.lookupFailed' | transloco }}</p>
        }
      } @else {
        <a mbButton routerLink="/m/conversations" [queryParams]="{ new: 1 }">{{
          'lite.chat.new' | transloco
        }}</a>
        @let s = rows();
        <app-lite-status
          [loading]="s.loading"
          [refreshing]="s.refreshing"
          [failed]="s.failed"
          [hasContent]="!!s.items.length"
          (retry)="refresh()"
        />
        <ul class="lite-rows">
          @for (c of visibleRows(); track c.id) {
            <li>
              <a routerLink="/m/conversations" [queryParams]="{ convo: c.id }">{{ names(c) }}</a>
            </li>
          }
        </ul>
        @if (!s.items.length && s.loadedAt !== null && !s.failed && !s.loading) {
          <p>{{ 'lite.chat.empty' | transloco }}</p>
        }
        @if (s.cursor && !s.done) {
          <button mbButton [disabled]="s.loading" (click)="older()">
            {{ 'lite.feed.more' | transloco }}
          </button>
        }
      }
      @if (scopeError()) {
        <p>
          {{ 'pages.conversations.bskyScopeHint.relink' | transloco }}
          <a routerLink="/settings/connections/bluesky">{{
            'pages.conversations.bskyScopeHint.link' | transloco
          }}</a>
        </p>
      }
    </section>`,
})
export class LiteBlueskyChat {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly query = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  protected readonly id = computed(() => this.query().get('convo'));
  protected readonly creating = computed(() => this.query().has('new'));
  private readonly api = inject(BlueskyApi);
  private readonly chat = inject(BlueskyChatApi);
  private readonly auth = inject(Auth);
  private readonly store = inject(LiteStore);
  private readonly destroy = inject(DestroyRef);
  protected readonly starting = signal(false);
  protected readonly error = signal(false);
  protected readonly scopeError = signal(false);
  private readonly opened = signal<BskyConvoView | null>(null);
  private readonly loader: PageLoader<BskyConvoView> = (cursor) =>
    this.chat.listConvos(cursor).pipe(
      tap({ error: (e) => this.scopeError.set(isChatScopeError(e)) }),
      map((p) => ({ items: p.convos, cursor: p.cursor, done: !p.cursor || p.cursor === cursor })),
    );
  protected readonly rows = this.store.pagedState('bsky-chat-list', this.loader);
  protected readonly visibleRows = computed(() => [...this.rows().incoming, ...this.rows().items]);
  protected readonly known = computed(() =>
    this.opened()?.id === this.id()
      ? (this.opened() ?? undefined)
      : this.visibleRows().find((c) => c.id === this.id()),
  );
  constructor() {
    let seen = this.store.refreshTick();
    effect(() => {
      const tick = this.store.refreshTick();
      if (!this.id() && !this.creating())
        untracked(() =>
          tick !== seen
            ? this.refresh()
            : this.store.checkIfStale(this.rows, this.loader, STALE_MS.feed),
        );
      seen = tick;
    });
  }
  protected names(c: BskyConvoView): string {
    return (
      c.members
        .filter((m) => 'bsky:' + m.did !== this.auth.account()?.id)
        .map((m) => '@' + m.handle)
        .join(', ') || c.id
    );
  }
  protected older(): void {
    this.store.more(this.rows, this.loader);
  }
  protected refresh(): void {
    this.store.reload(this.rows, this.loader);
  }
  protected async start(value: string): Promise<void> {
    const handle = value.trim().replace(/^@/, '');
    if (!handle || this.starting() || !this.auth.matchesStoredAccount()) return;
    this.starting.set(true);
    this.error.set(false);
    try {
      const { did } = await firstValueFrom(this.api.getProfile(handle));
      const { convo } = await firstValueFrom(this.chat.getConvoForMembers(did));
      if (this.destroy.destroyed || !this.creating() || !this.auth.matchesStoredAccount()) return;
      this.opened.set(convo);
      this.rows.update((s) => ({
        ...s,
        items: [convo, ...s.items.filter((c) => c.id !== convo.id)],
      }));
      await this.router.navigate(['/m/conversations'], {
        queryParams: { convo: convo.id },
        replaceUrl: true,
      });
    } catch (e) {
      this.error.set(true);
      this.scopeError.set(isChatScopeError(e));
    } finally {
      this.starting.set(false);
    }
  }
}
