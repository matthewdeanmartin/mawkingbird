import {
  Component,
  ChangeDetectionStrategy,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { Location } from '@angular/common';
import { TranslocoPipe } from '@jsverse/transloco';
import { AccountReplyCounts } from '../accounts/account-reply-counts';
import { qualifiedHandle } from '../accounts/account-handle';
import { accountChoiceHost } from '../accounts/account-switcher';
import { MbButton } from '../design-system/button/button';
import { AccountChoice, Auth } from '../platform/session/auth';
import { ScreenShare } from '../shell/screen-share/screen-share';
import { LiteMode } from './lite-mode';

// i18n accountSwitch.empty: No other signed-in accounts.
// i18n accountSwitch.failed: Couldn’t switch accounts. Try again.
@Component({
  selector: 'app-lite-accounts',
  imports: [MbButton, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <h1 class="lite-title">{{ 'accountPicker.title' | transloco }}</h1>
    <ul class="lite-rows">
      @for (choice of choices(); track choice.key) {
        <li>
          <button
            mbButton
            variant="outline"
            type="button"
            [disabled]="switching()"
            (click)="choose(choice)"
          >
            <bdi>{{ handle(choice) || ('accountPicker.unavailable' | transloco) }}</bdi>
            · {{ 'accountPicker.kind.' + choice.kind | transloco }}
          </button>
        </li>
      } @empty {
        <li>{{ 'accountSwitch.empty' | transloco }}</li>
      }
    </ul>
    @if (failed()) {
      <p class="lite-intro" role="alert">{{ 'accountSwitch.failed' | transloco }}</p>
    }
  `,
})
export class LiteAccounts {
  private readonly auth = inject(Auth);
  private readonly share = inject(ScreenShare);
  private readonly lite = inject(LiteMode);
  private readonly counts = inject(AccountReplyCounts);
  private readonly destroy = inject(DestroyRef);
  private readonly location = inject(Location);
  protected readonly switching = signal(false);
  protected readonly failed = signal(false);
  protected readonly choices = computed(() =>
    this.share.shown(this.auth.otherSessions()).filter((c) => c.kind !== 'anonymous'),
  );
  protected handle(choice: AccountChoice): string {
    const a = choice.account;
    if (choice.kind === 'bluesky' && a) return a.acct;
    return a
      ? qualifiedHandle(a) || [a.acct, accountChoiceHost(choice)].filter(Boolean).join('@')
      : accountChoiceHost(choice);
  }
  protected choose(choice: AccountChoice): void {
    if (this.switching()) return;
    this.switching.set(true);
    this.failed.set(false);
    // The standalone account picker uses the same hard handoff. Let any in-flight
    // OAuth refresh finish before committing the identity and rebuilding the app.
    this.counts.afterSettled(() => {
      if (this.destroy.destroyed) return;
      try {
        if (
          this.auth.matchesStoredAccount() &&
          this.choices().some((c) => c.key === choice.key) &&
          this.auth.switchAccount(choice)
        ) {
          const supported = choice.kind === 'mastodon' || choice.kind === 'bluesky';
          if (!supported) this.lite.standDown();
          this.openHome(supported ? '/m/home' : '/home');
          return;
        }
      } catch {
        // A storage failure leaves the previous session active.
      }
      this.switching.set(false);
      this.failed.set(true);
    });
  }
  protected openHome(path: string): void {
    window.location.replace(this.location.prepareExternalUrl(path));
  }
}
