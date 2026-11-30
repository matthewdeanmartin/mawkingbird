import { describe, expect, it } from 'vitest';
import { LANGUAGE_CODES, languageName } from '../../language/language-catalog';
import {
  destinationNeedsMastodon,
  loginDestination,
} from '../../platform/session/login-destination';
import { languageDiscoveryRoutes } from './language-discovery-routes';
import languages from '../../language/language-names.json';

describe('public language discovery', () => {
  it('uses the same language names in public headings and client search controls', () => {
    for (const [code, name] of Object.entries(languages)) {
      expect(languageName(code, 'en'), code).toBe(name);
    }
  });
  it('gives every language page its own title and description, including Akan and Twi', () => {
    const titles = languageDiscoveryRoutes.map(
      (route) => `${route.title} | ${route.data?.['seoKeywordTitle']}`,
    );
    const descriptions = languageDiscoveryRoutes.map((route) => route.data?.['seoDescription']);
    expect(new Set(titles).size).toBe(languageDiscoveryRoutes.length);
    expect(new Set(descriptions).size).toBe(languageDiscoveryRoutes.length);
    expect(languages.ak).toBe('Akan');
    expect(languages.tw).toBe('Twi');
  });

  it('offers a crawlable page for every posting language', () => {
    expect(Object.keys(languages).sort()).toEqual([...LANGUAGE_CODES].sort());
    expect(languageDiscoveryRoutes).toHaveLength(LANGUAGE_CODES.length + 1);
    for (const route of languageDiscoveryRoutes) {
      expect(route.data?.['seoIndexable']).toBe(true);
      expect(route.loadComponent).toBeDefined();
    }
  });
  it('preserves the chosen language across Mastodon login', () => {
    for (const code of Object.keys(languages)) {
      const path = `/build-your-own-starter-kit/${code}`;
      expect(loginDestination(`${path}/`)).toBe(path);
      expect(destinationNeedsMastodon(path)).toBe(true);
    }
    expect(loginDestination('/build-your-own-starter-kit/not-a-language')).toBe('/home');
    expect(loginDestination('//evil.test/build-your-own-starter-kit/th')).toBe('/home');
  });
});
