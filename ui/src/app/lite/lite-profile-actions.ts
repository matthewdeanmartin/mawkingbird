import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { BlueskyGraph } from '../connections/bluesky/bluesky-graph';
import { map } from 'rxjs';
import { FollowState } from '../accounts/follow-state';
import { PrivateFollows } from '../accounts/private-follows';
import { Pseudonymity } from '../accounts/pseudonymity';
import { MbButton } from '../design-system/button/button';
import { AuthorModeration } from '../moderation/author-moderation';
import { LocalModeration } from '../moderation/local-moderation';
import { Api } from '../platform/api/api';
import type { Account } from '../platform/api/models';
import { Server } from '../platform/http/server';
import { Auth } from '../platform/session/auth';
import { LiteIdentity } from './lite-identity';

// i18n lite.profile.failed: Couldn't update this account. Try again.
// i18n lite.profile.relationshipFailed: Couldn't load the relationship.
// i18n lite.profile.confirmMute: Mute @{{acct}}?
type Action = 'follow' | 'mute' | 'block';

@Component({
  selector: 'app-lite-profile-actions',
  imports: [MbButton, TranslocoPipe],
  template: `
    @if (other()) {
      @if (!auth.isBlueskyPrimary && privateFollows.current()) {
        <button
          mbButton
          variant="link"
          type="button"
          [attr.aria-pressed]="privateFollowing()"
          (click)="togglePrivate()"
        >
          {{
            (privateFollowing()
              ? 'pages.profile.privateFollow.remove'
              : 'pages.profile.privateFollow.add'
            ) | transloco
          }}
        </button>
        @if (privacy.enabled()) {
          <p>{{ 'pages.profile.privateFollow.hint' | transloco }}</p>
        }
      }
      @if (loadFailed()) {
        <p role="alert">
          {{ 'lite.profile.relationshipFailed' | transloco }}
          <button mbButton variant="link" (click)="reload()">
            {{ 'lite.status.retry' | transloco }}
          </button>
        </p>
      } @else if (rel(); as r) {
        @if (r.followed_by) {
          <p>{{ 'pages.profile.relationship.followsYou' | transloco }}</p>
        }
        @if (!r.blocking) {
          <button mbButton [disabled]="busy()" (click)="request('follow')">
            {{
              (r.requested
                ? 'pages.profile.relationship.requested'
                : r.following
                  ? 'settings.follows.unfollow'
                  : 'pages.profile.relationship.follow'
              ) | transloco
            }}
          </button>
        }
        @if (moderation.route(target())) {
          <button mbButton variant="link" [disabled]="busy()" (click)="request('mute')">
            {{
              (r.muting ? 'pages.profile.moderation.unmute' : 'pages.profile.misskey.mute')
                | transloco
            }}
          </button>
          <button mbButton variant="link" [disabled]="busy()" (click)="request('block')">
            {{
              (r.blocking ? 'pages.profile.moderation.unblock' : 'pages.profile.moderation.block')
                | transloco
            }}
          </button>
        }
        @if (confirmation(); as action) {
          <p>
            {{
              (action === 'block'
                ? 'pages.profile.confirm.blockTitle'
                : action === 'mute'
                  ? 'lite.profile.confirmMute'
                  : 'pages.profile.confirm.unfollowTitle'
              ) | transloco: { acct: account().acct }
            }}
          </p>
          <button mbButton [disabled]="busy()" (click)="run(action)">
            {{
              (action === 'block'
                ? 'pages.profile.confirm.block'
                : action === 'follow'
                  ? 'pages.profile.confirm.unfollow'
                  : 'pages.profile.misskey.mute'
              ) | transloco
            }}
          </button>
          <button mbButton variant="link" (click)="confirmation.set(null)">
            {{ 'common.cancel' | transloco }}
          </button>
        }
      }
      @if (error(); as key) {
        <p role="alert">{{ key | transloco }}</p>
      }
    }
  `,
})
export class LiteProfileActions {
  readonly account = input.required<Account>();
  private readonly identity = inject(LiteIdentity);
  protected readonly auth = inject(Auth);
  private readonly graph = inject(BlueskyGraph);
  private readonly api = inject(Api);
  private readonly follows = inject(FollowState);
  protected readonly moderation = inject(AuthorModeration);
  private readonly local = inject(LocalModeration);
  protected readonly privateFollows = inject(PrivateFollows);
  protected readonly privacy = inject(Pseudonymity);
  private readonly server = inject(Server);
  private readonly attempt = signal(0);
  protected readonly busy = signal(false);
  protected readonly confirmation = signal<Action | null>(null);
  protected readonly loadFailed = signal(false);
  private readonly readyId = signal('');
  protected readonly error = signal('');
  protected readonly other = computed(
    () => !!this.identity.account() && this.identity.account()?.id !== this.account().id,
  );
  protected readonly target = computed(() => ({ account: this.account(), native: true }));
  protected readonly rel = computed(() =>
    this.readyId() === this.account().id ? this.follows.relationship(this.account().id) : undefined,
  );
  protected readonly privateFollowing = computed(
    () => this.privateFollows.current()?.isFollowing(this.account(), this.origin()) ?? false,
  );

  constructor() {
    effect((cleanup) => {
      this.attempt();
      if (!this.other()) return;
      const id = this.account().id;
      this.readyId.set('');
      this.loadFailed.set(false);
      const relationships = this.auth.isBlueskyPrimary
        ? this.graph.relationship(id.replace(/^bsky:/, '')).pipe(map((r) => [r]))
        : this.api.relationships([id]);
      const sub = relationships.subscribe({
        next: (rows) => {
          const row = rows.find((r) => r.id === id);
          if (row) {
            this.follows.write([row]);
            this.readyId.set(id);
          } else this.loadFailed.set(true);
        },
        error: () => this.loadFailed.set(true),
      });
      cleanup(() => sub.unsubscribe());
    });
  }
  protected reload(): void {
    this.attempt.update((n) => n + 1);
  }
  private origin(): string {
    return this.server.baseUrl() || location.origin;
  }
  protected togglePrivate(): void {
    const store = this.privateFollows.current();
    if (!this.auth.matchesStoredAccount() || !this.other() || !store) return;
    try {
      if (this.privateFollowing()) store.unfollow(this.account(), this.origin());
      else if (!store.follow(this.account(), this.origin()).ok) {
        this.error.set('pages.profile.privateFollow.failed');
        return;
      }
      this.error.set('');
    } catch {
      this.error.set('pages.profile.privateFollow.failed');
    }
  }
  protected request(action: Action): void {
    const r = this.rel();
    if (!r || this.busy()) return;
    if (
      (action === 'follow' && (r.following || r.requested)) ||
      (action === 'block' && !r.blocking) ||
      (action === 'mute' && !r.muting)
    ) {
      this.confirmation.set(action);
    } else void this.run(action);
  }
  protected async run(action: Action): Promise<void> {
    const r = this.rel();
    if (!r || !this.other() || this.busy() || !this.auth.matchesStoredAccount()) return;
    const target = this.target();
    this.busy.set(true);
    this.confirmation.set(null);
    this.error.set('');
    try {
      if (action === 'follow') {
        if (!(await this.follows.toggle(r.id))) this.error.set('lite.profile.failed');
      } else if (action === 'mute') {
        await firstValueFrom(
          r.muting ? this.moderation.unmute(target) : this.moderation.mute(target, null),
        );
        this.follows.write([{ ...r, muting: !r.muting }]);
      } else if (r.blocking) {
        const updated = await firstValueFrom(
          this.auth.isBlueskyPrimary
            ? this.graph.unblock(r.id.replace(/^bsky:/, ''))
            : this.api.unblockAccount(r.id),
        );
        this.local.clear(target.account);
        this.follows.write([updated]);
      } else {
        await firstValueFrom(this.moderation.block(target));
        this.follows.write([
          { ...r, blocking: true, following: false, followed_by: false, requested: false },
        ]);
      }
    } catch {
      this.error.set('lite.profile.failed');
    } finally {
      this.busy.set(false);
    }
  }
}
