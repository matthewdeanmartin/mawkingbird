import { Component, computed, inject, input, output, ChangeDetectionStrategy } from '@angular/core';
import { Compose } from '../../publishing/compose/compose';
import { Status } from '../../platform/api/models';
import { BlueskySession } from './bluesky-session';
import { BskyRef } from './bluesky-types';

@Component({
  selector: 'app-bsky-reply',
  imports: [Compose],
  template: `@if (session.session()?.handle; as handle) {
      <span class="muted">&#64;{{ handle }}</span>
    }
    <app-compose
      [compact]="true"
      initialTarget="bsky"
      initialVisibility="public"
      [blueskyReplyTo]="ref()"
      (posted)="posted.emit($event)"
    />`,
  // A block, like the bare <app-compose> a Mastodon reply renders: an inline
  // host around the composer left its box laid out differently.
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: ':host { display: block; }',
})
export class BskyReply {
  protected session = inject(BlueskySession);
  readonly replyTo = input.required<Status>();
  readonly posted = output<Status>();
  protected ref = computed(() => this.replyTo().providerRef as BskyRef);
}
