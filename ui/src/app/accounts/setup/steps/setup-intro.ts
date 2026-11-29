import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MbButton } from '../../../design-system/button/button';
import { MbControl, MbField } from '../../../design-system/field/field';
import { MbNotice } from '../../../design-system/notice/notice';
import { Api } from '../../../platform/api/api';
import { ClientPrefs } from '../../../platform/storage/client-prefs';
import { Drafts } from '../../../publishing/drafts';
import { onSetupNext } from '../setup-state';

const MAX = 500;

/**
 * The first post, in the person's own words. Owner rule: no template and no
 * prefilled text. Questions sit above the box as prompts, never inserted.
 * Post and Next both publish nonempty text. Skip never publishes. Then
 * comes one offer to pin it, so profile visitors see it first.
 *
 * An account still waiting for approval can't post: the text is saved to
 * Write → Drafts instead.
 */
@Component({
  selector: 'app-setup-intro',
  imports: [MbButton, MbField, MbControl, MbNotice, RouterLink],
  templateUrl: './setup-intro.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './setup-steps.css',
})
export class SetupIntro {
  private readonly api = inject(Api);
  private readonly prefs = inject(ClientPrefs);
  private readonly drafts = inject(Drafts);
  protected readonly state = onSetupNext(async () => {
    if (this.phase() === 'posting') throw new Error('Posting is still in progress.');
    if (this.phase() !== 'write' || !this.text().trim()) return;
    if (!this.canPost()) throw new Error('The introduction is too long.');
    if (this.state.pending()) this.saveForLater();
    else await this.post();
    if (this.phase() === 'write') throw new Error('The introduction was not saved or posted.');
  });

  protected readonly text = signal(this.state.record().intro?.text ?? '');
  protected readonly max = MAX;
  protected readonly phase = signal<'write' | 'posting' | 'posted' | 'pinned' | 'saved'>(
    this.state.record().intro?.pinned
      ? 'pinned'
      : this.state.record().intro?.id
        ? 'posted'
        : 'write',
  );
  protected readonly error = signal('');
  private postedId = this.state.record().intro?.id ?? '';
  protected readonly postLink = computed(() => {
    const id = this.state.record().intro?.id;
    return id ? ['/statuses', id] : null;
  });
  /** Followers-only or quieter: an intro nobody sees. Offer a public post instead. */
  protected readonly quiet = computed(() => {
    const visibility = this.prefs.defaultVisibility();
    return visibility === 'private' || visibility === 'direct';
  });
  protected readonly forcePublic = signal(this.state.record().intro?.public ?? false);
  protected readonly canPost = computed(
    () => this.text().trim().length > 0 && this.text().length <= MAX,
  );

  protected setText(text: string): void {
    this.text.set(text);
    this.state.save({ intro: { text, public: this.forcePublic() } });
  }

  protected async post(): Promise<void> {
    if (!this.canPost() || this.phase() !== 'write') return;
    this.phase.set('posting');
    this.state.posting.set(true);
    this.error.set('');
    try {
      const status = await firstValueFrom(
        this.api.postStatus(this.text(), this.forcePublic() ? { visibility: 'public' } : {}),
      );
      this.postedId = status.id;
      this.state.save({ intro: { text: this.text(), id: status.id } });
      this.phase.set('posted');
    } catch {
      this.phase.set('write');
      this.error.set('That didn’t post. Your text is still here; try again.');
    } finally {
      this.state.posting.set(false);
    }
  }

  protected async pin(): Promise<void> {
    try {
      await firstValueFrom(this.api.pin(this.postedId));
      this.state.save({ intro: { ...this.state.record().intro!, pinned: true } });
      this.phase.set('pinned');
    } catch {
      this.error.set('Pinning didn’t work. You can pin it later from the post’s menu.');
    }
  }

  protected saveForLater(): void {
    const result = this.drafts.forCurrentAccount().save({
      segments: [this.text()],
      spoilerText: '',
      sensitive: false,
      visibility: this.forcePublic() ? 'public' : this.prefs.defaultVisibility(),
      poll: null,
    });
    if (!result.durable) {
      this.error.set('Could not save your draft. Your text is still here; try again.');
      return;
    }
    this.phase.set('saved');
  }
}
