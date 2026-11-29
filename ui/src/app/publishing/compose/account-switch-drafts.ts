import { DestroyRef, Injectable, signal } from '@angular/core';

// i18n accountSwitch.finish: Finish sending your post or uploading its attachments before switching accounts.
// i18n accountSwitch.attachments: Send or remove your draft’s attachments before switching accounts.
type Blocker = 'accountSwitch.finish' | 'accountSwitch.attachments' | 'drafts.saveFailed';

/** A quick composer can be on Home, in a thread, or inside a reply card. */
@Injectable({ providedIn: 'root' })
export class AccountSwitchDrafts {
  private readonly editors = new Set<() => Blocker | null>();
  readonly blocked = signal<Blocker | null>(null);

  register(destroy: DestroyRef, checkpoint: () => Blocker | null): void {
    this.editors.add(checkpoint);
    destroy.onDestroy(() => this.editors.delete(checkpoint));
  }

  prepare(): boolean {
    for (const checkpoint of this.editors) {
      const reason = checkpoint();
      if (reason) {
        this.blocked.set(reason);
        return false;
      }
    }
    this.blocked.set(null);
    return true;
  }
}
