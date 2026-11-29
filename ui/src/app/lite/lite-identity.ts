import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { Api } from '../platform/api/api';
import type { Account } from '../platform/api/models';
import { Auth } from '../platform/session/auth';

@Injectable({ providedIn: 'root' })
export class LiteIdentity {
  private readonly auth = inject(Auth);
  private readonly api = inject(Api);
  private readonly verified = signal<{ token: string; account: Account } | null>(null);
  private readonly activeAccount = computed(
    () =>
      this.auth.account() ??
      this.auth.sessions().find((s) => s.token === this.auth.token())?.account,
  );
  readonly account = computed(() => {
    const verified = this.verified();
    return (
      this.activeAccount() ?? (verified?.token === this.auth.token() ? verified?.account : null)
    );
  });
  constructor() {
    // Older saved sessions can have a token without an account snapshot.
    effect((onCleanup) => {
      const token = this.auth.token();
      if (!token || this.auth.kind() !== 'mastodon' || this.activeAccount()) return;
      const sub = this.api.verifyCredentials().subscribe({
        next: (account) => {
          // Identifying an old session for the header must not re-key an in-flight cached feed.
          if (token === this.auth.token() && this.auth.matchesStoredAccount())
            this.verified.set({ token, account });
        },
        error: () => {
          /* The account switcher remains usable offline. */
        },
      });
      onCleanup(() => sub.unsubscribe());
    });
  }
}
