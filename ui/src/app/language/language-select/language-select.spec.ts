import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ClientPrefs } from '../../platform/storage/client-prefs';
import { LanguageSelect } from './language-select';

function setup(value = '') {
  const fixture = TestBed.createComponent(LanguageSelect);
  fixture.componentRef.setInput('value', value);
  const chosen: string[] = [];
  fixture.componentInstance.valueChange.subscribe((v) => chosen.push(v));
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const pick = (code: string) =>
    el.querySelector<HTMLButtonElement>(`[data-value="${code}"]`)!.click();
  const codes = () =>
    [...el.querySelectorAll<HTMLElement>('[data-value]')].map((o) => o.dataset['value']);
  return { fixture, el, pick, chosen, codes };
}

describe('LanguageSelect', () => {
  beforeEach(() => localStorage.clear());

  it('offers the reader’s declared languages and every app language', () => {
    TestBed.inject(ClientPrefs).setKnownLanguages(['eo']);
    const { codes } = setup();
    expect(codes()).toContain('eo');
    // Malay and Indonesian are app localizations, so they are always offered.
    const all = [...codes(), ...codes()];
    expect(all).toContain('ms');
    expect(all).toContain('id');
  });

  it('opens the finder from "All languages…" without changing the choice', () => {
    const { fixture, el, pick, chosen } = setup('de');
    pick('__more__');
    fixture.detectChanges();
    expect(chosen).toEqual([]);
    expect(el.querySelector('[data-value=de]')?.getAttribute('aria-pressed')).toBe('true');
    expect(el.querySelector('app-language-finder-dialog')).not.toBeNull();
  });

  it('lists a language picked in the finder as the current choice', () => {
    const { codes } = setup('tok');
    expect(codes()).toContain('tok');
  });

  it('emits a choice and can rename the empty option', () => {
    const { fixture, pick, chosen, el } = setup();
    pick('ms');
    expect(chosen).toEqual(['ms']);
    fixture.componentRef.setInput('anyLabel', 'Everyone');
    fixture.detectChanges();
    expect(el.querySelector('[data-value=""] bdi')?.textContent?.trim()).toBe('Everyone');
  });
});
