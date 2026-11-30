/**
 * Transloco wiring: where dictionaries come from, and what happens when a key
 * is missing from one.
 *
 * **Why runtime dictionaries rather than Angular's own `@angular/localize`.**
 * This app is a static SPA published to GitHub Pages at several base hrefs at
 * once — `/` (mawkingbird.com), `/canary/`, `/_ui/` under FastAPI, and assorted
 * test subpaths guarded by `scripts/check-subpath-deployments.mjs`. Angular's
 * built-in i18n compiles **one bundle per locale**, which would multiply that
 * matrix by the number of languages and force every subpath guard, 404 shim and
 * OAuth metadata stamp to become locale-aware. Fetching a JSON file at runtime
 * keeps one build, and makes a new language a file rather than a deployment.
 *
 * See sprint/ui-i18n-0-overview.md for the full reasoning.
 */

import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  EnvironmentProviders,
  inject,
  Injectable,
  InjectionToken,
  isDevMode,
  provideAppInitializer,
  Type,
} from '@angular/core';
import {
  provideTransloco,
  Translation,
  TranslocoLoader,
  translocoConfig,
} from '@jsverse/transloco';
import { catchError, defer, firstValueFrom, Observable, throwError } from 'rxjs';
import {
  FALLBACK_LOCALE,
  IN_PROGRESS_LOCALES,
  SUPPORTED_LOCALES,
  TranslocoLocaleSync,
} from './locale';
import { externalFetch } from '../platform/http/external-fetch';
import { RUNTIME_POLICY } from '../platform/build/runtime-policy';
import { DICTIONARY_MANIFEST } from './dictionary-manifest';
import { DictionaryCache } from './dictionary-cache';

export const DICTIONARY_FILES = new InjectionToken<Readonly<Record<string, string>>>(
  'dictionary-files',
  { providedIn: 'root', factory: () => DICTIONARY_MANIFEST },
);

/** An unchanged dictionary keeps its URL across unrelated releases. */
export function translationUrl(
  lang: string,
  base: string,
  files: Readonly<Record<string, string>> = DICTIONARY_MANIFEST,
): string {
  return new URL(files[lang] ?? `i18n/${lang}.json`, base).toString();
}

/**
 * Loads `i18n/{lang}.json` from the deployment's own base.
 *
 * **The base href is the whole subtlety here.** A hardcoded `/i18n/de.json`
 * works in `ng serve` and on mawkingbird.com, and 404s on `/canary/` and
 * `/_ui/` — where the failure is *silent*, because a missing dictionary
 * degrades to English rather than erroring. Nobody reports "the app is in
 * English"; they just don't get their language. Resolving against
 * `document.baseURI` is the same idiom `mastodon-servers.ts` uses for its
 * bundled data, for the same reason.
 */
@Injectable({ providedIn: 'root' })
export class HttpTranslocoLoader implements TranslocoLoader {
  private http = inject(HttpClient);
  private files = inject(DICTIONARY_FILES);
  private policy = inject(RUNTIME_POLICY);
  private cache = new DictionaryCache();

  getTranslation(lang: string): Observable<Translation> {
    const base = document.baseURI;
    const files = this.policy.hostedServices ? this.files : {};
    const url = translationUrl(lang, base, files);
    const fetchDictionary = () => this.http.get<Translation>(url, { context: externalFetch() });
    if (!files[lang]) return fetchDictionary();
    return defer(() => this.cache.load(url, base, () => firstValueFrom(fetchDictionary()))).pipe(
      catchError((error: unknown) => {
        // An old open tab can outlive its deployment. Do not cache newer contents
        // under the missing old hash; the next app load will use the new manifest.
        if (error instanceof HttpErrorResponse && error.status === 404) {
          return this.http.get<Translation>(translationUrl(lang, base, {}), {
            context: externalFetch(),
          });
        }
        return throwError(() => error);
      }),
    );
  }
}

export function provideI18n(
  loader: Type<TranslocoLoader> = HttpTranslocoLoader,
): EnvironmentProviders[] {
  return provideTransloco({
    config: translocoConfig({
      // Recognize shipped preview dictionaries for explicitly pinned public pages.
      // UiLocale still owns which languages the picker and negotiation expose.
      // Otherwise Transloco interprets a preview language (hi) as a scope name.
      availableLangs: [...new Set([...SUPPORTED_LOCALES, ...IN_PROGRESS_LOCALES])],
      defaultLang: FALLBACK_LOCALE,
      fallbackLang: FALLBACK_LOCALE,
      // Re-render on language change, so the picker switches the UI live
      // instead of demanding a reload.
      reRenderOnLangChange: true,
      prodMode: !isDevMode(),
      missingHandler: {
        // The load-bearing setting for this whole epic: a key absent from a
        // locale renders the **English string**, not the raw key. That is what
        // lets a feature ship in English the day it lands, with translations
        // catching up later, instead of every feature blocking on 60
        // translation rounds. A Finnish reader sees one English button; they
        // never see `settings.i18n.title` or an empty space.
        useFallbackTranslation: true,
        // Don't log a warning per missing key in production: with coverage
        // deliberately incomplete, that would be thousands of console lines
        // describing a state we chose on purpose.
        logMissingKey: isDevMode(),
        allowEmpty: false,
      },
    }),
    loader,
  });
}

/**
 * Everything the running app needs for translation.
 *
 * `provideI18n` is split from the locale sync so unit tests can take the
 * dictionary without the bootstrap wiring: instantiating
 * {@link TranslocoLocaleSync} is what makes the picker actually change the
 * rendered language, and it is the only place `UiLocale` and `TranslocoService`
 * meet. See the note on `UiLocale` for why they are kept apart.
 */
export function provideI18nForApp(): EnvironmentProviders[] {
  return [
    ...provideI18n(),
    provideAppInitializer(() => {
      inject(TranslocoLocaleSync);
    }),
  ];
}
