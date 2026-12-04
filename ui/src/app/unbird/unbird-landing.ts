import { Component, computed, inject, input, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { MbDisclosure } from '../design-system/disclosure/disclosure';
import { Auth } from '../platform/session/auth';
import { UnbirdDrop } from './unbird-drop';
import { UnbirdMore } from './unbird-more';
import { UnbirdMatcher } from './unbird-matcher';
import { UnbirdPeople } from './unbird-people';
import { UnbirdServers } from './unbird-servers';

// i18n unbird.landing.classic: Classic importer (more options, search one by one)

/**
 * The Twitter-to-Mastodon flow on one screen: drop the archive, see who is
 * already on Mastodon, then (without an account) the servers where those
 * people landed.
 *
 * It is what `/twitter-to-mastodon/` shows first. The classic importer is
 * projected into a closed disclosure below it, unchanged, so nothing that page
 * did before is gone.
 *
 * A saved archive is restored on arrival, and the first pass of searches
 * starts by itself after a new archive is read: the payoff should not wait
 * for another click.
 */
@Component({
  selector: 'app-unbird-landing',
  imports: [MbDisclosure, TranslocoPipe, UnbirdDrop, UnbirdMore, UnbirdPeople, UnbirdServers],
  template: `
    <app-unbird-drop [matchesOnLoad]="true" (loaded)="started()" />
    @if (matcher.archive()) {
      <app-unbird-people [via]="via()" />
      @if (via() === 'public') {
        <app-unbird-servers />
      }
      <app-unbird-more exclude="people" />
    }
    @if (classic()) {
      <mb-disclosure class="classic" [label]="'unbird.landing.classic' | transloco">
        <ng-content />
      </mb-disclosure>
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    :host {
      display: block;
      margin: 8px 0 28px;
    }
    .classic {
      display: block;
      margin-top: 20px;
    }
  `,
})
export class UnbirdLanding implements OnInit {
  protected readonly matcher = inject(UnbirdMatcher);

  /** Signed in with Mastodon: search the reader's own server and offer Follow. */
  readonly signedIn = input(false);
  /** Show the projected classic importer under a disclosure. */
  readonly classic = input(true);

  private readonly auth = inject(Auth);
  protected readonly via = computed(() =>
    !this.auth.lacksMastodonToken && !this.auth.isAnonymous ? 'account' : 'public',
  );

  ngOnInit(): void {
    // A search left unfinished on an earlier visit carries on where it stopped.
    void this.matcher.restore();
  }

  protected started(): void {
    void this.matcher.search(this.via());
  }
}
