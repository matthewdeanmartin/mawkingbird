import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { qualifiedHandle } from '../../accounts/account-handle';
import { Pseudonymity } from '../../accounts/pseudonymity';
import { Auth } from '../../platform/session/auth';

@Component({
  selector: 'app-pseudonymity-controls',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './pseudonymity-controls.html',
})
export class PseudonymityControls {
  private readonly auth = inject(Auth);
  protected readonly pseudonymity = inject(Pseudonymity);
  protected readonly saveFailed = signal(false);
  protected readonly handle = computed(() => {
    const account =
      this.auth.account() ??
      this.auth.sessions().find((session) => session.token === this.auth.token())?.account;
    return account && (qualifiedHandle(account) ?? account.acct);
  });

  protected save(
    setting: 'setEnabled' | 'setReminder' | 'setCleanLinks' | 'setCleanMedia',
    event: Event,
  ): void {
    const checkbox = event.target as HTMLInputElement;
    try {
      this.pseudonymity[setting](checkbox.checked);
      this.saveFailed.set(false);
    } catch {
      checkbox.checked = !checkbox.checked;
      this.saveFailed.set(true);
    }
  }
}
