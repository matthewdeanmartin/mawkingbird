import { Component, computed, inject, input, ChangeDetectionStrategy } from '@angular/core';
import { MbLanguagePicker } from '../../design-system/language-picker/language-picker';
import { TranslocoPipe } from '@jsverse/transloco';
import { LOCALE_ENDONYMS, SupportedLocale, UiLocale } from '../locale';

/** The value the picker uses for "let the browser decide". */
const AUTO = 'auto';

/** English source strings; see scripts/extract-i18n.mjs. */
// i18n localePicker.label: Interface language
// i18n localePicker.auto: Automatic (browser)
// i18n localePicker.browserLanguage: {{language}} (browser)
@Component({
  selector: 'app-locale-picker',
  imports: [TranslocoPipe, MbLanguagePicker],
  // A signal input is not reflected to the DOM, so `:host([footer])` would
  // never match — this binds a real class the host selector can see.
  host: { '[class.in-footer]': 'footer()' },
  template: `
    @if (locale.hasChoice) {
      <mb-language-picker
        [label]="'localePicker.label' | transloco"
        [hideLabel]="true"
        [compact]="footer()"
        [value]="current()"
        [options]="[
          {
            value: 'auto',
            label: ('localePicker.browserLanguage' | transloco: { language: browserLanguage }),
            pinned: true,
          },
          ...options,
        ]"
        (valueChange)="pick($event)"
      />
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class LocalePicker {
  /** Use the compact footer style when rendered below the footer links. */
  readonly footer = input(false);

  protected locale = inject(UiLocale);
  protected readonly browserLanguage = LOCALE_ENDONYMS[this.locale.browserPreference];

  /** Every shipped locale, labelled in its own language. */
  protected readonly options = this.locale.available.map((code) => ({
    value: code,
    label: LOCALE_ENDONYMS[code] ?? code,
  }));

  /**
   * The selected option: `auto` while the browser is deciding, otherwise the
   * forced locale. Note this is *not* the active locale — under `auto` the UI
   * may be German while the control reads "Deutsch (browser)".
   */
  protected current = computed(() => (this.locale.isAutomatic() ? AUTO : this.locale.active()));

  protected pick(value: string): void {
    this.locale.choose(value === AUTO ? null : (value as SupportedLocale));
  }
}
