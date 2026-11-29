import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { MbButton } from '../design-system/button/button';
import { LocalePicker } from '../i18n/locale-picker/locale-picker';
import { UiLocale } from '../i18n/locale';
import { languageName } from '../language/language-catalog';
import { LanguageSelect } from '../language/language-select/language-select';
import { KnownLanguages } from '../language/trend-language-filter';
import { ClientPrefs } from '../platform/storage/client-prefs';
import { PseudonymityControls } from '../settings/pseudonymity/pseudonymity-controls';
import { LiteBar } from './lite-bar';
import {
  applyReadingChoice,
  readingChoice,
  ReadingChoice,
  UnfamiliarPosts,
} from '../language/unfamiliar-posts';
import { AiTranslate } from '../translation/ai-translate';

/** Only loaded when the reader opens the gear. */
@Component({
  selector: 'app-lite-settings',
  imports: [
    LiteBar,
    LocalePicker,
    LanguageSelect,
    MbButton,
    PseudonymityControls,
    TranslocoPipe,
    UnfamiliarPosts,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <h1 class="lite-title">{{ 'shell.menu.settings' | transloco }}</h1>
    <section>
      <h2>{{ 'localePicker.label' | transloco }}</h2>
      <app-locale-picker />
      <h2>{{ 'settings.i18n.known' | transloco }}</h2>
      <ul>
        @for (lang of languages(); track lang.code) {
          <li>
            {{ lang.name }}
            @if (prefs.knownLanguages().includes(lang.code)) {
              <button
                mbButton
                size="small"
                variant="link"
                type="button"
                [attr.aria-label]="'settings.i18n.removeLang' | transloco: { lang: lang.name }"
                (click)="prefs.removeKnownLanguage(lang.code)"
              >
                ×
              </button>
            } @else {
              <small>{{ 'settings.i18n.auto' | transloco }}</small>
            }
          </li>
        }
      </ul>
      <app-language-select
        [label]="'settings.i18n.addLang' | transloco"
        [anyLabel]="'settings.i18n.addLang' | transloco"
        (valueChange)="add($event)"
      />
      <app-unfamiliar-posts [value]="choice()" (selected)="choose($event)" />
      <p>{{ 'postAnalytics.details.translationTarget' | transloco }} · {{ target() }}</p>
    </section>
    <section>
      <h2>{{ 'lite.bar.label' | transloco }}</h2>
      <app-lite-bar />
    </section>
    <section>
      <h2>{{ 'settings.pseudonymity.title' | transloco }}</h2>
      <app-pseudonymity-controls />
    </section>
  `,
  styles: `
    section {
      margin: 0 16px 20px;
    }
    h2 {
      font-size: 1rem;
      margin-block: 1rem 0.5rem;
    }
    ul {
      padding-inline-start: 1.25rem;
    }
    li {
      margin-block: 0.25rem;
    }
  `,
})
export class LiteSettings {
  protected readonly prefs = inject(ClientPrefs);
  private readonly known = inject(KnownLanguages);
  private readonly locale = inject(UiLocale);
  private readonly translator = inject(AiTranslate);
  protected readonly target = computed(() =>
    languageName(this.translator.targetLanguage(), this.locale.active()),
  );
  protected readonly choice = computed(() => readingChoice(this.prefs));
  protected choose(choice: ReadingChoice): void {
    applyReadingChoice(this.prefs, choice);
  }
  protected readonly languages = computed(() =>
    [...this.known.codes()].map((code) => ({
      code,
      name: languageName(code, this.locale.active()),
    })),
  );
  protected add(code: string): void {
    if (code) this.prefs.addKnownLanguage(code);
  }
}
