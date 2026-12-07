import { Component, computed, inject, input, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { MbNavigation, MbNavLink } from '../../design-system/navigation/navigation';
import { Auth } from '../../platform/session/auth';
import { NATIVE_PROFILES } from '../../platform/session/platform-login';
import { Wellness } from '../../wellness/wellness';

// i18n pages.algo.views.label: Algo views
// i18n pages.algo.views.goodStuff: Good Stuff
// i18n pages.algo.views.relationships: Relationships
// i18n pages.algo.views.catchUp: Catch up

export type AlgoView = 'goodStuff' | 'relationships' | 'catchUp';

const ROUTES: Record<AlgoView, string> = {
  goodStuff: '/algo',
  relationships: '/algo/people',
  catchUp: '/algo/catch-up',
};

@Component({
  selector: 'app-algo-view-tabs',
  imports: [TranslocoPipe, RouterLink, MbNavigation, MbNavLink],
  template: `
    @if (views().length > 1) {
      <nav mbNavigation presentation="tabs" [label]="'pages.algo.views.label' | transloco">
        @for (option of views(); track option) {
          <a mbNavLink [routerLink]="routes[option]" [current]="option === view()">{{
            'pages.algo.views.' + option | transloco
          }}</a>
        }
      </nav>
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class AlgoViewTabs {
  readonly view = input.required<AlgoView>();
  protected readonly routes = ROUTES;
  private auth = inject(Auth);
  private wellness = inject(Wellness);
  private native = inject(NATIVE_PROFILES) !== null;

  protected readonly views = computed<AlgoView[]>(() => {
    const signedIn = !this.auth.isAnonymous;
    const list: AlgoView[] = [];
    if (!this.wellness.demoteGoodStuff() || this.view() === 'goodStuff') list.push('goodStuff');
    if (this.native && this.auth.kind() === 'mastodon' && !!this.auth.token()) {
      list.push('relationships');
    }
    if (signedIn) list.push('catchUp');
    return list;
  });
}
