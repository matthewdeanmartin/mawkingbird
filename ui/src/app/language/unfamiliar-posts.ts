import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { MbRadioGroup } from '../design-system/radio-group/radio-group';
import { ClientPrefs } from '../platform/storage/client-prefs';

// i18n unfamiliarPosts.label: Posts in languages I don’t read
// i18n unfamiliarPosts.hide: Hide them
// i18n unfamiliarPosts.original: Show the original
// i18n unfamiliarPosts.translate: Translate as I read
export type ReadingChoice = 'hide' | 'original' | 'translate';

export function readingChoice(prefs: ClientPrefs): ReadingChoice | '' {
  if (prefs.hideForeignLangPosts()) return 'hide';
  if (prefs.translateAllForeign() && prefs.autoTranslateMode() === 'hover') return '';
  return prefs.translateAllForeign() && prefs.autoTranslateMode() === 'view'
    ? 'translate'
    : 'original';
}

export function applyReadingChoice(prefs: ClientPrefs, choice: ReadingChoice): void {
  prefs.setFeedLanguages([]);
  prefs.setHideForeignLangPosts(choice === 'hide');
  prefs.setTranslateAllForeign(choice === 'translate');
  if (choice === 'translate') prefs.setAutoTranslateMode('view');
  else if (!prefs.learningLanguages().length) prefs.setAutoTranslateMode('off');
  // An existing learner can still translate learning languages automatically.
  // Provider consent and spending limits belong to the translation settings.
}

@Component({
  selector: 'app-unfamiliar-posts',
  imports: [MbRadioGroup, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<mb-radio-group
    [label]="'unfamiliarPosts.label' | transloco"
    [value]="value() ?? null"
    [options]="[
      { value: 'hide', label: 'unfamiliarPosts.hide' | transloco },
      { value: 'original', label: 'unfamiliarPosts.original' | transloco },
      { value: 'translate', label: 'unfamiliarPosts.translate' | transloco },
    ]"
    (valueChange)="choose($event)"
  />`,
})
export class UnfamiliarPosts {
  readonly value = input<string | null>();
  readonly selected = output<ReadingChoice>();
  protected choose(value: string): void {
    if (value === 'hide' || value === 'original' || value === 'translate')
      this.selected.emit(value);
  }
}
