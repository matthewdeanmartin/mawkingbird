import { describe, expect, it } from 'vitest';
import { LANGUAGE_CODES } from '../../language/language-catalog';
import {
  destinationNeedsMastodon,
  loginDestination,
} from '../../platform/session/login-destination';
import { languageDiscoveryRoutes } from './language-discovery-routes';
import languages from './language-pages.json';

describe('public language discovery', () => {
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
