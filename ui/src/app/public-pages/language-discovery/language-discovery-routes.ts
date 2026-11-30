import { Routes } from '@angular/router';
import languages from '../../language/language-names.json';

export const languageDiscoveryRoutes: Routes = [
  { code: '', name: '' },
  ...Object.entries(languages).map(([code, name]) => ({ code, name })),
].map(({ code, name }) => ({
  path: `build-your-own-starter-kit${code ? '/' + code : ''}`,
  pathMatch: 'full',
  title: code ? `Find people posting in ${name}` : 'Build your own starter kit',
  data: {
    discoveryLanguage: code,
    discoveryName: name,
    seoIndexable: true,
    seoImage: 'communities',
    lang: 'en',
    seoKeywordTitle: code ? `${name} speakers on Mastodon` : 'Find Mastodon people by language',
    seoDescription: code
      ? `Build your own ${name} starter kit. Find people posting in ${name} on Mastodon, browse recent posts and choose who to follow.`
      : 'Build your own Mastodon starter kit. Pick a language, find people posting in it and choose who to follow.',
  },
  loadComponent: () => import('./language-discovery-page').then((m) => m.LanguageDiscoveryPage),
}));
