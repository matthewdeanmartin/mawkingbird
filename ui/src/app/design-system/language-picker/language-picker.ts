import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { MbButton } from '../button/button';
import { MbPopover } from '../popover/popover';

export interface PickerLanguage {
  value: string;
  label: string;
  /** Special choices retain caller order ahead of the alphabetic language list. */
  pinned?: boolean;
  href?: string;
}

// Explicit collation keeps server and browser ordering identical.
const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
const fold = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const english = new Intl.DisplayNames(['en'], { type: 'language' });
function searchName(code: string): string {
  try {
    return english.of(code) ?? '';
  } catch {
    return '';
  }
}

const endonyms = new Map<string, string>([
  ['id', 'Bahasa Indonesia'],
  ['ms', 'Bahasa Melayu'],
]);
function endonym(code: string, fallback: string): string {
  if (endonyms.has(code)) return endonyms.get(code)!;
  try {
    const name = new Intl.DisplayNames([code], { type: 'language' }).of(code);
    if (name && name !== code) {
      const label = name[0].toLocaleUpperCase(code) + name.slice(1);
      endonyms.set(code, label);
      return label;
    }
  } catch {
    /* Special and custom language tags retain the supplied label. */
  }
  return fallback;
}

// i18n languagePicker.search: Search languages
// i18n languagePicker.empty: No matching languages
@Component({
  selector: 'mb-language-picker',
  imports: [MbButton, MbPopover, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './language-picker.css',
  host: { '[class.compact]': 'compact()' },
  template: `
    <button
      #trigger
      mbButton
      variant="outline"
      size="small"
      shape="rounded"
      type="button"
      class="language-trigger"
      [disabled]="disabled()"
      [attr.data-language]="value()"
      [attr.aria-describedby]="descriptionIds()"
      [attr.aria-invalid]="error() ? 'true' : null"
      [attr.aria-label]="label() + ': ' + current()"
      aria-haspopup="dialog"
      [attr.aria-expanded]="popover.opened()"
      [attr.aria-controls]="popover.id"
      (click)="popover.toggle()"
      (keydown.arrowdown)="$event.preventDefault(); popover.show()"
    >
      @if (!hideLabel()) {
        <span class="language-label">{{ label() }}</span>
      }
      <bdi class="language-value">{{ current() }}</bdi
      ><span aria-hidden="true">⌄</span>
    </button>
    @if (hint()) {
      <p [id]="popover.id + '-hint'">{{ hint() }}</p>
    }
    @if (error()) {
      <p role="alert" [id]="popover.id + '-error'">{{ error() }}</p>
    }
    <mb-popover
      #popover
      [anchor]="triggerElement()?.nativeElement ?? null"
      [label]="label()"
      layout="list"
      (openedChange)="query.set('')"
    >
      <div class="language-search">
        <input
          #search
          type="search"
          [value]="query()"
          [attr.aria-label]="'languagePicker.search' | transloco"
          [placeholder]="'languagePicker.search' | transloco"
          (input)="query.set($any($event.target).value)"
          (keydown)="keys($event)"
        />
      </div>
      <div #rows class="language-rows" tabindex="-1" (keydown)="keys($event)">
        @for (option of sorted(); track option.value) {
          @if (option.href) {
            <a
              [routerLink]="option.href"
              [attr.hreflang]="option.value"
              [attr.lang]="option.value"
              [hidden]="!matches(option)"
              [attr.aria-current]="value() === option.value ? 'page' : null"
              (click)="popover.close(false)"
              ><bdi>{{ option.label }}</bdi>
              <span aria-hidden="true">{{ value() === option.value ? '✓' : '' }}</span></a
            >
          } @else {
            <button
              type="button"
              [attr.data-value]="option.value"
              [hidden]="!matches(option)"
              [attr.aria-pressed]="value() === option.value"
              (click)="pick(option.value)"
            >
              <bdi>{{ option.label }}</bdi>
              <span aria-hidden="true">{{ value() === option.value ? '✓' : '' }}</span>
            </button>
          }
        }
      </div>
      @if (!hasMatches()) {
        <p role="status">{{ 'languagePicker.empty' | transloco }}</p>
      }
    </mb-popover>
  `,
})
export class MbLanguagePicker {
  readonly label = input.required<string>();
  readonly options = input.required<readonly (PickerLanguage | { code: string; name: string })[]>();
  private readonly normalized = computed<PickerLanguage[]>(() =>
    this.options().map((o) => {
      // Explicit labels include curated endonyms that Intl may not support.
      return 'code' in o ? { value: o.code, label: endonym(o.code, o.name) } : o;
    }),
  );
  readonly value = input('');
  readonly compact = input(false);
  readonly disabled = input(false);
  readonly hint = input('');
  readonly error = input('');
  protected descriptionIds(): string | null {
    return (
      [
        this.hint() ? this.popover().id + '-hint' : '',
        this.error() ? this.popover().id + '-error' : '',
      ]
        .filter(Boolean)
        .join(' ') || null
    );
  }
  readonly hideLabel = input(false);
  readonly valueChange = output<string>();
  protected readonly query = signal('');
  protected readonly triggerElement = viewChild<unknown, ElementRef<HTMLElement>>('trigger', {
    read: ElementRef,
  });
  protected readonly popover = viewChild.required(MbPopover);
  private readonly rows = viewChild.required<ElementRef<HTMLElement>>('rows');
  private readonly search = viewChild.required<ElementRef<HTMLInputElement>>('search');
  protected readonly current = computed(
    () => this.normalized().find((o) => o.value === this.value())?.label ?? this.value(),
  );
  protected readonly sorted = computed(() =>
    [...this.normalized()].sort(
      (a, b) =>
        Number(!!b.pinned) - Number(!!a.pinned) ||
        (a.pinned && b.pinned ? 0 : collator.compare(a.label, b.label)),
    ),
  );
  protected matches(option: PickerLanguage): boolean {
    const q = fold(this.query().trim());
    return !q || fold(`${option.label} ${option.value} ${searchName(option.value)}`).includes(q);
  }
  protected readonly hasMatches = computed(() => this.sorted().some((o) => this.matches(o)));
  protected pick(value: string): void {
    if (this.disabled()) return;
    this.popover().close();
    this.valueChange.emit(value);
  }
  protected keys(event: KeyboardEvent): void {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const inSearch = event.target === this.search().nativeElement;
    if (inSearch && ['Home', 'End'].includes(event.key)) return;
    const rows = [
      ...this.rows().nativeElement.querySelectorAll<HTMLElement>(
        'button:not([hidden]), a:not([hidden])',
      ),
    ];
    if (!rows.length) return;
    event.preventDefault();
    const index = rows.indexOf(event.target as HTMLElement);
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? rows.length - 1
          : event.key === 'ArrowDown'
            ? (index + 1) % rows.length
            : index < 0
              ? rows.length - 1
              : index - 1;
    if (next < 0) this.search().nativeElement.focus();
    else rows[next].focus();
  }
}
