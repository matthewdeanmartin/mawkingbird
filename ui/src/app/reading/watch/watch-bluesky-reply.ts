import {
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  linkedSignal,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import { EMPTY, map, switchMap, finalize } from 'rxjs';
import { BlueskyApi, tidFromSeed } from '../../connections/bluesky/bluesky-api';
import { BlueskySession } from '../../connections/bluesky/bluesky-session';
import { detectFacets, graphemeLength } from '../../connections/bluesky/bluesky-facets';
import { buildLocalBskyStatus } from '../../connections/bluesky/bluesky-local-status';
import type { BskyRef } from '../../connections/bluesky/bluesky-types';
import { MbButton } from '../../design-system/button/button';
import { MbControl, MbField } from '../../design-system/field/field';
import type { Status } from '../../platform/api/models';

// i18n watch.party.blueskyReply: Reply publicly on Bluesky
@Component({
  selector: 'app-watch-bluesky-reply',
  imports: [FormsModule, TranslocoPipe, MbButton, MbControl, MbField],
  styleUrl: './watch-chat-box.css',
  template: `
    @if (session.session()?.handle; as handle) {
      <span class="muted">&#64;{{ handle }}</span>
    }
    <form class="chat-box" (ngSubmit)="send()">
      <mb-field
        density="compact"
        [hideLabel]="true"
        [label]="'watch.party.blueskyReply' | transloco"
      >
        <textarea
          mbControl
          rows="2"
          name="chat"
          autocomplete="off"
          [placeholder]="'watch.party.blueskyReply' | transloco"
          [readOnly]="sending()"
          [ngModel]="chat()"
          (ngModelChange)="chat.set($event); failed.set(false)"
          [attr.aria-invalid]="length() > 300"
        ></textarea>
      </mb-field>
      <button
        mbButton
        type="submit"
        size="small"
        [disabled]="!length() || length() > 300 || sending()"
      >
        {{ 'watch.party.send' | transloco }}
      </button>
    </form>
    @if (length() >= 270) {
      <small role="status">{{ length() }} / 300</small>
    }
    @if (failed()) {
      <p role="alert">{{ 'watch.party.sendFailed' | transloco }}</p>
    }
  `,
})
export class WatchBlueskyReply {
  readonly replyTo = input.required<Status>();
  readonly posted = output<Status>();
  private api = inject(BlueskyApi);
  protected session = inject(BlueskySession);
  private destroyRef = inject(DestroyRef);
  private target = computed(() => JSON.stringify([this.session.session()?.did, this.replyTo().id]));
  protected chat = linkedSignal({ source: this.target, computation: () => '' });
  protected length = computed(() => graphemeLength(this.chat().trim()));
  protected sending = signal(false);
  protected failed = signal(false);
  private retry?: { key: string; rkey: string; createdAt: string };

  protected send(): void {
    const parent = this.replyTo().providerRef as BskyRef;
    const viewer = this.session.session();
    const text = this.chat().trim();
    if (!viewer || !text || this.length() > 300 || this.sending() || parent.replyDisabled) return;
    const { uri, cid, replyRoot: root } = parent;
    const target = this.target();
    // Reuse the record key if the server accepted a reply but the response was lost.
    const key = JSON.stringify([viewer.did, uri, cid, text]);
    if (this.retry?.key !== key) {
      this.retry = {
        key,
        rkey: tidFromSeed(crypto.randomUUID()),
        createdAt: new Date().toISOString(),
      };
    }
    const { rkey, createdAt } = this.retry;
    this.failed.set(false);
    this.sending.set(true);
    detectFacets(text, (handle) => this.api.resolveHandle(handle))
      .pipe(
        switchMap((facets) => {
          if (this.target() !== target) return EMPTY;
          return this.api
            .post(
              {
                text,
                facets: facets.length ? facets : undefined,
                reply: { root, parent: { uri, cid } },
              },
              { rkey, createdAt },
            )
            .pipe(
              map((result) =>
                buildLocalBskyStatus(viewer, result.uri, result.cid, text, facets, parent),
              ),
            );
        }),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.sending.set(false)),
      )
      .subscribe({
        next: (status) => {
          if (this.target() !== target) return;
          this.retry = undefined;
          this.chat.set('');
          this.posted.emit(status);
        },
        error: () => this.failed.set(true),
      });
  }
}
