import { Component, computed, input, output, ChangeDetectionStrategy } from '@angular/core';
import { MbLanguagePicker } from '../design-system/language-picker/language-picker';
export interface PackLanguageOption {
  value: string;
  label: string;
}
/** Catalogue filtering uses the shared searchable language presentation. */
@Component({
  selector: 'app-pack-language-picker',
  imports: [MbLanguagePicker],
  template: `<mb-language-picker
    [label]="label()"
    [value]="value()"
    [options]="choices()"
    (valueChange)="valueChange.emit($event)"
  />`,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    :host {
      display: block;
      margin: 12px 16px 4px;
    }
  `,
})
export class PackLanguagePicker {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly options = input.required<readonly PackLanguageOption[]>();
  readonly valueChange = output<string>();
  protected readonly choices = computed(() =>
    this.options().map((o) => ({ ...o, pinned: ['auto', 'known', 'all'].includes(o.value) })),
  );
}
