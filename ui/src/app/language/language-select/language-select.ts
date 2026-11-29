import {
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { TranslatedText } from '../../i18n/translated';
import { MbLanguagePicker } from '../../design-system/language-picker/language-picker';
import { IN_PROGRESS_LOCALES, PRODUCTION_LOCALES, UiLocale } from '../../i18n/locale';
import { ClientPrefs } from '../../platform/storage/client-prefs';
import { PostingLanguage } from '../../publishing/posting-language';
import { suggestedLanguages } from '../language-catalog';
import { LanguageFinderDialog } from '../language-finder/language-finder';
import { KnownLanguages } from '../trend-language-filter';

// i18n language.select.any: Any language
// i18n language.select.group.current: Chosen
// i18n language.select.group.yours: Your languages
// i18n language.select.group.app: Other languages
// i18n language.select.more: All languages…

const MORE = '__more__';

/**
 * The short language list (spec/moderation-facets.md §1): any, the reader's
 * own languages, then every language the app is translated into. Anything
 * else is one "All languages…" away, in the finder, never in this select.
 *
 * Supply `label` for its accessible name; the shared picker owns focus and search.
 */
@Component({
  selector: 'app-language-select',
  imports: [MbLanguagePicker, LanguageFinderDialog],
  template: `
    <mb-language-picker
      [label]="label() || text('language.select.any')"
      [hideLabel]="true"
      [value]="value()"
      [options]="choices()"
      (valueChange)="choose($event)"
    />
    @if (finderOpen()) {
      <app-language-finder-dialog (picked)="choose($event)" (closed)="finderOpen.set(false)" />
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    :host {
      display: inline-block;
      max-width: 100%;
    }
  `,
})
export class LanguageSelect {
  private readonly known = inject(KnownLanguages);
  private readonly prefs = inject(ClientPrefs);
  private readonly posting = inject(PostingLanguage);
  private readonly locale = inject(UiLocale);

  /** A bare language code, or '' for any. */
  readonly value = input('');
  /** Replaces "Any language" when the empty choice means something else. */
  readonly anyLabel = input('');
  readonly valueChange = output<string>();

  readonly label = input('');
  private readonly translator = inject(TranslocoService);
  private readonly translated = inject(TranslatedText);
  protected text(key: string): string {
    this.translated.version();
    return this.translator.translate(key);
  }
  protected readonly choices = computed(() => [
    { value: '', label: this.anyLabel() || this.text('language.select.any'), pinned: true },
    ...this.groups().flatMap((g) =>
      g.options.map((l) => ({ value: l.code, label: l.endonym ?? l.name })),
    ),
    { value: MORE, label: this.text('language.select.more'), pinned: true },
  ]);
  protected readonly finderOpen = signal(false);
  protected readonly groups = computed(() =>
    suggestedLanguages(
      this.value(),
      [...this.known.codes(), ...this.prefs.learningLanguages(), this.posting.default()],
      [...PRODUCTION_LOCALES, ...IN_PROGRESS_LOCALES],
      this.locale.active(),
    ),
  );

  protected choose(code: string): void {
    if (code === MORE) {
      this.finderOpen.set(true);
      return;
    }
    this.valueChange.emit(code);
  }
}
