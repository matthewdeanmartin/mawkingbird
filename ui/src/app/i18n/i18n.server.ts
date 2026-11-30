import { EnvironmentProviders, inject, Injectable, provideAppInitializer } from '@angular/core';
import { Translation, TranslocoLoader, TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { provideI18n } from './i18n.config';
import { FALLBACK_LOCALE } from './locale';

/** Build-time dictionaries: imported only by main.server.ts, never by the browser. */
@Injectable()
export class ServerTranslocoLoader implements TranslocoLoader {
  async getTranslation(lang: string): Promise<Translation> {
    return (await import(`../../../public/i18n/${lang}.json`)).default;
  }
}

/** Dynamic dictionary imports must finish before zoneless prerendering can settle. */
export function provideI18nForServer(): EnvironmentProviders[] {
  return [
    ...provideI18n(ServerTranslocoLoader),
    provideAppInitializer(() => firstValueFrom(inject(TranslocoService).load(FALLBACK_LOCALE))),
  ];
}
