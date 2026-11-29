import { Injectable } from '@angular/core';
import { Translation, TranslocoLoader } from '@jsverse/transloco';

/** Build-time dictionaries: imported only by main.server.ts, never by the browser. */
@Injectable()
export class ServerTranslocoLoader implements TranslocoLoader {
  async getTranslation(lang: string): Promise<Translation> {
    return (await import(`../../../public/i18n/${lang}.json`)).default;
  }
}
