import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { ApplicationInitStatus } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { provideI18nForServer } from '../../i18n/i18n.server';
import { translocoTesting } from '../../i18n/i18n.testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { LanguageDiscoveryPage } from './language-discovery-page';
import languages from '../../language/language-names.json';

describe('language discovery public document', () => {
  for (const [code, name, heading] of [
    ['', '', 'Build your own starter kit'],
    ['th', 'Thai', 'Find people posting in Thai'],
  ]) {
    it(`waits for server translations before rendering ${code || 'the hub'}`, async () => {
      const data = { discoveryLanguage: code, discoveryName: name };
      TestBed.configureTestingModule({
        // Disable the global harness's own dictionary bootstrap initializer.
        imports: [translocoTesting({ preloadLangs: false })],
        deferBlockBehavior: DeferBlockBehavior.Manual,
        providers: [
          ...provideI18nForServer(),
          provideRouter([]),
          { provide: ActivatedRoute, useValue: { snapshot: { data }, data: of(data) } },
        ],
      });
      const translations = TestBed.inject(TranslocoService);
      expect(translations.getTranslation('en')).toEqual({});
      const startup = TestBed.inject(ApplicationInitStatus);
      expect(startup.done).toBe(false);
      await startup.donePromise;
      const fixture = TestBed.createComponent(LanguageDiscoveryPage);
      fixture.detectChanges();
      const host = fixture.nativeElement as HTMLElement;
      expect(host.querySelector('h1')?.textContent?.trim()).toBe(heading);
      expect(host.querySelector('section')?.textContent).toContain('choose who to follow');
    });
  }

  it('renders a short pitch, language links and a login return without any API providers', () => {
    const data = { discoveryLanguage: 'th', discoveryName: 'Thai' };
    TestBed.configureTestingModule({
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { data }, data: of(data) } },
      ],
    });
    const fixture = TestBed.createComponent(LanguageDiscoveryPage);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('h1')?.textContent).toContain('Find people posting in Thai');
    expect(host.querySelector('section')?.textContent).toContain('choose who to follow');
    expect(host.querySelectorAll('nav a')).toHaveLength(Object.keys(languages).length);
    expect(host.querySelector('a[href^="/login?"]')?.getAttribute('href')).toContain(
      'th%3Fsearch%3D1',
    );
    expect(host.querySelector('app-language-discovery')).toBeNull();
    expect(host.querySelector('app-account-result-card')).toBeNull();
  });
});
