import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MbButton } from '../../../design-system/button/button';
import { MbControl, MbField } from '../../../design-system/field/field';
import { MbNotice } from '../../../design-system/notice/notice';
import { BlueskyApi } from '../../../connections/bluesky/bluesky-api';
import { detectFacets, graphemeLength } from '../../../connections/bluesky/bluesky-facets';
import { onSetupNext } from '../setup-state';

/** Bluesky's post limit, in graphemes. */
const MAX = 300;

/**
 * A new Bluesky account's first post, in the person's own words: the same
 * rules as the Mastodon intro (no template, prompts above the box, Post and Next publish; Skip does not), then one offer to pin it. Mentions,
 * links and hashtags become facets, as the composer makes them.
 */
@Component({
  selector: 'app-setup-bluesky-intro',
  imports: [MbButton, MbField, MbControl, MbNotice, RouterLink],
  templateUrl: './setup-bluesky-intro.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './setup-steps.css',
})
export class SetupBlueskyIntro {
  private readonly api = inject(BlueskyApi);
  protected readonly state = onSetupNext(async () => {
    if (this.phase() === 'posting') throw new Error('Posting is still in progress.');
    if (this.phase() !== 'write' || !this.text().trim()) return;
    if (!this.canPost()) throw new Error('The introduction is too long.');
    await this.post();
    if (this.phase() === 'write') throw new Error('The introduction was not saved or posted.');
  });

  protected readonly text = signal(this.state.record().intro?.text ?? '');
  protected readonly max = MAX;
  protected readonly length = computed(() => graphemeLength(this.text()));
  protected readonly phase = signal<'write' | 'posting' | 'posted' | 'pinned'>(
    this.state.record().intro?.pinned
      ? 'pinned'
      : this.state.record().intro?.uri
        ? 'posted'
        : 'write',
  );
  protected readonly error = signal('');
  protected readonly canPost = computed(
    () => this.text().trim().length > 0 && this.length() <= MAX,
  );
  private posted =
    this.state.record().intro?.uri && this.state.record().intro?.cid
      ? { uri: this.state.record().intro!.uri!, cid: this.state.record().intro!.cid! }
      : null;
  protected readonly postLink = computed(() => {
    const uri = this.state.record().intro?.uri;
    const parts = uri?.split('/');
    return parts ? ['/bsky/profile', parts[2], 'post', parts[4]] : null;
  });

  protected setText(text: string): void {
    this.text.set(text);
    this.state.save({ intro: { text } });
  }

  protected async post(): Promise<void> {
    if (!this.canPost() || this.phase() !== 'write') return;
    this.phase.set('posting');
    this.state.posting.set(true);
    this.error.set('');
    try {
      const text = this.text().trim();
      const facets = await firstValueFrom(
        detectFacets(text, (handle) => this.api.resolveHandle(handle)),
      );
      const lang = navigator.language?.split(/[-_]/)[0];
      this.posted = await firstValueFrom(
        this.api.post({ text, ...(facets.length && { facets }), ...(lang && { langs: [lang] }) }),
      );
      this.state.save({ intro: { text: this.text(), ...this.posted } });
      this.phase.set('posted');
    } catch {
      this.phase.set('write');
      this.error.set('That didn’t post. Your text is still here; try again.');
    } finally {
      this.state.posting.set(false);
    }
  }

  protected async pin(): Promise<void> {
    if (!this.posted) return;
    try {
      await firstValueFrom(this.api.setPinnedPost(this.posted));
      this.state.save({ intro: { ...this.state.record().intro!, pinned: true } });
      this.phase.set('pinned');
    } catch {
      this.error.set('Pinning didn’t work. You can pin it later from the post’s menu.');
    }
  }
}
