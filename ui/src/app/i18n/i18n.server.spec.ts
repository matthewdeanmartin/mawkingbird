import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { provideI18n } from './i18n.config';
import { ServerTranslocoLoader } from './i18n.server';
import en from '../../../public/i18n/en.json';
import es from '../../../public/i18n/es.json';

describe('SEO translations', () => {
  it('provides translations without an HTTP client or browser locale sync', async () => {
    TestBed.configureTestingModule({ providers: [...provideI18n(ServerTranslocoLoader)] });
    const service = TestBed.inject(TranslocoService);
    await firstValueFrom(service.load('en'));
    expect(service.translate('languagePicker.search', {}, 'en')).toBe(en.languagePicker.search);
  });

  it('loads the requested shipped dictionary, including translated pages', async () => {
    const loader = new ServerTranslocoLoader();
    expect(await loader.getTranslation('en')).toEqual(en);
    expect(await loader.getTranslation('es')).toEqual(es);
  });
});
