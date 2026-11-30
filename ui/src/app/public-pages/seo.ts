import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { RouterStateSnapshot } from '@angular/router';
import { languageDirection, PageLanguageState } from '../i18n/page-language';
import { languageFolder } from './focused-tools';
import type { PageAlternate } from './focused-tools';
import packedPaths from './tool-translations/paths.generated.json';
import type toolsIndexMetadata from './tools/tools-index-metadata.json';

export const SITE_ORIGIN = 'https://mawkingbird.com';
// Client first, a few headline features after. Google replaced the vaguer
// original with link text from the page. Keep in step with ui/src/index.html.
export const SITE_DESCRIPTION =
  'A free browser client for Mastodon and Bluesky: read your feeds and RSS in one place, post to both at once, and find your Twitter follows again.';
/** Front-page title tagline ("Mawkingbird — …"); matches the static <title> in index.html. */
export const FRONT_PAGE_TAGLINE = 'Mastodon, Bluesky & RSS reader';
/** Distinctive openings for the English focused tools; the registry title supplies the search phrase. */
export const TOOL_TITLE_LEADS: Record<string, string> = {
  'twitter-import': 'Bring your old follows along',
  'twitter-archive-tools': 'What to do with your Twitter archive',
  crosspost: 'One post, two conversations',
  'mastodon-analytics': 'See what resonates with your followers',
  'github-friends': 'Find the coders you already know',
  schedule: 'Write now, publish later',
  'bluesky-to-mastodon': 'Find familiar faces across networks',
  'mastodon-to-bluesky': 'Find familiar faces on Bluesky',
  'turn-off-boosts': 'Quiet the feed without unfollowing',
  'find-contacts': 'Reconnect with people in your phone',
  'friend-feeds': 'Follow the blogs behind the profiles',
  amnesty: 'Give muted accounts a fresh start',
  pseudonymity: 'Make room for a quieter identity',
  'handle-generator': 'Find a name that is still yours',
  'content-warnings': 'Choose how warnings appear',
  'export-bookmarks': 'Take your saved posts with you',
  'mastodon-search': 'Find the conversation you missed',
  'bluesky-search': 'Find posts beyond your feed',
  'download-media': 'Keep a copy of your pictures',
  'similar-hashtags': 'Discover the tags next door',
  'find-interactions': 'Trace a conversation between accounts',
  'language-en': 'Read English without the noise',
  'learn-english': 'Practice English in a living feed',
};
export const FEATURES_DESCRIPTION =
  'Explore Mawkingbird: Mastodon feeds, RSS and readable articles, bookmarks, writing and drafts, bulk actions and third-party integrations.';
export const ABOUT_DESCRIPTION =
  'Why Mawkingbird exists: a 2018-Twitter-style client for Mastodon, Bluesky and RSS with a finite feed, an honest algorithm, bookmarks and analytics.';
export const FUNDING_DESCRIPTION =
  'How Mawkingbird is funded and built: free and open source, who pays for hosting and connections, and what a paid option might add.';
export const TOOLS_DESCRIPTION =
  'Free single-purpose tools for Mastodon and Bluesky: pick a handle, find your Twitter, Bluesky and phone contacts, schedule posts, and tidy up your account.';
/**
 * Each translated tools index lives at its language folder. The route
 * languages are available at startup. Titles and descriptions load on demand.
 */
export type ToolsIndexLanguage = keyof typeof toolsIndexMetadata;
export const TOOLS_INDEX_LANGUAGES = packedPaths.indexes as ToolsIndexLanguage[];

export function hasSharedToolsIndex(lang: ToolsIndexLanguage): boolean {
  return packedPaths.sharedIndexes.includes(lang);
}

export function loadToolsIndexMetadata(lang: ToolsIndexLanguage) {
  return import('./tools/tools-index-metadata.json').then(({ default: metadata }) => metadata[lang]);
}

/** /tools and every language's index are one page in several languages. */
export const TOOLS_INDEX_ALTERNATES: PageAlternate[] = [
  { lang: 'en', path: 'tools' },
  ...TOOLS_INDEX_LANGUAGES.map((lang) => ({
    lang,
    path: languageFolder(lang),
  })),
];
export const LEGAL_DESCRIPTION =
  "About Mawkingbird and its legal pages: why the client exists, how it is funded, credits and privacy, and your server's rules and terms.";

/**
 * Link-preview cards (og:image), one per page family, all 1200×630 under
 * public/og/. A route picks one with `data: { seoImage: '<card>' }`; any other
 * route, utilities included, gets `default`. `invite` and `share` wait for
 * something that can answer invite and shared-post links with a 200 page (see
 * spec/opus_SEO.md); no route uses them yet. These are placeholders: the
 * hand-drawn set will replace the files at the same paths.
 */
export const SHARE_IMAGES = {
  default: 'Mawkingbird: Mastodon, Bluesky and RSS in one place',
  tools: 'Mawkingbird: free tools for Mastodon and Bluesky',
  communities: 'Mawkingbird: Mastodon communities by interest',
  follow: 'Mawkingbird: who to follow on Mastodon',
  audience: 'Mawkingbird: made for the way you read',
  help: 'Mawkingbird Help',
  news: 'Mawkingbird News',
  invite: 'You’re invited to Mastodon',
  share: 'Shared from Mawkingbird',
} as const;
export type ShareImage = keyof typeof SHARE_IMAGES;
export const shareImageUrl = (card: ShareImage): string => `${SITE_ORIGIN}/og/${card}.png`;

/**
 * schema.org description of the app itself, for the front page and /features/.
 * It names what kind of thing Mawkingbird is, so search engines need not guess.
 */
export const APP_STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Mawkingbird',
  url: `${SITE_ORIGIN}/`,
  description: SITE_DESCRIPTION,
  applicationCategory: 'SocialNetworkingApplication',
  operatingSystem: 'Any',
  browserRequirements: 'Requires JavaScript',
  image: `${SITE_ORIGIN}/mockingbird_hand.png`,
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
} as const;

/** One owner for metadata: navigation must never leave a previous page's tags behind. */
@Injectable({ providedIn: 'root' })
export class Seo {
  private readonly document = inject(DOCUMENT);
  private readonly meta = inject(Meta);
  private readonly pageLanguage = inject(PageLanguageState);

  update(snapshot: RouterStateSnapshot, title: string): void {
    let route = snapshot.root;
    let description = SITE_DESCRIPTION;
    let indexable = false;
    let canonicalPath: string | undefined;
    let structuredData: object | undefined;
    let lang: string | undefined;
    let alternates: PageAlternate[] = [];
    let image: ShareImage = 'default';
    while (route) {
      if (route.data['seoImage'] in SHARE_IMAGES) image = route.data['seoImage'];
      if (route.data['seoAlternates']) alternates = route.data['seoAlternates'];
      if (route.data['lang']) lang = route.data['lang'];
      if (route.data['seoStructuredData']) structuredData = route.data['seoStructuredData'];
      if (route.data['seoDescription']) description = route.data['seoDescription'];
      if (route.data['seoIndexable'] !== undefined) indexable = route.data['seoIndexable'];
      if (route.data['seoCanonicalPath']) canonicalPath = route.data['seoCanonicalPath'];
      if (!route.firstChild) break;
      route = route.firstChild;
    }
    // Canonicals never contain callback codes, shared-message content or account identifiers.
    const path = canonicalPath ?? snapshot.url.split(/[?#]/)[0];
    const canonical = indexable
      ? `${SITE_ORIGIN}${path === '/' ? '/' : path.replace(/\/$/, '') + '/'}`
      : `${SITE_ORIGIN}/`;
    const basePath = new URL(
      this.document.querySelector('base')?.getAttribute('href') ?? '/',
      SITE_ORIGIN,
    ).pathname;
    const preview = basePath.startsWith('/canary/') || basePath.startsWith('/test/');
    // A public page written in one language is that language for everyone; the
    // signed-in shell (not indexable) keeps the interface language.
    const pageLang = indexable ? (lang ?? null) : null;
    this.pageLanguage.lang.set(pageLang);
    if (pageLang) {
      this.document.documentElement.lang = pageLang;
      this.document.documentElement.dir = languageDirection(pageLang);
    }
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({
      name: 'robots',
      content: indexable && !preview ? 'index, follow' : 'noindex, follow',
    });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: canonical });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    this.meta.updateTag({ property: 'og:image', content: shareImageUrl(image) });
    this.meta.updateTag({ property: 'og:image:alt', content: SHARE_IMAGES[image] });
    this.meta.updateTag({ name: 'twitter:image', content: shareImageUrl(image) });
    this.meta.updateTag({ name: 'twitter:image:alt', content: SHARE_IMAGES[image] });
    let link = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (indexable && !preview) {
      if (!link) {
        link = this.document.createElement('link');
        link.rel = 'canonical';
        this.document.head.appendChild(link);
      }
      link.href = canonical;
    } else {
      link?.remove();
    }
    // Language versions of this page, each pointing at all the others and
    // itself, with English as the default for every other language.
    for (const old of this.document.head.querySelectorAll('link[rel="alternate"][hreflang]'))
      old.remove();
    if (indexable && !preview && alternates.length > 1) {
      const english = alternates.find((alternate) => alternate.lang === 'en');
      const links = [
        ...alternates.map(({ lang: hreflang, path: page }) => ({ hreflang, page })),
        ...(english ? [{ hreflang: 'x-default', page: english.path }] : []),
      ];
      for (const { hreflang, page } of links) {
        const alternate = this.document.createElement('link');
        alternate.rel = 'alternate';
        alternate.hreflang = hreflang;
        alternate.href = `${SITE_ORIGIN}/${page}/`;
        this.document.head.appendChild(alternate);
      }
    }
    // A JSON-LD data block is never executed, so script-src 'self' allows it.
    let data = this.document.querySelector<HTMLScriptElement>('script[type="application/ld+json"]');
    if (structuredData && indexable && !preview) {
      if (!data) {
        data = this.document.createElement('script');
        data.type = 'application/ld+json';
        this.document.head.appendChild(data);
      }
      // `<` escaped so text from kit data can never close the element.
      data.textContent = JSON.stringify(structuredData).replace(/</g, '\\u003c');
    } else {
      data?.remove();
    }
  }
}
