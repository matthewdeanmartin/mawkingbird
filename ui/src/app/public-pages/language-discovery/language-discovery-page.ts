import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { MbButton } from '../../design-system/button/button';
import { LanguageDiscovery } from '../../discovery/language-discovery/language-discovery';
import languages from '../../language/language-names.json';

@Component({
  selector: 'app-language-discovery-page',
  imports: [RouterLink, TranslocoPipe, MbButton, LanguageDiscovery],
  template: `
    <main class="discovery-page">
      <a routerLink="/communities/">Mawkingbird</a>
      <h1>
        {{
          code()
            ? ('languageDiscovery.find' | transloco: { language: name() })
            : ('languageDiscovery.heading' | transloco)
        }}
      </h1>
      @defer (on immediate) {
        <app-language-discovery [showHeading]="false" />
      } @placeholder {
        <section>
          <p>{{ 'languageDiscovery.pitch' | transloco }}</p>
          @if (code()) {
            <a
              mbButton
              routerLink="/login"
              [queryParams]="{ next: '/build-your-own-starter-kit/' + code() + '?search=1' }"
              rel="nofollow"
            >
              {{ 'languageDiscovery.find' | transloco: { language: name() } }}
            </a>
          }
        </section>
      }
      <details>
        <summary>{{ 'languageDiscovery.choose' | transloco }}</summary>
        <nav [attr.aria-label]="'languageDiscovery.language' | transloco">
          @for (language of languages; track language.code) {
            <a [routerLink]="['/build-your-own-starter-kit', language.code]">{{ language.name }}</a>
          }
        </nav>
      </details>
    </main>
  `,
  styles: `
    .discovery-page {
      max-width: 50rem;
      margin-inline: auto;
      padding: 1rem;
    }
    nav {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
      gap: 0.5rem;
      padding-block: 1rem;
    }
    summary {
      cursor: pointer;
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class LanguageDiscoveryPage {
  private readonly route = inject(ActivatedRoute);
  private readonly data = toSignal(this.route.data, { initialValue: this.route.snapshot.data });
  protected readonly code = computed<string>(() => this.data()['discoveryLanguage'] ?? '');
  protected readonly name = computed<string>(() => this.data()['discoveryName'] ?? '');
  protected readonly languages = Object.entries(languages)
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
