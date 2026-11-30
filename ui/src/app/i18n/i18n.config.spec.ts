import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { negotiateLocale, supportedLocales } from './locale';
import { DICTIONARY_FILES, HttpTranslocoLoader, provideI18n, translationUrl } from './i18n.config';
import { BUILD_RUNTIME_POLICY, RUNTIME_POLICY } from '../platform/build/runtime-policy';

describe('Runtime translation URLs', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  it('separates releases without crossing deployment roots for either active or fallback languages', () => {
    for (const base of [
      'https://mawkingbird.com/',
      'https://mawkingbird.com/canary/',
      'https://mawkingbird.com/test/',
    ]) {
      for (const lang of ['en', 'es']) {
        const newer = { [lang]: `i18n/hashed/${lang}.newhash.json` };
        const older = { [lang]: `i18n/hashed/${lang}.oldhash.json` };
        expect(translationUrl(lang, base, newer)).toBe(`${base}i18n/hashed/${lang}.newhash.json`);
        expect(translationUrl(lang, base, older)).not.toBe(translationUrl(lang, base, newer));
      }
    }
    expect(translationUrl('en', 'https://mawkingbird.com/canary/', {})).toBe(
      'https://mawkingbird.com/canary/i18n/en.json',
    );
  });
  it('makes Hindi available to both pinned pages and the production interface', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting(), ...provideI18n()],
    });
    const transloco = TestBed.inject(TranslocoService);
    expect(transloco.getAvailableLangs()).toContain('hi');
    expect(supportedLocales('https://mawkingbird.com/')).toContain('hi');
    expect(negotiateLocale(['hi-IN'], supportedLocales('https://mawkingbird.com/'))).toBe('hi');
  });
  it('loads through the release-aware URL helper using the actual deployment base', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting()],
    });
    vi.spyOn(document, 'baseURI', 'get').mockReturnValue('https://mawkingbird.com/canary/');
    const http = TestBed.inject(HttpTestingController);
    let result: unknown;
    TestBed.inject(HttpTranslocoLoader)
      .getTranslation('en')
      .subscribe((value) => (result = value));
    http
      .expectOne(translationUrl('en', document.baseURI))
      .flush({ cta: { 'rss.title': 'RSS feeds' } });
    expect(result).toEqual({ cta: { 'rss.title': 'RSS feeds' } });
    http.verify();
  });

  it('uses content-addressed URLs and falls back on a removed deployment without caching it', async () => {
    const put = vi.fn();
    vi.stubGlobal('caches', { open: async () => ({ match: async () => undefined, put }) });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        { provide: DICTIONARY_FILES, useValue: { en: 'i18n/hashed/en.oldhash.json' } },
      ],
    });
    vi.spyOn(document, 'baseURI', 'get').mockReturnValue('https://mawkingbird.com/canary/');
    const http = TestBed.inject(HttpTestingController);
    let result: unknown;
    TestBed.inject(HttpTranslocoLoader)
      .getTranslation('en')
      .subscribe((value) => (result = value));
    // Allow both asynchronous Cache API lookups to settle before checking HTTP.
    await new Promise((resolve) => setTimeout(resolve, 0));
    http
      .expectOne('https://mawkingbird.com/canary/i18n/hashed/en.oldhash.json')
      .flush('missing', { status: 404, statusText: 'Not Found' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    http.expectOne('https://mawkingbird.com/canary/i18n/en.json').flush({ hello: 'Current' });
    expect(result).toEqual({ hello: 'Current' });
    expect(put).not.toHaveBeenCalled();
    http.verify();
  });

  it('keeps Native on bundled local dictionaries without persistent web caching', () => {
    const open = vi.fn();
    vi.stubGlobal('caches', { open });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        { provide: DICTIONARY_FILES, useValue: { en: 'i18n/hashed/en.hash.json' } },
        { provide: RUNTIME_POLICY, useValue: { ...BUILD_RUNTIME_POLICY, hostedServices: false } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(HttpTranslocoLoader).getTranslation('en').subscribe();
    http.expectOne(new URL('i18n/en.json', document.baseURI).href).flush({});
    expect(open).not.toHaveBeenCalled();
    http.verify();
  });

  it('saves a successful HTTP dictionary and serves the next load without HTTP', async () => {
    let saved: Response | undefined;
    vi.stubGlobal('caches', {
      open: async () => ({
        match: async () => saved?.clone(),
        put: async (_url: string, response: Response) => {
          saved = response;
        },
        keys: async () => [],
      }),
    });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        { provide: DICTIONARY_FILES, useValue: { en: 'i18n/hashed/en.hash.json' } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const loader = TestBed.inject(HttpTranslocoLoader);
    const first = firstValueFrom(loader.getTranslation('en'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    http
      .expectOne(new URL('i18n/hashed/en.hash.json', document.baseURI).href)
      .flush({ hello: 'Hello' });
    expect(await first).toEqual({ hello: 'Hello' });
    expect(await firstValueFrom(loader.getTranslation('en'))).toEqual({ hello: 'Hello' });
    http.verify();
  });
});
