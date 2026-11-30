import { Component, ChangeDetectionStrategy } from '@angular/core';
import { bootstrapApplication, BootstrapContext } from '@angular/platform-browser';
import { provideRouter, Route, RouterOutlet, TitleStrategy } from '@angular/router';
import { provideServerRendering, RenderMode, withRoutes } from '@angular/ssr';
import { PageTitleStrategy } from './app/shell/a11y/page-title-strategy';
import { CreateAccount } from './app/public-pages/create-account/create-account';
import { CreateBlueskyAccount } from './app/public-pages/create-account/create-bluesky-account';
import {
  CREATE_ACCOUNT_DESCRIPTION,
  CREATE_BLUESKY_ACCOUNT_DESCRIPTION,
} from './app/public-pages/create-account/create-account-meta';
import { Features } from './app/public-pages/features/features';
import {
  ABOUT_DESCRIPTION,
  APP_STRUCTURED_DATA,
  LEGAL_DESCRIPTION,
  FEATURES_DESCRIPTION,
  FUNDING_DESCRIPTION,
  TOOLS_DESCRIPTION,
  TOOLS_INDEX_ALTERNATES,
  hasSharedToolsIndex,
  ToolsIndexLanguage,
  TOOL_TITLE_LEADS,
} from './app/public-pages/seo';
import TOOLS_INDEXES from './app/public-pages/tools/tools-index-metadata.json';
import { Type } from '@angular/core';
import {
  FocusedTool,
  languageFolder,
  toolAlternates,
  toolComponentName,
  toolLanguage,
} from './app/public-pages/focused-tools';
import { FOCUSED_TOOLS } from './app/public-pages/focused-tools-all';
import { toolsResolver } from './app/public-pages/tool-copy';
import * as anonymousOnMastodonPage from './app/accounts/anonymous-on-mastodon/anonymous-on-mastodon';
import * as crosspostPage from './app/publishing/crosspost/crosspost';
import * as networkSearchPage from './app/discovery/network-search/network-search';
import * as downloadMastodonImagesPage from './app/reading/download-mastodon-images/download-mastodon-images';
import * as mastodonSimilarHashtagsPage from './app/discovery/mastodon-similar-hashtags/mastodon-similar-hashtags';
import * as languageLandingPage from './app/public-pages/language-landing/language-landing';
import * as exportMastodonBookmarksPage from './app/reading/export-mastodon-bookmarks/export-mastodon-bookmarks';
import * as mastodonContentWarningsPage from './app/moderation/mastodon-content-warnings/mastodon-content-warnings';
import * as mastodonHandleGeneratorPage from './app/accounts/mastodon-handle-generator/mastodon-handle-generator';
import * as mastodonMuteBlockAmnestyPage from './app/moderation/mastodon-mute-block-amnesty/mastodon-mute-block-amnesty';
import * as findContactsOnMastodonPage from './app/discovery/find-contacts-on-mastodon/find-contacts-on-mastodon';
import * as mastodonFriendsRssFeedsPage from './app/reading/mastodon-friends-rss-feeds/mastodon-friends-rss-feeds';
import * as friendBridgePage from './app/discovery/friend-bridge/friend-bridge';
import * as turnOffBoostsMastodonPage from './app/feeds/turn-off-boosts-mastodon/turn-off-boosts-mastodon';
import * as githubToMastodonPage from './app/publishing/github-to-mastodon/github-to-mastodon';
import * as mastodonAnalyticsPage from './app/accounts/mastodon-analytics/mastodon-analytics';
import * as findInteractionsPage from './app/discovery/find-interactions/find-interactions';
import * as twitterArchiveToolsPage from './app/discovery/twitter-archive-tools/twitter-archive-tools';
import * as scheduleMastodonPostsPage from './app/publishing/schedule-mastodon-posts/schedule-mastodon-posts';
import * as twitterToMastodonPage from './app/discovery/twitter-to-mastodon/twitter-to-mastodon';
import { PublicArticle, PublicArticleKind } from './app/public-pages/features/public-article';
import * as toolsIndexPage from './app/public-pages/tools/tools-index';
import { ToolsIndex } from './app/public-pages/tools/tools-index';
import { audienceRoutes } from './app/public-pages/features/audience-routes';
import { podcastRoutes } from './app/public-pages/podcasts/podcast-routes';
import { youtuberRoutes } from './app/public-pages/youtubers/youtuber-routes';
import { feedBuilderRoutes } from './app/feeds/feed-builder/feed-builder-routes';
import { languageDiscoveryRoutes } from './app/public-pages/language-discovery/language-discovery-routes';
import { providePublicPageUrls } from './app/public-pages/public-page-urls';
import { provideI18n } from './app/i18n/i18n.config';
import { ServerTranslocoLoader } from './app/i18n/i18n.server';

// Only public content executes at build time. The browser still bootstraps the
// normal client, including its existing root dispatcher. No account data or
// remote instance is needed to produce these pages; hydration is not enabled.
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '<router-outlet />',
})
class PublicRoot {}

// Angular's server route map requires a matching router entry for CSR paths.
// This empty server-only placeholder is never prerendered; the browser uses
// the real EntryPage and its existing preview dispatcher.
@Component({
  selector: 'app-client-entry',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '',
})
class ClientEntry {}

// Titles match the public browser routes in app.routes.ts. The SEO build keeps
// these documents stable; the full app views have separate /app/ routes.
const articles: { path: PublicArticleKind; title: string; description: string }[] = [
  { path: 'about', title: 'Why this bird exists', description: ABOUT_DESCRIPTION },
  { path: 'funding', title: 'How the lights stay on', description: FUNDING_DESCRIPTION },
  { path: 'legal', title: 'The project in plain terms', description: LEGAL_DESCRIPTION },
];

// The focused mini-apps' public pages (focused-tools.json; focusedAppRoutes in
// app.routes.ts). Their interactive parts are deferred and signed-in only, so
// only copy renders. A tool missing here is never prerendered, which fails
// check-seo-build.mjs.
const toolModules: Record<string, { module: unknown; component: string; oneForAll?: true }> = {
  'twitter-to-mastodon': { module: twitterToMastodonPage, component: 'TwitterToMastodon' },
  crosspost: { module: crosspostPage, component: 'Crosspost' },
  'mastodon-analytics': { module: mastodonAnalyticsPage, component: 'MastodonAnalytics' },
  'find-interactions': {
    module: findInteractionsPage,
    component: 'FindInteractions',
    oneForAll: true,
  },
  'twitter-archive-tools': {
    module: twitterArchiveToolsPage,
    component: 'TwitterArchiveTools',
    oneForAll: true,
  },
  'github-to-mastodon': { module: githubToMastodonPage, component: 'GithubToMastodon' },
  'schedule-mastodon-posts': {
    module: scheduleMastodonPostsPage,
    component: 'ScheduleMastodonPosts',
  },
  'bluesky-to-mastodon': { module: friendBridgePage, component: 'FriendBridge' },
  'mastodon-to-bluesky': { module: friendBridgePage, component: 'FriendBridge' },
  'turn-off-boosts-mastodon': {
    module: turnOffBoostsMastodonPage,
    component: 'TurnOffBoostsMastodon',
  },
  'find-contacts-on-mastodon': {
    module: findContactsOnMastodonPage,
    component: 'FindContactsOnMastodon',
  },
  'mastodon-friends-rss-feeds': {
    module: mastodonFriendsRssFeedsPage,
    component: 'MastodonFriendsRssFeeds',
  },
  'mastodon-mute-block-amnesty': {
    module: mastodonMuteBlockAmnestyPage,
    component: 'MastodonMuteBlockAmnesty',
  },
  'how-to-be-anonymous-on-mastodon': {
    module: anonymousOnMastodonPage,
    component: 'AnonymousOnMastodon',
  },
  'mastodon-handle-generator': {
    module: mastodonHandleGeneratorPage,
    component: 'MastodonHandleGenerator',
  },
  'turn-off-content-warnings-mastodon': {
    module: mastodonContentWarningsPage,
    component: 'MastodonContentWarnings',
  },
  'export-mastodon-bookmarks': {
    module: exportMastodonBookmarksPage,
    component: 'ExportMastodonBookmarks',
  },
  'download-mastodon-images': {
    module: downloadMastodonImagesPage,
    component: 'DownloadMastodonImages',
    oneForAll: true,
  },
  'mastodon-similar-hashtags': {
    module: mastodonSimilarHashtagsPage,
    component: 'MastodonSimilarHashtags',
  },
  'mastodon-in-english': {
    module: languageLandingPage,
    component: 'LanguageLanding',
    oneForAll: true,
  },
  'learn-english-with-mastodon': {
    module: languageLandingPage,
    component: 'LanguageLanding',
    oneForAll: true,
  },
  'mastodon-search': { module: networkSearchPage, component: 'NetworkSearch' },
  'bluesky-search': { module: networkSearchPage, component: 'NetworkSearch' },
};

/** A tool page's component: the original's, or its language's subclass. */
function toolComponent(tool: FocusedTool): Type<unknown> {
  const original = FOCUSED_TOOLS.find((entry) => entry.id === (tool.translationOf ?? tool.id));
  const page = original && toolModules[original.path];
  if (!page) throw new Error(`No page module for ${tool.path}`);
  const components = page.module as Record<string, Type<unknown>>;
  const component =
    components[toolComponentName(page, toolLanguage(tool))] ??
    (tool.templateCopy ? components[page.component] : undefined);
  if (!component) throw new Error(`No ${toolLanguage(tool)} component for ${tool.path}`);
  return component;
}

const tools = FOCUSED_TOOLS.map((tool) => ({
  id: tool.id,
  path: tool.path,
  title: tool.title,
  description: tool.description,
  lang: toolLanguage(tool),
  alternates: toolAlternates(tool),
  component: toolComponent(tool),
  toolLanding: tool.translationOf ? tool : undefined,
}));

const publicRoutes: Route[] = [
  ...audienceRoutes,
  ...youtuberRoutes,
  ...podcastRoutes,
  ...feedBuilderRoutes,
  ...languageDiscoveryRoutes,
  { path: '', pathMatch: 'full', component: ClientEntry },
  {
    path: 'features',
    component: Features,
    title: 'A quieter way to read and write',
    data: {
      seoIndexable: true,
      seoKeywordTitle: 'Mastodon, Bluesky and RSS features',
      seoDescription: FEATURES_DESCRIPTION,
      seoStructuredData: APP_STRUCTURED_DATA,
    },
  },
  {
    path: 'tools',
    component: ToolsIndex,
    title: 'Small jobs, useful tools',
    data: {
      seoIndexable: true,
      seoKeywordTitle: 'Free Mastodon and Bluesky tools',
      seoImage: 'tools',
      seoDescription: TOOLS_DESCRIPTION,
      lang: 'en',
      seoAlternates: TOOLS_INDEX_ALTERNATES,
    },
  },
  ...(Object.keys(TOOLS_INDEXES) as ToolsIndexLanguage[]).map((lang): Route => ({
    path: languageFolder(lang),
    pathMatch: 'full',
    component: hasSharedToolsIndex(lang)
      ? toolsIndexPage.LocalizedToolsIndex
      : (toolsIndexPage as Record<string, Type<unknown>>)[
          toolComponentName({ component: 'ToolsIndex' }, lang)
        ],
    title: TOOLS_INDEXES[lang].title,
    data: {
      seoIndexable: true,
      seoTitleLead: TOOLS_INDEXES[lang].lead,
      seoKeywordTitle: TOOLS_INDEXES[lang].title,
      seoImage: 'tools',
      seoDescription: TOOLS_INDEXES[lang].description,
      lang,
      seoAlternates: TOOLS_INDEX_ALTERNATES,
    },
    resolve: { tools: toolsResolver(lang) },
  })),
  ...tools.map(({ id, path, title, description, lang, alternates, component, toolLanding }) => ({
    path,
    component,
    title,
    data: {
      seoIndexable: true,
      seoTitleLead: lang === 'en' ? TOOL_TITLE_LEADS[id] : undefined,
      seoKeywordTitle: lang === 'en' ? title : TOOLS_INDEXES[lang as ToolsIndexLanguage]?.title,
      seoImage: 'tools',
      seoDescription: description,
      toolLanding,
      lang,
      seoAlternates: alternates,
    },
  })),
  {
    path: 'create-mastodon-account',
    component: CreateAccount,
    title: 'Create a Mastodon account',
    data: {
      seoIndexable: true,
      seoKeywordTitle: 'How to create a Mastodon account',
      seoDescription: CREATE_ACCOUNT_DESCRIPTION,
    },
  },
  {
    path: 'create-bluesky-account',
    component: CreateBlueskyAccount,
    title: 'Create a Bluesky account',
    data: {
      seoIndexable: true,
      seoKeywordTitle: 'How to create a Bluesky account',
      seoDescription: CREATE_BLUESKY_ACCOUNT_DESCRIPTION,
    },
  },
  ...articles.map(({ path, title, description }) => ({
    path,
    component: PublicArticle,
    title,
    data: {
      article: path,
      seoIndexable: true,
      seoKeywordTitle: `${path === 'about' ? 'About the Mastodon and Bluesky app' : path === 'funding' ? 'Open source app funding' : 'Mawkingbird legal information'}`,
      seoDescription: description,
    },
  })),
];

export default (context: BootstrapContext) =>
  bootstrapApplication(
    PublicRoot,
    {
      providers: [
        ...provideI18n(ServerTranslocoLoader),
        provideRouter(publicRoutes),
        providePublicPageUrls(publicRoutes),
        { provide: TitleStrategy, useClass: PageTitleStrategy },
        provideServerRendering(
          withRoutes([
            { path: '', renderMode: RenderMode.Client },
            { path: 'features', renderMode: RenderMode.Prerender },
            { path: 'tools', renderMode: RenderMode.Prerender },
            ...(Object.keys(TOOLS_INDEXES) as ToolsIndexLanguage[]).map((lang) => ({
              path: languageFolder(lang),
              renderMode: RenderMode.Prerender as const,
            })),
            ...articles.map(({ path }) => ({ path, renderMode: RenderMode.Prerender as const })),
            { path: 'create-mastodon-account', renderMode: RenderMode.Prerender },
            { path: 'create-bluesky-account', renderMode: RenderMode.Prerender },
            ...tools.map(({ path }) => ({ path, renderMode: RenderMode.Prerender as const })),
            ...feedBuilderRoutes.map((route) => ({
              path: route.path ?? '',
              renderMode: RenderMode.Prerender as const,
            })),
            ...languageDiscoveryRoutes.map((route) => ({
              path: route.path ?? '',
              renderMode: RenderMode.Prerender as const,
            })),
            ...podcastRoutes.map((route) => ({
              path: route.path ?? '',
              renderMode: RenderMode.Prerender as const,
            })),
            ...youtuberRoutes.map((route) => ({
              path: route.path ?? '',
              renderMode: RenderMode.Prerender as const,
            })),
            ...audienceRoutes.map((route) => ({
              path: route.path ?? '',
              renderMode: RenderMode.Prerender as const,
            })),
            { path: '**', renderMode: RenderMode.Client },
          ]),
        ),
      ],
    },
    context,
  );
