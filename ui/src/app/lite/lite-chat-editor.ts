import { Component, computed, inject, input, output, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { Api } from '../platform/api/api';
import { Auth } from '../platform/session/auth';
import { ScreenShare } from '../shell/screen-share/screen-share';
import { qualifiedHandle } from '../accounts/account-handle';
import { MbButton } from '../design-system/button/button';
import type { Status } from '../platform/api/models';
import { Compose } from '../publishing/compose/compose';
import { LiteIdentity } from './lite-identity';

// i18n lite.chat.sender: Sending as {{account}}
// i18n lite.chat.recipients: To {{accounts}}
// i18n lite.chat.invalid: Enter a Mastodon handle, such as @name@server.social.
// i18n lite.chat.lookupFailed: Couldn't find that account. Check the handle and try again.
// i18n lite.chat.empty: No conversations yet.
// i18n lite.chat.open: Open conversation
// i18n lite.chat.new: New message
@Component({
  selector: 'app-lite-chat-editor',
  imports: [MbButton, Compose, TranslocoPipe],
  template: `
    @if (identity.account(); as actor) {
      @if (!replyId() && !recipient()) {
        <form (submit)="$event.preventDefault(); start(to.value)">
          <label
            >{{ 'pages.conversations.chatWith' | transloco }}
            <input #to required dir="auto" autocapitalize="none" autocomplete="off"
          /></label>
          <button mbButton type="submit" [disabled]="looking()">
            {{ 'pages.conversations.startPrivate' | transloco }}
          </button>
          @if (invalid()) {
            <p role="alert">{{ invalid() | transloco }}</p>
          }
        </form>
      } @else if (handles().length) {
        @if (!share.enabled()) {
          <p>
            {{ 'lite.chat.sender' | transloco: { account: '@' + (qualify(actor) || actor.acct) } }}
          </p>
        }
        <p>{{ 'lite.chat.recipients' | transloco: { accounts: mentions() } }}</p>
        <p>{{ 'pages.conversations.composeKind.private' | transloco }}</p>
        <app-compose
          [chatMode]="true"
          [compact]="true"
          initialVisibility="direct"
          [lockVisibility]="true"
          initialTarget="fedi"
          [inReplyToId]="replyId()"
          [initialText]="mentions() + ' '"
          [draftContext]="draftKey()"
          [expectedMentions]="handles()"
          [chatPartner]="partner()"
          (posted)="sent.emit($event)"
        />
      }
    }
  `,
})
export class LiteChatEditor {
  protected readonly identity = inject(LiteIdentity);
  protected readonly qualify = qualifiedHandle;
  readonly recipients = input<readonly string[]>([]);
  readonly replyId = input<string>();
  readonly sent = output<Status>();
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);
  protected readonly share = inject(ScreenShare);
  protected readonly looking = signal(false);
  protected readonly invalid = signal('');
  protected readonly recipient = signal('');
  protected readonly handles = computed(() =>
    this.replyId() ? this.recipients() : [this.recipient()].filter(Boolean),
  );
  protected readonly mentions = computed(() =>
    this.handles()
      .map((h) => '@' + h)
      .join(' '),
  );
  protected readonly draftKey = computed(
    () =>
      'lite-chat:' +
      [...this.handles()]
        .map((h) => h.toLowerCase())
        .sort()
        .join(','),
  );
  protected readonly partner = computed(() =>
    this.handles().length === 1 ? { handle: this.handles()[0], kind: 'private' as const } : null,
  );
  protected async start(value: string): Promise<void> {
    if (this.looking() || !this.auth.matchesStoredAccount()) return;
    const handle = value.trim().replace(/^@/, '');
    if (!/^[a-z\d_]+(?:@[a-z\d-]+(?:\.[a-z\d-]+)*(?::\d+)?)?$/i.test(handle)) {
      this.invalid.set('lite.chat.invalid');
      return;
    }
    this.looking.set(true);
    this.invalid.set('');
    try {
      const results = await firstValueFrom(this.api.resolveReplyMention(handle));
      const wanted = handle.toLowerCase();
      const match = results.accounts.find((a) =>
        [a.acct, qualifiedHandle(a)].some((h) => h?.toLowerCase() === wanted),
      );
      if (match && this.auth.matchesStoredAccount()) this.recipient.set(match.acct);
      else this.invalid.set('lite.chat.lookupFailed');
    } catch {
      this.invalid.set('lite.chat.lookupFailed');
    } finally {
      this.looking.set(false);
    }
  }
}
