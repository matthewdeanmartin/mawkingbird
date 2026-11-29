import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { MbLanguagePicker } from './language-picker';

function setup() {
  const fixture = TestBed.createComponent(MbLanguagePicker);
  fixture.componentRef.setInput('label', 'Language');
  fixture.componentRef.setInput('value', 'en');
  fixture.componentRef.setInput('options', [
    { value: 'auto', label: 'Automatic', pinned: true },
    { value: 'ms', label: 'Bahasa Melayu' },
    { value: 'en', label: 'English' },
    { value: 'id', label: 'Bahasa Indonesia' },
    { value: 'de', label: 'Deutsch' },
    { value: 'es', label: 'Español' },
  ]);
  fixture.detectChanges();
  const root: HTMLElement = fixture.nativeElement;
  const search = root.querySelector<HTMLInputElement>('input')!;
  const searchFor = (value: string) => {
    search.value = value;
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const visible = () =>
    [...root.querySelectorAll<HTMLElement>('[data-value]:not([hidden])')].map(
      (o) => o.dataset['value'],
    );
  return { fixture, root, search, searchFor, visible };
}

describe('MbLanguagePicker', () => {
  it('preserves supplied native names even when Intl falls back to English', () => {
    const { fixture, root } = setup();
    fixture.componentRef.setInput('options', [{ value: 'is', label: 'Íslenska' }]);
    fixture.detectChanges();
    expect(root.querySelector('[data-value=is] bdi')?.textContent).toBe('Íslenska');
  });
  it('pins special choices and sorts displayed names, including the two Bahasa languages together', () => {
    const { visible } = setup();
    expect(visible()).toEqual(['auto', 'id', 'ms', 'de', 'en', 'es']);
  });
  it('finds endonyms, English names, codes and unaccented text without selecting a language', () => {
    const { fixture, searchFor, visible } = setup();
    const values: string[] = [];
    fixture.componentInstance.valueChange.subscribe((v) => values.push(v));
    for (const query of ['Deutsch', 'German', 'de']) {
      searchFor(query);
      expect(visible()).toContain('de');
    }
    searchFor('espanol');
    expect(visible()).toEqual(['es']);
    expect(values).toEqual([]);
  });
  it('reports an empty search and restores all choices when cleared', () => {
    const { root, searchFor, visible } = setup();
    searchFor('zzzzzz');
    expect(visible()).toEqual([]);
    expect(root.querySelector('[role=status]')?.textContent).toContain('No matching languages');
    searchFor('');
    expect(visible()).toHaveLength(6);
  });
  it('emits only an explicit choice and marks the current value', () => {
    const { fixture, root } = setup();
    const values: string[] = [];
    fixture.componentInstance.valueChange.subscribe((v) => values.push(v));
    expect(root.querySelector('[data-value=en]')?.getAttribute('aria-pressed')).toBe('true');
    root.querySelector<HTMLButtonElement>('[data-value=ms]')!.click();
    expect(values).toEqual(['ms']);
  });
});
