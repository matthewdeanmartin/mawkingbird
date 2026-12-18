import { inject, Type } from '@angular/core';
import { languageDiscoveryRoutes } from './public-pages/language-discovery/language-discovery-routes';
import { setupGuard } from './accounts/setup/setup.guard';
import { discoveryWindowGuard } from './wellness/discovery-guard';
import {
  CREATE_ACCOUNT_DESCRIPTION,
  CREATE_BLUESKY_ACCOUNT_DESCRIPTION,
} from './public-pages/create-account/create-account-meta';
import { NATIVE_PROFILES } from './platform/session/platform-login';
import {
  PLATFORM_LOCAL_AI,
  PLATFORM_NETWORK,
  PLATFORM_UPDATES,
} from './platform/http/platform-http';
import { CanActivateFn, CanMatchFn, ResolveFn, Route, Router, Routes } from '@angular/router';
import {
  authGuard,
  homeGuard,
  mastodonSignedInMatch,
  signedInMatch,
} from './platform/session/auth.guard';
import { adminGuard } from './admin/admin.guard';
import {
  anonymousChatGuard,
  anonymousCollectionGuard,
  anonymousUnavailableGuard,
} from './accounts/anonymous/anonymous-route.guard';
import { anonymousOnlyGuard } from './accounts/anonymous/anonymous-only.guard';
import { featureFlagGuard } from './platform/build/feature-flag.guard';
import { misskeyPrimaryMatch } from './connections/misskey/misskey-route.guard';
import { forumThreadGuard } from './forum/forum-thread.guard';
import {
  accountHandleLinkMatcher,
  foreignAddressMatcher,
  mastodonPostAnalyticsLinkMatcher,
  mastodonPostLinkMatcher,
} from './posts/copy-link/deep-links';
import { inviteAccessGuard } from './accounts/invites/invite-access.guard';
import {
  justMyServerUpdateCanDeactivate,
  justMyServerUpdateGuard,
} from './feeds/just-my-server.guard';
// Mock-only routes; file-replaced with an empty list in the Mocking Bird build.
import { mockOnlyChildren, mockOnlySettingsChildren } from './mock-routes';
import {
  ENGLISH_TOOLS,
  PageAlternate,
  TOOL_PAGES,
  ToolPage,
  ToolPageModule,
  languageFolder,
  toolAlternates,
  toolComponentName,
  toolLanguage,
} from './public-pages/focused-tools';
import {
  toolDescription,
  toolLanding,
  toolTitle,
  toolsResolver,
  withCopy,
} from './public-pages/tool-copy';
import { audienceRoutes } from './public-pages/features/audience-routes';
import { podcastRoutes } from './public-pages/podcasts/podcast-routes';
import { youtuberRoutes } from './public-pages/youtubers/youtuber-routes';
import {
  feedBuilderPreviewRoutes,
  feedBuilderRoutes,
  feedBuilderSignedInChildren,
} from './feeds/feed-builder/feed-builder-routes';
import { FEED_BUILDER_PAGES } from './feeds/feed-builder/feed-builder-registry';
import {
  ABOUT_DESCRIPTION,
  APP_STRUCTURED_DATA,
  LEGAL_DESCRIPTION,
  FRONT_PAGE_TAGLINE,
  FUNDING_DESCRIPTION,
  TOOLS_DESCRIPTION,
  TOOLS_INDEX_ALTERNATES,
  TOOLS_INDEX_LANGUAGES,
  ToolsIndexLanguage,
  TOOL_TITLE_LEADS,
  hasSharedToolsIndex,
  loadToolsIndexMetadata,
} from './public-pages/seo';

/**
 * The three routes of a focused mini-app.
 *
 * Signed in (`match`), the page runs in the shell, whose nav FOCUSED_APPS trims
 * to Home · tool · Invite, and gains an Invite tab. Everyone else gets the same
 * page standing alone and public — prerendered and indexed, so a search visitor
 * meets the tool before being asked to sign in — and the Invite tab sends them
 * back to it.
 */
/**
 * Whether the navigation in progress is a `/share` with something to post
 * (`title`, `text` or `url`), as opposed to Radio's Share music (`?playlist=` or
 * nothing). Both live at `/share`: the manifest's share_target, Unbird's links
 * and Radio's links all predate the clash, so neither may move.
 */
export function carriesSharedContent(): boolean {
  const params = inject(Router).currentNavigation()?.extractedUrl.queryParams ?? {};
  return ['title', 'text', 'url'].some((key) => {
    const value: unknown = params[key];
    return typeof value === 'string' && value.trim() !== '';
  });
}

function focusedAppRoutes(app: {
  path: string;
  /** A translated page's title and description resolve lazily (tool-copy.ts). */
  title: string | ResolveFn<string>;
  seoTitleLead?: string;
  seoKeywordTitle?: string;
  seoDescription: string | ResolveFn<string>;
  landing?: ReturnType<typeof toolLanding>;
  /** The language the page is written in (focused-tools.json `lang`). */
  lang: string;
  /** Its other language versions, for `hreflang`. */
  alternates: PageAlternate[];
  match: CanMatchFn;
  page: NonNullable<Route['loadComponent']>;
}): Routes {
  const landing = app.landing ? { toolLanding: app.landing } : {};
  return [
    {
      path: app.path,
      canMatch: [app.match],
      canActivateChild: [justMyServerUpdateGuard],
      canDeactivate: [justMyServerUpdateCanDeactivate],
      loadComponent: () => import('./shell/shell').then((m) => m.Shell),
      children: [
        {
          path: '',
          title: app.title,
          data: { inShell: true, lang: app.lang },
          resolve: landing,
          loadComponent: app.page,
        },
        {
          path: 'invite',
          title: 'Invite friends',
          loadComponent: () => import('./accounts/invites/invites').then((m) => m.Invites),
        },
      ],
    },
    {
      path: app.path,
      pathMatch: 'full',
      title: app.title,
      // Prerendered for search engines; see main.server.ts and docs/seo.md.
      data: {
        seoIndexable: true,
        seoTitleLead: app.seoTitleLead,
        seoKeywordTitle: app.seoKeywordTitle,
        seoImage: 'tools',
        ...(typeof app.seoDescription === 'string' ? { seoDescription: app.seoDescription } : {}),
        lang: app.lang,
        seoAlternates: app.alternates,
      },
      resolve: {
        ...landing,
        ...(typeof app.seoDescription === 'string' ? {} : { seoDescription: app.seoDescription }),
        ...(!app.seoKeywordTitle && TOOLS_INDEX_LANGUAGES.includes(app.lang as ToolsIndexLanguage)
          ? {
              seoKeywordTitle: () =>
                loadToolsIndexMetadata(app.lang as ToolsIndexLanguage).then((meta) => meta.title),
            }
          : {}),
      },
      loadComponent: app.page,
    },
    { path: `${app.path}/invite`, redirectTo: app.path },
  ];
}

/**
 * Each tool's page component, by its English path: the module to load and the
 * class in it. A translated page loads `<Class><Lang>` (`CrosspostFr`) from
 * the same module: the same logic with its own template. A `oneForAll` page
 * carries every language's copy in one class instead. Code rather than data
 * because each import must stay a literal for the bundler; the route spec
 * loads every page and fails on a missing class.
 */
export const TOOL_PAGE_MODULES: Record<string, ToolPageModule> = {
  'twitter-to-mastodon': {
    load: () => import('./discovery/twitter-to-mastodon/twitter-to-mastodon'),
    component: 'TwitterToMastodon',
  },
  'twitter-archive-tools': {
    load: () => import('./discovery/twitter-archive-tools/twitter-archive-tools'),
    component: 'TwitterArchiveTools',
    oneForAll: true,
  },
  crosspost: { load: () => import('./publishing/crosspost/crosspost'), component: 'Crosspost' },
  'mastodon-analytics': {
    load: () => import('./accounts/mastodon-analytics/mastodon-analytics'),
    component: 'MastodonAnalytics',
  },
  'find-interactions': {
    load: () => import('./discovery/find-interactions/find-interactions'),
    component: 'FindInteractions',
    oneForAll: true,
  },
  'github-to-mastodon': {
    load: () => import('./publishing/github-to-mastodon/github-to-mastodon'),
    component: 'GithubToMastodon',
  },
  'schedule-mastodon-posts': {
    load: () => import('./publishing/schedule-mastodon-posts/schedule-mastodon-posts'),
    component: 'ScheduleMastodonPosts',
  },
  'bluesky-to-mastodon': {
    load: () => import('./discovery/friend-bridge/friend-bridge'),
    component: 'FriendBridge',
  },
  'mastodon-to-bluesky': {
    load: () => import('./discovery/friend-bridge/friend-bridge'),
    component: 'FriendBridge',
  },
  'turn-off-boosts-mastodon': {
    load: () => import('./feeds/turn-off-boosts-mastodon/turn-off-boosts-mastodon'),
    component: 'TurnOffBoostsMastodon',
  },
  'find-contacts-on-mastodon': {
    load: () => import('./discovery/find-contacts-on-mastodon/find-contacts-on-mastodon'),
    component: 'FindContactsOnMastodon',
  },
  'mastodon-friends-rss-feeds': {
    load: () => import('./reading/mastodon-friends-rss-feeds/mastodon-friends-rss-feeds'),
    component: 'MastodonFriendsRssFeeds',
  },
  'mastodon-mute-block-amnesty': {
    load: () => import('./moderation/mastodon-mute-block-amnesty/mastodon-mute-block-amnesty'),
    component: 'MastodonMuteBlockAmnesty',
  },
  'how-to-be-anonymous-on-mastodon': {
    load: () => import('./accounts/anonymous-on-mastodon/anonymous-on-mastodon'),
    component: 'AnonymousOnMastodon',
  },
  'mastodon-handle-generator': {
    load: () => import('./accounts/mastodon-handle-generator/mastodon-handle-generator'),
    component: 'MastodonHandleGenerator',
  },
  'turn-off-content-warnings-mastodon': {
    load: () => import('./moderation/mastodon-content-warnings/mastodon-content-warnings'),
    component: 'MastodonContentWarnings',
  },
  'export-mastodon-bookmarks': {
    load: () => import('./reading/export-mastodon-bookmarks/export-mastodon-bookmarks'),
    component: 'ExportMastodonBookmarks',
  },
  'download-mastodon-images': {
    load: () => import('./reading/download-mastodon-images/download-mastodon-images'),
    component: 'DownloadMastodonImages',
    oneForAll: true,
  },
  'mastodon-similar-hashtags': {
    load: () => import('./discovery/mastodon-similar-hashtags/mastodon-similar-hashtags'),
    component: 'MastodonSimilarHashtags',
  },
  'mastodon-in-english': {
    load: () => import('./public-pages/language-landing/language-landing'),
    component: 'LanguageLanding',
    oneForAll: true,
  },
  'learn-english-with-mastodon': {
    load: () => import('./public-pages/language-landing/language-landing'),
    component: 'LanguageLanding',
    oneForAll: true,
  },
  'mastodon-search': {
    load: () => import('./discovery/network-search/network-search'),
    component: 'NetworkSearch',
  },
  'bluesky-search': {
    load: () => import('./discovery/network-search/network-search'),
    component: 'NetworkSearch',
  },
};

/** A tool route's lazy component: the original's, or its language's subclass. */
export function toolPageLoader(tool: ToolPage): NonNullable<Route['loadComponent']> {
  const original = ENGLISH_TOOLS.find((entry) => entry.id === (tool.translationOf ?? tool.id));
  const page = original && TOOL_PAGE_MODULES[original.path];
  if (!page) throw new Error(`No page module for ${tool.path}`);
  const name = toolComponentName(page, toolLanguage(tool));
  return () =>
    page.load().then(async (module) => {
      const components = module as Record<string, Type<unknown>>;
      if (components[name]) return components[name];
      if ((await withCopy(tool)).templateCopy) return components[page.component];
      throw new Error(`No ${toolLanguage(tool)} component for ${tool.path}`);
    });
}

/** Sends /favourites to the Likes view of the bookmarks hub. */
const likesHubRedirect: CanActivateFn = () => inject(Router).parseUrl('/bookmarks?tab=likes');

export const routes: Routes = [
  ...audienceRoutes,
  // YouTubers on Mastodon: public kit pages per language (ops/engineering/seo.md).
  ...youtuberRoutes,
  // Podcasts on Mastodon: public pages by topic, likewise.
  ...podcastRoutes,
  // Topic starter-kit pages are mini-apps too (Home · Builder · Preview):
  // signed in to Mastodon, the trimmed shell; otherwise the public page and its
  // anonymous preview. The twin must come first, as for the focused tools.
  ...FEED_BUILDER_PAGES.map((entry): Route => ({
    path: entry.path,
    canMatch: [mastodonSignedInMatch],
    canActivateChild: [justMyServerUpdateGuard],
    canDeactivate: [justMyServerUpdateCanDeactivate],
    loadComponent: () => import('./shell/shell').then((m) => m.Shell),
    children: feedBuilderSignedInChildren(entry),
  })),
  ...feedBuilderRoutes,
  ...languageDiscoveryRoutes,
  ...feedBuilderPreviewRoutes,
  {
    path: 'og-preview',
    title: 'Mawkingbird share image previews',
    data: { seoIndexable: false },
    loadComponent: () => import('./public-pages/og-preview/og-preview').then((m) => m.OgPreview),
  },
  {
    path: 'features',
    title: 'A quieter way to read and write',
    data: {
      seoIndexable: true,
      seoKeywordTitle: 'Mastodon, Bluesky and RSS features',
      seoDescription:
        'Explore Mawkingbird: Mastodon feeds, RSS and readable articles, bookmarks, writing and drafts, bulk actions and third-party integrations.',
      seoStructuredData: APP_STRUCTURED_DATA,
    },
    loadComponent: () => import('./public-pages/features/features').then((m) => m.Features),
  },
  // Every tool page, from focused-tools.json. Public and prerendered, like /features.
  {
    path: 'tools',
    title: 'Small jobs, useful tools',
    data: {
      seoIndexable: true,
      seoKeywordTitle: 'Free Mastodon and Bluesky tools',
      seoImage: 'tools',
      seoDescription: TOOLS_DESCRIPTION,
      lang: 'en',
      seoAlternates: TOOLS_INDEX_ALTERNATES,
    },
    loadComponent: () => import('./public-pages/tools/tools-index').then((m) => m.ToolsIndex),
  },
  // Each language's index, which is also its folder's own page (/de/, /fr/, …).
  ...TOOLS_INDEX_LANGUAGES.map((lang): Route => ({
    path: languageFolder(lang),
    pathMatch: 'full',
    title: () => loadToolsIndexMetadata(lang).then((meta) => meta.title),
    data: {
      seoIndexable: true,
      seoImage: 'tools',
      lang,
      seoAlternates: TOOLS_INDEX_ALTERNATES,
    },
    resolve: {
      tools: toolsResolver(lang),
      seoTitleLead: () => loadToolsIndexMetadata(lang).then((meta) => meta.lead),
      seoKeywordTitle: () => loadToolsIndexMetadata(lang).then((meta) => meta.title),
      seoDescription: () => loadToolsIndexMetadata(lang).then((meta) => meta.description),
    },
    loadComponent: () =>
      import('./public-pages/tools/tools-index').then(
        (m) =>
          hasSharedToolsIndex(lang)
            ? m.LocalizedToolsIndex
            : (m as Record<string, Type<unknown>>)[
                toolComponentName({ component: 'ToolsIndex' }, lang)
              ],
      ),
  })),
  // Recovery works before signing in, without changing the active account.
  {
    path: 'connection-help',
    title: 'Connection help',
    loadComponent: () =>
      import('./accounts/sign-in/connection-help/connection-help').then((m) => m.ConnectionHelp),
  },
  {
    path: 'connection-doctor',
    title: 'Network Doctor',
    loadComponent: () =>
      import('./settings/connections/doctor/connection-doctor-page').then(
        (m) => m.ConnectionDoctorPage,
      ),
  },
  // The front door is the existing app dispatcher. It sends a signed-in or
  // already-decided visitor to /home, and a first-time one into the seeded
  // preview — the app itself, with the login question as a modal on top.
  // Unguarded and matched `full`; the guarded shell keeps its own '' child below.
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./accounts/sign-in/entry/entry').then((m) => m.EntryPage),
    data: {
      seoIndexable: true,
      seoTagline: FRONT_PAGE_TAGLINE,
      seoStructuredData: APP_STRUCTURED_DATA,
    },
  },
  {
    path: 'anonymous',
    title: 'Browse anonymously',
    loadComponent: () =>
      import('./accounts/sign-in/anonymous-entry/anonymous-entry').then((m) => m.AnonymousEntry),
  },
  // `/login` is the two-door chooser AND the Mastodon OAuth callback address —
  // instances have `<base href>login` registered as the redirect_uri, so it
  // cannot move. The chooser forwards `?code=`/`?add=` to `/login/mastodon`.
  {
    path: 'login',
    pathMatch: 'full',
    title: 'Sign in',
    loadComponent: () =>
      import('./accounts/sign-in/login-chooser/login-chooser').then((m) => m.LoginChooser),
  },
  {
    path: 'login/mastodon',
    title: 'Sign in with Mastodon',
    loadComponent: () => import('./accounts/sign-in/login/login').then((m) => m.Login),
  },
  {
    path: 'login/bluesky',
    title: 'Sign in with Bluesky',
    loadComponent: () =>
      import('./accounts/sign-in/login-bluesky/login-bluesky').then((m) => m.LoginBluesky),
  },
  // Both halves of Misskey's MiAuth round trip: the server form, and the
  // `?session=` callback that MiAuth sends the reader back to.
  {
    path: 'login/misskey',
    title: 'Sign in with Misskey',
    canActivate: [featureFlagGuard],
    data: { featureFlag: 'misskey' },
    loadComponent: () =>
      import('./accounts/sign-in/login-misskey/login-misskey').then((m) => m.LoginMisskey),
  },
  {
    path: 'oauth/bluesky/callback',
    title: 'Connecting Bluesky',
    loadComponent: () =>
      import('./accounts/sign-in/bluesky-oauth-callback/bluesky-oauth-callback').then(
        (m) => m.BlueskyOAuthCallback,
      ),
  },
  // New-user landing: bookmark this, sign up on your instance, come back and sign in.
  // Full-page setup for a minutes-old Mastodon account, outside the shell so
  // nothing distracts from it. Each step is its own URL for page-view counts.
  {
    path: 'setup',
    title: 'Account setup',
    canActivate: [setupGuard],
    loadComponent: () => import('./accounts/setup/account-setup').then((m) => m.AccountSetup),
  },
  {
    path: 'setup/:step',
    title: 'Account setup',
    canActivate: [setupGuard],
    loadComponent: () => import('./accounts/setup/account-setup').then((m) => m.AccountSetup),
  },
  {
    path: 'welcome-back',
    title: 'Welcome back',
    loadComponent: () =>
      import('./accounts/sign-in/welcome-back/welcome-back').then((m) => m.WelcomeBack),
  },
  {
    path: 'explore',
    title: 'Explore',
    canActivate: [discoveryWindowGuard],
    loadComponent: () => import('./discovery/explore/explore').then((m) => m.Explore),
  },
  // Public recruiting tool in the normal three-column shell. Fresh visitors
  // enter Anonymous against ?server.example (mastodon.social by default).
  {
    path: 'invites',
    title: 'Invites',
    canActivate: [inviteAccessGuard],
    canActivateChild: [justMyServerUpdateGuard],
    canDeactivate: [justMyServerUpdateCanDeactivate],
    loadComponent: () => import('./shell/shell').then((m) => m.Shell),
    children: [
      {
        path: '',
        loadComponent: () => import('./accounts/invites/invites').then((m) => m.Invites),
      },
    ],
  },
  // Focused mini-apps: public entry pages for one task each, signed-in twins in
  // the trimmed shell. The list is focused-tools.json; see focusedAppRoutes.
  // German pages moved into /de/ on 2026-10-31, hours after first going live.
  { path: 'mastodon-bilder-herunterladen', redirectTo: 'de/mastodon-bilder-herunterladen' },
  { path: 'mastodon-auf-deutsch', redirectTo: 'de/mastodon-auf-deutsch' },
  {
    path: 'legal',
    title: 'The project in plain terms',
    data: {
      article: 'legal',
      seoIndexable: true,
      seoKeywordTitle: 'Mawkingbird legal information',
      seoDescription: LEGAL_DESCRIPTION,
    },
    loadComponent: () =>
      import('./public-pages/features/public-article').then((m) => m.PublicArticle),
  },
  {
    path: 'create-mastodon-account',
    title: 'Create a Mastodon account',
    data: {
      seoIndexable: true,
      seoKeywordTitle: 'How to create a Mastodon account',
      seoDescription: CREATE_ACCOUNT_DESCRIPTION,
    },
    loadComponent: () =>
      import('./public-pages/create-account/create-account').then((m) => m.CreateAccount),
  },
  {
    path: 'create-bluesky-account',
    title: 'Create a Bluesky account',
    data: {
      seoIndexable: true,
      seoKeywordTitle: 'How to create a Bluesky account',
      seoDescription: CREATE_BLUESKY_ACCOUNT_DESCRIPTION,
    },
    loadComponent: () =>
      import('./public-pages/create-account/create-bluesky-account').then(
        (m) => m.CreateBlueskyAccount,
      ),
  },
  {
    path: 'create-mastodon-account/go/:server',
    title: 'Create a Mastodon account',
    data: { seoIndexable: false },
    loadComponent: () =>
      import('./public-pages/create-account/create-account-go').then((m) => m.CreateAccountGo),
  },
  {
    path: 'about',
    title: 'Why this bird exists',
    data: {
      article: 'about',
      seoIndexable: true,
      seoKeywordTitle: 'About the Mastodon and Bluesky app',
      seoDescription: ABOUT_DESCRIPTION,
    },
    loadComponent: () =>
      import('./public-pages/features/public-article').then((m) => m.PublicArticle),
  },
  {
    path: 'funding',
    title: 'How the lights stay on',
    data: {
      article: 'funding',
      seoIndexable: true,
      seoKeywordTitle: 'Open source app funding',
      seoDescription: FUNDING_DESCRIPTION,
    },
    loadComponent: () =>
      import('./public-pages/features/public-article').then((m) => m.PublicArticle),
  },
  ...TOOL_PAGES.flatMap((tool) => {
    const english = ENGLISH_TOOLS.find((entry) => entry.id === tool.id);
    return focusedAppRoutes({
      path: tool.path,
      title: english?.title ?? toolTitle(tool),
      seoTitleLead: english && TOOL_TITLE_LEADS[english.id],
      seoKeywordTitle: english?.title,
      seoDescription: english?.description ?? toolDescription(tool),
      landing: tool.translationOf ? toolLanding(tool) : undefined,
      lang: toolLanguage(tool),
      alternates: toolAlternates(tool),
      match: tool.signIn === 'any' ? signedInMatch : mastodonSignedInMatch,
      page: toolPageLoader(tool),
    });
  }),
  // A message shared as a TinyURL short link. Un-guarded so a shared link opens
  // for anyone, signed in or not.
  {
    path: 'message/:id',
    title: 'Shared message',
    loadComponent: () => import('./publishing/message/message').then((m) => m.MessagePage),
  },
  {
    path: 'message',
    title: 'Shared message',
    loadComponent: () => import('./publishing/message/message').then((m) => m.MessagePage),
  },
  {
    path: 'integrations/dropbox/callback',
    title: 'Connecting Dropbox',
    loadComponent: () =>
      import('./connections/dropbox/dropbox-callback/dropbox-callback').then(
        (m) => m.DropboxCallback,
      ),
  },
  {
    path: 'integrations/blogger/callback',
    title: 'Connecting Blogger',
    loadComponent: () =>
      import('./connections/blogger/blogger-callback/blogger-callback').then(
        (m) => m.BloggerCallback,
      ),
  },
  {
    path: 'integrations/openrouter/callback',
    title: 'Connecting OpenRouter',
    loadComponent: () =>
      import('./connections/openrouter/openrouter-callback/openrouter-callback').then(
        (m) => m.OpenRouterCallback,
      ),
  },
  // The fail whale's way out: every saved account, outside the shell, so
  // nothing on the page asks the downed server for anything. The in-shell
  // twin is `switch-account` below.
  {
    path: 'choose-account',
    title: 'Switch account',
    loadComponent: () =>
      import('./accounts/sign-in/account-picker/account-picker').then((m) => m.AccountPicker),
  },
  {
    path: 'feedback',
    title: 'Feedback',
    loadComponent: () =>
      import('./shell/bug-report-dialog/feedback-page').then((m) => m.FeedbackPage),
  },
  {
    // Lite (low-bandwidth Sprint 6): a minimal shell around thin pages that
    // reuse the full app's status card, composer and API client. Not indexed
    // (no seoIndexable), so search engines keep the full-app addresses.
    path: 'm',
    canActivate: [authGuard],
    loadComponent: () => import('./lite/lite-shell').then((m) => m.LiteShell),
    loadChildren: () => import('./lite/lite.routes').then((m) => m.LITE_ROUTES),
  },
  {
    // `/panel?url=&title=`: Mawkingbird beside another page, for the Firefox
    // extension's sidebar (spec/firefox-extension.md). Outside the shell on
    // purpose: no navigation, just this page's posts and a composer.
    path: 'panel',
    canActivate: [authGuard],
    title: 'This page',
    loadComponent: () => import('./shell/page-panel/page-panel').then((m) => m.PagePanel),
  },
  {
    path: 'fail-whale',
    title: 'Something went wrong',
    loadComponent: () =>
      import('./shell/fail-whale-demo/fail-whale-demo').then((m) => m.FailWhaleDemo),
  },
  {
    path: '',
    canActivate: [authGuard],
    canActivateChild: [justMyServerUpdateGuard],
    canDeactivate: [justMyServerUpdateCanDeactivate],
    loadComponent: () => import('./shell/shell').then((m) => m.Shell),
    children: [
      // Unreachable via `/` now that the public front page claims that path with
      // `pathMatch: 'full'` — kept because it is what `redirectTo: ''` inside the
      // shell resolves against, and removing it would turn those into dead ends.
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      {
        path: 'home/profiles',
        title: 'Profiles',
        canMatch: [() => inject(NATIVE_PROFILES) !== null, mastodonSignedInMatch],
        loadComponent: () => import('./feeds/home/home-profiles').then((m) => m.HomeProfiles),
      },
      {
        path: 'home',
        title: 'Home',
        canActivate: [homeGuard],
        // The front door dispatches here, so crawlers must not lose its indexability.
        // The tagline titles the page during the first-run preview, which is
        // what a crawler sees; see PageTitleStrategy.
        data: { seoIndexable: true, seoCanonicalPath: '/', seoTagline: FRONT_PAGE_TAGLINE },
        loadComponent: () => import('./feeds/home/home').then((m) => m.Home),
      },
      {
        // Not `accounts`: `/accounts/:id` is a profile. This is the full-page
        // counterpart to the header account menu, for people with many accounts.
        path: 'switch-account',
        title: 'Switch account',
        loadComponent: () =>
          import('./accounts/sign-in/account-picker/account-picker').then((m) => m.AccountPicker),
      },
      // Find people you know on Bluesky by phone number (bsky.app does this in
      // its phone apps only); the page explains what is sent.
      {
        path: 'bluesky/find-contacts',
        title: 'Find people you know on Bluesky',
        loadComponent: () =>
          import('./discovery/bluesky-find-contacts/bluesky-find-contacts').then(
            (m) => m.BlueskyFindContacts,
          ),
      },
      // Bluesky's starter packs: open, follow from and make them. Distinct from
      // Mawkingbird's bundled Starter Kits, which have their own pages.
      {
        path: 'bluesky/starter-packs',
        title: 'Bluesky starter packs',
        loadComponent: () =>
          import('./discovery/bluesky-starter-packs/bluesky-starter-packs-page').then(
            (m) => m.BlueskyStarterPacksPage,
          ),
      },
      {
        path: 'bluesky/starter-packs/:actor/:rkey',
        title: 'Bluesky starter pack',
        loadComponent: () =>
          import('./discovery/bluesky-starter-packs/bluesky-starter-pack-page').then(
            (m) => m.BlueskyStarterPackPage,
          ),
      },
      {
        path: 'for-you',
        title: 'For you',
        canActivate: [discoveryWindowGuard],
        data: { blueskyDiscover: true },
        loadComponent: () =>
          import('./feeds/bluesky-feed/bluesky-feed').then((m) => m.BlueskyFeedPage),
      },
      {
        // Native only: Relationships filters this device's archive like a
        // client-side list. A browser would have to page hundreds of accounts
        // live to do the same, so web has no Relationships view at all.
        path: 'algo/people',
        title: 'Algo People',
        canMatch: [() => inject(NATIVE_PROFILES) !== null, mastodonSignedInMatch],
        loadComponent: () =>
          import('./feeds/algo/algo-people-native').then((m) => m.AlgoPeopleNative),
      },
      { path: 'algo/people', redirectTo: 'algo' },
      {
        // A bounded, finishable session over followed accounts (Wellness).
        path: 'algo/catch-up',
        title: 'Catch-up',
        loadComponent: () => import('./feeds/catch-up/catch-up').then((m) => m.CatchUp),
      },
      {
        path: 'algo',
        title: 'Algo',
        canActivate: [discoveryWindowGuard],
        loadComponent: () => import('./feeds/algo/algo').then((m) => m.Algo),
      },
      {
        path: 'public',
        title: 'Public timeline',
        canActivate: [discoveryWindowGuard],
        loadComponent: () =>
          import('./feeds/public-timeline/public-timeline').then((m) => m.PublicTimeline),
      },
      {
        // Wellness: where a closed discovery route lands; one tap opens it.
        path: 'discovery-closed',
        title: 'Discovery closed',
        loadComponent: () =>
          import('./wellness/discovery-closed/discovery-closed').then((m) => m.DiscoveryClosed),
      },
      {
        path: 'notifications',
        title: 'Inbox',
        canActivate: [anonymousUnavailableGuard],
        data: { anonymousFeature: 'Inbox' },
        loadComponent: () =>
          import('./feeds/notifications/notifications').then((m) => m.Notifications),
      },
      {
        path: 'conversations',
        title: 'Chat',
        canActivate: [anonymousChatGuard],
        data: { anonymousFeature: 'Chat' },
        loadComponent: () =>
          import('./publishing/conversations/conversations').then((m) => m.Conversations),
      },
      {
        path: 'settings',
        title: 'Settings',
        loadComponent: () => import('./settings/settings-shell').then((m) => m.SettingsShell),
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'profile' },
          {
            path: 'home-algo',
            title: 'Home and Algo',
            loadComponent: () =>
              import('./settings/home-algo/settings-home-algo').then((m) => m.SettingsHomeAlgo),
          },
          {
            path: 'profile',
            title: 'Profile',
            data: { preloadSettings: true },
            loadComponent: () =>
              import('./settings/profile/settings-profile').then((m) => m.SettingsProfile),
          },
          {
            path: 'server',
            title: 'Server',
            canActivate: [anonymousOnlyGuard],
            data: { preloadSettings: true },
            loadComponent: () =>
              import('./settings/server/settings-server').then((m) => m.SettingsServer),
          },
          {
            path: 'anonymous',
            title: 'Browse anonymously',
            pathMatch: 'full',
            redirectTo: 'server',
          },
          {
            path: 'blue',
            title: 'Bluesky',
            data: { preloadSettings: true },
            loadComponent: () =>
              import('./settings/blue/settings-blue').then((m) => m.SettingsBlue),
          },
          {
            // Sign-in lands here already authenticated: the account service
            // sets a cookie and redirects back, so there is no code to
            // exchange and no callback route. See `mawkingbird-session.ts`.
            path: 'mawkingbird-plus',
            title: 'Mawkingbird Plus',
            canActivate: [featureFlagGuard],
            data: { featureFlag: 'mawkingbird-plus', preloadSettings: true },
            loadComponent: () =>
              import('./settings/mawkingbird-plus/settings-mawkingbird-plus').then(
                (m) => m.SettingsMawkingbirdPlus,
              ),
          },
          {
            // Componentless parent: the catalog is the '' child and each
            // connector is a sibling, so a connector's page replaces the
            // catalog rather than nesting under it. Only the catalog is
            // preloaded — the point of the split is that you don't download
            // Bluesky's page to look at the list.
            path: 'connections',
            children: [
              {
                path: '',
                data: { preloadSettings: true },
                loadComponent: () =>
                  import('./settings/connections/settings-connections').then(
                    (m) => m.SettingsConnections,
                  ),
              },
              {
                path: 'github',
                title: 'GitHub',
                loadComponent: () =>
                  import('./settings/connections/github/connection-github').then(
                    (m) => m.ConnectionGitHub,
                  ),
              },
              {
                path: 'dropbox',
                title: 'Dropbox',
                loadComponent: () =>
                  import('./settings/connections/dropbox/connection-dropbox').then(
                    (m) => m.ConnectionDropbox,
                  ),
              },
              {
                path: 'raindrop',
                title: 'Raindrop',
                loadComponent: () =>
                  import('./settings/connections/raindrop/connection-raindrop').then(
                    (m) => m.ConnectionRaindrop,
                  ),
              },
              {
                path: 'openrouter',
                title: 'OpenRouter',
                loadComponent: () =>
                  import('./settings/connections/openrouter/connection-openrouter').then(
                    (m) => m.ConnectionOpenRouter,
                  ),
              },
              {
                // Native only: a model on this computer (parity item 1).
                path: 'local-ai',
                title: 'Local AI',
                canMatch: [() => inject(PLATFORM_LOCAL_AI) !== null],
                loadComponent: () =>
                  import('./settings/connections/local-ai/connection-local-ai').then(
                    (m) => m.ConnectionLocalAi,
                  ),
              },
              {
                path: 'mymemory',
                title: 'MyMemory',
                data: { translator: 'mymemory' },
                loadComponent: () =>
                  import('./settings/connections/free-translator/connection-free-translator').then(
                    (m) => m.ConnectionFreeTranslator,
                  ),
              },
              {
                path: 'apertium',
                title: 'Apertium',
                data: { translator: 'apertium' },
                loadComponent: () =>
                  import('./settings/connections/free-translator/connection-free-translator').then(
                    (m) => m.ConnectionFreeTranslator,
                  ),
              },
              {
                path: 'bluesky',
                title: 'Bluesky',
                loadComponent: () =>
                  import('./settings/connections/bluesky/connection-bluesky').then(
                    (m) => m.ConnectionBluesky,
                  ),
              },
              {
                path: 'mastodon',
                title: 'Mastodon',
                loadComponent: () =>
                  import('./settings/connections/mastodon/connection-mastodon').then(
                    (m) => m.ConnectionMastodon,
                  ),
              },
              {
                path: 'cors-proxy',
                title: 'CORS proxy',
                loadComponent: () =>
                  import('./settings/connections/cors-proxy/connection-cors-proxy').then(
                    (m) => m.ConnectionCorsProxy,
                  ),
              },
              {
                path: 'pastes',
                title: 'Paste services',
                loadComponent: () =>
                  import('./settings/connections/pastes/connection-pastes').then(
                    (m) => m.ConnectionPastes,
                  ),
              },
              {
                path: 'link-shortener',
                title: 'Link shortener',
                loadComponent: () =>
                  import('./settings/connections/link-shortener/connection-link-shortener').then(
                    (m) => m.ConnectionLinkShortener,
                  ),
              },
              {
                path: 'connectors',
                title: 'Connectors',
                loadComponent: () =>
                  import('./settings/connections/connector/connection-connector').then(
                    (m) => m.ConnectionConnector,
                  ),
              },
              {
                path: 'twitter',
                title: 'Twitter',
                loadComponent: () =>
                  import('./settings/connections/twitter/connection-twitter').then(
                    (m) => m.ConnectionTwitter,
                  ),
              },
              {
                path: 'mataroa',
                title: 'Mataroa',
                loadComponent: () =>
                  import('./settings/connections/mataroa/connection-mataroa').then(
                    (m) => m.ConnectionMataroa,
                  ),
              },
              {
                path: 'gist',
                title: 'GitHub Gist',
                loadComponent: () =>
                  import('./settings/connections/gist/connection-gist').then(
                    (m) => m.ConnectionGist,
                  ),
              },
              {
                path: 'blogger',
                title: 'Blogger',
                loadComponent: () =>
                  import('./settings/connections/blogger/connection-blogger').then(
                    (m) => m.ConnectionBlogger,
                  ),
              },
              {
                path: 'hugo',
                title: 'Hugo',
                loadComponent: () =>
                  import('./settings/connections/hugo/connection-hugo').then(
                    (m) => m.ConnectionHugo,
                  ),
              },
              {
                // Not a connector, but it belongs under the connections tree:
                // it answers "which of these is worth setting up on this
                // network?", which is a question about all of them at once.
                path: 'doctor',
                title: 'Connection doctor',
                loadComponent: () =>
                  import('./settings/connections/doctor/connection-doctor-page').then(
                    (m) => m.ConnectionDoctorPage,
                  ),
              },
            ],
          },
          {
            path: 'rss',
            title: 'RSS',
            data: { preloadSettings: true },
            loadComponent: () => import('./settings/rss/settings-rss').then((m) => m.SettingsRss),
          },
          {
            // Blog mode's rule for which posts are blog posts (spec/blog-mode.md).
            path: 'blog',
            title: 'Blog',
            loadComponent: () =>
              import('./settings/blog/settings-blog').then((m) => m.SettingsBlog),
          },
          {
            path: 'pseudonymity',
            title: 'Pseudonymity',
            canActivate: [anonymousUnavailableGuard],
            data: { anonymousFeature: 'Pseudonymity settings', preloadSettings: true },
            loadComponent: () =>
              import('./settings/pseudonymity/settings-pseudonymity').then(
                (m) => m.SettingsPseudonymity,
              ),
          },
          {
            // Native only: proxy settings for the Rust transport (parity item 5).
            path: 'network',
            title: 'Network',
            canMatch: [() => inject(PLATFORM_NETWORK) !== null],
            loadComponent: () =>
              import('./settings/network/settings-network').then((m) => m.SettingsNetwork),
          },
          {
            // Native only: version and "Check for updates" (parity item 3).
            path: 'about',
            title: 'About',
            canMatch: [() => inject(PLATFORM_UPDATES) !== null],
            loadComponent: () =>
              import('./settings/about/settings-about').then((m) => m.SettingsAbout),
          },
          {
            path: 'privacy',
            title: 'Privacy',
            canActivate: [anonymousUnavailableGuard],
            data: { anonymousFeature: 'Privacy settings', preloadSettings: true },
            loadComponent: () =>
              import('./settings/privacy/settings-privacy').then((m) => m.SettingsPrivacy),
          },
          {
            // Install as an app (PWA) and the Share-menu note. Works signed out.
            path: 'app',
            title: 'Install app',
            data: { preloadSettings: true },
            loadComponent: () => import('./settings/app/settings-app').then((m) => m.SettingsApp),
          },
          {
            path: 'appearance',
            title: 'Appearance',
            data: { preloadSettings: true },
            loadComponent: () =>
              import('./settings/appearance/settings-appearance').then((m) => m.SettingsAppearance),
          },
          {
            // What the app counts, shows and invites. Client prefs only, so it
            // works signed out. See spec/sprint/wellness-2026-11.md.
            path: 'wellness',
            title: 'Wellness',
            data: { preloadSettings: true },
            loadComponent: () =>
              import('./settings/wellness/settings-wellness').then((m) => m.SettingsWellness),
          },
          {
            path: 'storage',
            title: 'Storage',
            data: { preloadSettings: true },
            loadComponent: () =>
              import('./settings/storage/settings-storage').then((m) => m.SettingsStorage),
          },
          {
            // 'spotlight', not 'ads': the rail's markup already dodges `ad-*`
            // class names because blockers hide them (right-rail.spec pins it),
            // and a deep-linked path containing /ads is the same hazard one
            // layer out. The page is titled "Endorsements" where it counts.
            path: 'spotlight',
            title: 'Spotlight',
            data: { preloadSettings: true },
            loadComponent: () =>
              import('./settings/spotlight/settings-spotlight').then((m) => m.SettingsSpotlight),
          },
          {
            // Account-level cleanup of saved credentials and their local data —
            // the coarse counterpart to the key-by-key 'storage' page above.
            path: 'accounts',
            title: 'Accounts',
            data: { preloadSettings: true },
            loadComponent: () =>
              import('./settings/accounts/settings-accounts').then((m) => m.SettingsAccounts),
          },
          {
            // The old "Posting defaults" page. Its rows now live on both
            // Writing and Privacy; Privacy is the closer match for a bookmark
            // saved when the page was called "Posting & Privacy".
            path: 'posting',
            title: 'Posting',
            pathMatch: 'full',
            redirectTo: 'privacy',
          },
          {
            // Anonymous-capable: a note can be a browser-local draft, so the
            // whole feature works without a server identity.
            path: 'writing',
            title: 'Writing',
            data: { preloadSettings: true },
            loadComponent: () =>
              import('./settings/writing/settings-writing').then((m) => m.SettingsWriting),
          },
          {
            path: 'follows',
            title: 'Follows',
            canActivate: [anonymousUnavailableGuard],
            data: { anonymousFeature: 'Follow request approval', preloadSettings: true },
            loadComponent: () =>
              import('./settings/follows/settings-follows').then((m) => m.SettingsFollows),
          },
          {
            // Bluesky's own moderation; works with a Bluesky connector under any
            // account, Anonymous included, so it has no anonymous guard.
            path: 'bluesky-moderation',
            title: 'Bluesky moderation',
            data: { preloadSettings: true },
            loadComponent: () =>
              import('./settings/bluesky-moderation/settings-bluesky-moderation').then(
                (m) => m.SettingsBlueskyModeration,
              ),
          },
          {
            // Bluesky's account-level reading and posting preferences; like
            // moderation, it works for a Bluesky connector under any account.
            path: 'bluesky-preferences',
            title: 'Bluesky preferences',
            data: { preloadSettings: true },
            loadComponent: () =>
              import('./settings/bluesky-preferences/settings-bluesky-preferences').then(
                (m) => m.SettingsBlueskyPreferences,
              ),
          },
          {
            path: 'moderation',
            title: 'Moderation',
            canActivate: [anonymousUnavailableGuard],
            data: {
              anonymousFeature: 'Muted and blocked accounts',
              kind: 'mutes',
              preloadSettings: true,
            },
            loadComponent: () =>
              import('./settings/account-list/settings-account-list').then(
                (m) => m.SettingsAccountList,
              ),
          },
          {
            // No anonymous guard, unlike 'moderation' above: trusted accounts
            // and the two CW/sensitive switches are entirely client-side, so
            // they work while browsing anonymously.
            path: 'content',
            title: 'Trust: CW/Sensitive',
            data: { preloadSettings: true },
            loadComponent: () =>
              import('./settings/content/settings-content').then((m) => m.SettingsContent),
          },
          {
            path: 'notification-preferences',
            title: 'Notifications',
            data: { preloadSettings: true },
            loadComponent: () =>
              import('./settings/notifications/settings-notification-preferences').then(
                (m) => m.SettingsNotificationPreferences,
              ),
          },
          {
            // Legacy deep links keep their selected list while the sidebar now
            // exposes a single combined destination.
            path: 'mutes',
            title: 'Mutes',
            canActivate: [anonymousUnavailableGuard],
            data: { anonymousFeature: 'Muted accounts', kind: 'mutes' },
            loadComponent: () =>
              import('./settings/account-list/settings-account-list').then(
                (m) => m.SettingsAccountList,
              ),
          },
          {
            path: 'blocks',
            title: 'Blocks',
            canActivate: [anonymousUnavailableGuard],
            data: { anonymousFeature: 'Blocked accounts', kind: 'blocks', preloadSettings: true },
            loadComponent: () =>
              import('./settings/account-list/settings-account-list').then(
                (m) => m.SettingsAccountList,
              ),
          },
          {
            // Whole-account operations (retweets for every follow, mute/block
            // amnesty). Server-backed throughout, so Anonymous can't use it.
            path: 'bulk-actions',
            title: 'Bulk moderation',
            canActivate: [anonymousUnavailableGuard],
            data: { anonymousFeature: 'Bulk actions', preloadSettings: true },
            loadComponent: () =>
              import('./settings/bulk-actions/settings-bulk-actions').then(
                (m) => m.SettingsBulkActions,
              ),
          },
          {
            path: 'filters',
            title: 'Filters',
            canActivate: [anonymousUnavailableGuard],
            data: { anonymousFeature: 'Content filters', preloadSettings: true },
            loadComponent: () =>
              import('./settings/filters/settings-filters').then((m) => m.SettingsFilters),
          },
          {
            path: 'filters/new',
            title: 'New filter',
            canActivate: [anonymousUnavailableGuard],
            data: { anonymousFeature: 'Content filters', preloadSettings: true },
            loadComponent: () =>
              import('./settings/filters/settings-filter-edit').then((m) => m.SettingsFilterEdit),
          },
          {
            path: 'filters/:id',
            title: 'Edit filter',
            canActivate: [anonymousUnavailableGuard],
            data: { anonymousFeature: 'Content filters', preloadSettings: true },
            loadComponent: () =>
              import('./settings/filters/settings-filter-edit').then((m) => m.SettingsFilterEdit),
          },
          {
            // Reachable while anonymous, unlike its neighbours.
            //
            // This page is several tools, and only some of them need an account
            // on a server. Finding your contacts does not: account search works
            // anonymously (see `Api.search`, which drops `resolve` against a
            // search server by design) and anonymous follows are stored in this
            // browser. Guarding the whole route put the one tool that helps a
            // brand-new visitor build a timeline behind the sign-in they have
            // just declined — the exact population it exists for.
            //
            // The sections that genuinely need credentials hide themselves; see
            // `isAnonymous` in the template.
            path: 'import-export',
            title: 'Import and export',
            data: { preloadSettings: true },
            loadComponent: () =>
              import('./settings/import-export/settings-import-export').then(
                (m) => m.SettingsImportExport,
              ),
          },
          {
            path: 'config',
            title: 'Config',
            data: { preloadSettings: true },
            loadComponent: () =>
              import('./settings/config/settings-config').then((m) => m.SettingsConfig),
          },
          {
            path: 'i18n',
            title: 'Languages',
            data: { preloadSettings: true },
            loadComponent: () =>
              import('./settings/i18n/settings-i18n').then((m) => m.SettingsI18n),
          },
          {
            path: 'feature-flags',
            title: 'Feature flags',
            data: { featureFlagSettings: true, preloadSettings: true },
            loadComponent: () =>
              import('./settings/feature-flags/settings-feature-flags').then(
                (m) => m.SettingsFeatureFlags,
              ),
          },
          ...mockOnlySettingsChildren,
        ],
      },
      ...mockOnlyChildren,
      {
        path: 'offsite-directories',
        title: 'Offsite directories',
        loadComponent: () =>
          import('./discovery/offsite-directories/offsite-directories').then(
            (m) => m.OffsiteDirectories,
          ),
      },
      // Was `/find-people`, which promised the same thing as the Find Friends hub
      // and split the "who to follow" links between them. Redirected rather than
      // dropped: the old path is linked from released builds and bookmarks.
      { path: 'find-people', redirectTo: 'offsite-directories', pathMatch: 'full' },
      // The server's opt-in profile directory. Public endpoint, so no auth guard:
      // browsing strangers is exactly what an anonymous visitor is here to do.
      {
        path: 'directory',
        title: 'Directory',
        loadComponent: () => import('./discovery/directory/directory').then((m) => m.Directory),
      },
      // Both corpora — our starter kits and snapshots of other people's real
      // collections — now list together on one page. The distinction is real but
      // it is *ours*, and it was being asked of a newcomer before they had seen
      // a single face. The route is kept rather than removed so every link that
      // ever pointed here still works.
      { path: 'bundled-collections', redirectTo: 'bundled-starter-kits', pathMatch: 'full' },
      {
        path: 'bundled-starter-kits',
        title: 'People to follow',
        loadComponent: () =>
          import('./discovery/bundled-starter-kits/bundled-starter-kits').then(
            (m) => m.BundledStarterKits,
          ),
      },
      // `/starter-kits` held both kinds at once, then briefly meant one of two
      // pages. It means the merged page again — which is what it originally was.
      { path: 'starter-kits', redirectTo: 'bundled-starter-kits', pathMatch: 'full' },
      // Feeds hub: lists, saved searches, server feeds, collections and tags in
      // one page. `/feeds/lists` and `/feeds/tags` are filtered views of the same
      // component (see Feeds.only). These literal segments MUST precede the
      // `feeds/:feed` server-feed route below so they aren't swallowed by it.
      {
        path: 'feeds',
        title: 'Feeds',
        loadComponent: () => import('./feeds/lists/lists').then((m) => m.Lists),
      },
      {
        path: 'feeds/servers',
        title: 'Other Servers',
        loadComponent: () =>
          import('./feeds/other-servers/other-servers').then((m) => m.OtherServersPage),
      },
      {
        path: 'feeds/servers/:server',
        title: 'Server feeds',
        loadComponent: () =>
          import('./feeds/other-servers/other-servers').then((m) => m.OtherServersPage),
      },
      {
        path: 'feeds/servers/:server/:feed',
        title: 'Server feed',
        canActivate: [discoveryWindowGuard],
        loadComponent: () => import('./feeds/server-feed/server-feed').then((m) => m.ServerFeed),
      },
      {
        path: 'feeds/lists',
        title: 'Lists',
        data: { only: 'lists' },
        loadComponent: () => import('./feeds/lists/lists').then((m) => m.Lists),
      },
      {
        path: 'feeds/tags',
        title: 'Tags',
        data: { only: 'tags' },
        loadComponent: () => import('./feeds/lists/lists').then((m) => m.Lists),
      },
      // One saved Bluesky feed or list. `:ref` is `<kind>:<at-uri>`; it sits
      // above `feeds/:feed` for the same reason the two literals above do.
      {
        path: 'feeds/bluesky/:ref',
        title: 'Bluesky feed',
        loadComponent: () =>
          import('./feeds/bluesky-feed/bluesky-feed').then((m) => m.BlueskyFeedPage),
      },
      // Back-compat: the old top-level Lists/Tags entries now live under Feeds.
      { path: 'lists', pathMatch: 'full', redirectTo: 'feeds/lists' },
      { path: 'tags', pathMatch: 'full', redirectTo: 'feeds/tags' },
      // The RSS *reading* surface — distinct from /settings/rss, which is feed
      // management (add/remove, OPML, proxy). Primary nav, not a Feeds section:
      // RSS has its own read/unread and headline/article postures that don't
      // fit the Feeds hub's list-of-lists model. See sprint/rss-0-overview.md.
      {
        // `/rss/add?url=<site or feed>`: a link that offers a subscription (the
        // Firefox extension's "Subscribe", spec/firefox-extension.md W-2). Opens
        // the RSS page's Paste a link with it filled in; nothing is subscribed
        // until the reader presses the button.
        path: 'rss/add',
        redirectTo: ({ queryParams }) => {
          const url = typeof queryParams['url'] === 'string' ? queryParams['url'] : '';
          return inject(Router).createUrlTree(['/rss'], {
            queryParams: url.trim() ? { add: url.trim() } : {},
          });
        },
      },
      {
        path: 'rss',
        title: 'RSS',
        loadComponent: () => import('./reading/rss/rss-page').then((m) => m.RssPage),
      },
      {
        path: 'radio',
        title: 'Radio',
        loadComponent: () => import('./reading/radio/radio-page').then((m) => m.RadioPage),
      },
      {
        path: 'radio/settings',
        title: 'Radio settings',
        data: { view: 'settings' },
        loadComponent: () => import('./reading/radio/radio-page').then((m) => m.RadioPage),
      },
      {
        path: 'radio/studio',
        title: 'Studio',
        loadComponent: () => import('./reading/radio/studio-page').then((m) => m.StudioPage),
      },
      // Radio is the verb "play": music is kept as Singles and Playlists, and
      // found from within them. See spec/sprint/radio-singles-2026-11.md.
      {
        path: 'singles',
        title: 'Saved singles',
        loadComponent: () => import('./reading/radio/singles-page').then((m) => m.SinglesPage),
      },
      {
        path: 'singles/find',
        title: 'Find singles',
        loadComponent: () =>
          import('./reading/radio/find-singles-page').then((m) => m.FindSinglesPage),
      },
      {
        path: 'singles/starter-kits',
        title: 'Podcast starter kits',
        loadComponent: () =>
          import('./reading/radio/podcast-kits-page').then((m) => m.PodcastKitsPage),
      },
      {
        path: 'playlists',
        title: 'Playlists',
        loadComponent: () => import('./reading/radio/playlists-page').then((m) => m.PlaylistsPage),
      },
      {
        path: 'playlists/find',
        title: 'Find playlists',
        data: { view: 'find' },
        loadComponent: () => import('./reading/radio/playlists-page').then((m) => m.PlaylistsPage),
      },
      {
        // Telling followers about someone else's music: a recording or a playlist.
        // Steps aside for a `/share` that carries title/text/url, which is the
        // share target below (system Share menu, Unbird, the Firefox extension).
        path: 'share',
        canMatch: [() => !carriesSharedContent()],
        title: 'Share music',
        loadComponent: () => import('./reading/radio/share-page').then((m) => m.SharePage),
      },
      {
        path: 'playlists/:id',
        title: 'Playlist',
        loadComponent: () => import('./reading/radio/playlist-page').then((m) => m.PlaylistPage),
      },
      {
        // Unbird: Twitter to Mastodon (spec/sprint/unbird-2026-11.md). Open to
        // Anonymous: the archive is read locally and searched publicly.
        path: 'unbird',
        title: 'Unbird',
        data: { unbirdTab: 'start' },
        loadComponent: () => import('./unbird/unbird-page').then((m) => m.UnbirdPage),
      },
      {
        path: 'unbird/people',
        title: 'Your Twitter people on Mastodon',
        data: { unbirdTab: 'people' },
        loadComponent: () => import('./unbird/unbird-page').then((m) => m.UnbirdPage),
      },
      {
        path: 'unbird/posts',
        title: 'Bring your tweets to Mastodon',
        data: { unbirdTab: 'posts' },
        loadComponent: () => import('./unbird/unbird-page').then((m) => m.UnbirdPage),
      },
      {
        path: 'unbird/profile',
        title: 'Your Mastodon profile, from Twitter',
        data: { unbirdTab: 'profile' },
        loadComponent: () => import('./unbird/unbird-page').then((m) => m.UnbirdPage),
      },
      {
        path: 'unbird/archive',
        title: 'Your Twitter archive',
        data: { unbirdTab: 'archive' },
        loadComponent: () => import('./unbird/unbird-page').then((m) => m.UnbirdPage),
      },
      {
        // Discussions found by a budgeted scan of one feed; the mode's tabs
        // are `?filter=`. See spec/forum.md.
        path: 'forum',
        title: 'Forum',
        canActivate: [anonymousUnavailableGuard],
        data: { anonymousFeature: 'Forum' },
        loadComponent: () => import('./forum/forum-page').then((m) => m.ForumPage),
      },
      {
        path: 'forum/d/:id',
        title: 'Discussion',
        canActivate: [anonymousUnavailableGuard],
        data: { anonymousFeature: 'Forum' },
        loadComponent: () =>
          import('./forum/forum-discussion-page').then((m) => m.ForumDiscussionPage),
      },
      {
        path: 'videos',
        title: 'Video feeds',
        loadComponent: () => import('./reading/videos/videos-page').then((m) => m.VideosPage),
      },
      {
        // Home's own timeline, held in its Video view: the merged feed, paging
        // and filters are Home's, so fediverse video is not a second timeline.
        // See spec/top_level_menu.md, Sprint 2.
        path: 'videos/fedi',
        title: 'Video posts',
        data: { videoOnly: true },
        loadComponent: () => import('./feeds/home/home').then((m) => m.Home),
      },
      {
        path: 'videos/search',
        title: 'Search video',
        loadComponent: () =>
          import('./reading/videos/video-search-page').then((m) => m.VideoSearchPage),
      },
      {
        // A hashtag finder for watch parties, which Mastodon has only as a
        // convention. Reached from the ... menu; see spec/top_level_menu.md.
        path: 'videos/parties',
        title: 'Watch parties',
        loadComponent: () =>
          import('./reading/videos/watch-parties-page').then((m) => m.WatchPartiesPage),
      },
      {
        // YouTubers on Mastodon: reviewed creator kits by language and
        // category, with the double subscribe. See spec/youtube-client.md, S5.
        path: 'videos/starters',
        title: 'YouTubers on Mastodon',
        loadComponent: () =>
          import('./reading/videos/youtuber-kits-page').then((m) => m.YoutuberKitsPage),
      },
      {
        // A YouTube channel: its uploads (RSS, open to everyone), the double
        // subscribe and its creator on Mastodon. See spec/youtube-client.md, S3.
        path: 'videos/channel/:channelId',
        title: 'Channel',
        loadComponent: () => import('./reading/videos/channel-page').then((m) => m.ChannelPage),
      },
      {
        path: 'videos/queue',
        title: 'Watch queue',
        loadComponent: () =>
          import('./reading/videos/watch-queue-page').then((m) => m.WatchQueuePage),
      },
      // A Misskey account searches its Misskey server (M3); everyone else
      // falls through to the shared search page below.
      {
        path: 'search',
        title: 'Search',
        canMatch: [misskeyPrimaryMatch],
        loadComponent: () =>
          import('./discovery/misskey-search/misskey-search').then((m) => m.MisskeySearch),
      },
      {
        path: 'search',
        title: 'Search',
        loadComponent: () => import('./discovery/search/search').then((m) => m.Search),
      },
      {
        // Likes is a view of the Likes, bookmarks & history page now. The old path
        // stays linkable (hotkey f, released builds); Anonymous still gets the
        // unavailable page first, since it has no likes to show.
        path: 'favourites',
        title: 'Likes',
        canActivate: [anonymousUnavailableGuard, likesHubRedirect],
        data: { anonymousFeature: 'Likes' },
        loadComponent: () => import('./reading/favourites/favourites').then((m) => m.Favourites),
      },
      {
        path: 'bookmarks',
        title: 'Bookmarks',
        loadComponent: () => import('./reading/bookmarks/bookmarks').then((m) => m.Bookmarks),
      },
      {
        path: 'analytics',
        title: 'Analytics',
        canActivate: [anonymousUnavailableGuard],
        data: { anonymousFeature: 'Analytics' },
        loadComponent: () => import('./accounts/analytics/analytics').then((m) => m.Analytics),
      },
      {
        // Deliberately not anonymous-guarded: the browser-local feed is the only one
        // that can report why it ended, so an anonymous reader is the primary user.
        path: 'feed-doctor',
        title: 'Feed doctor',
        loadComponent: () =>
          import('./feeds/feed-doctor/feed-doctor-page').then((m) => m.FeedDoctorPage),
      },
      {
        // The POSSE queue: interactions waiting to be recorded on the user's
        // own site. A page you act on, so it sits in the main routes rather
        // than under settings.
        path: 'posse',
        title: 'POSSE queue',
        loadComponent: () => import('./publishing/posse/posse-page').then((m) => m.PossePage),
      },
      {
        // "Is it me, or is it the server?" — the connection meter's history,
        // reached from the header chip that appears when the network is bad.
        path: 'connection',
        title: 'Connection',
        loadComponent: () =>
          import('./observability/connection/connection-page').then((m) => m.ConnectionPage),
      },
      {
        path: 'observability',
        title: 'Observability',
        loadComponent: () => import('./observability/observability').then((m) => m.Observability),
      },
      {
        // The dashboard's wide material, each on a page of its own.
        path: 'observability/api',
        title: 'API calls',
        data: { view: 'api' },
        loadComponent: () => import('./observability/observability').then((m) => m.Observability),
      },
      {
        path: 'observability/logs',
        title: 'Logs',
        data: { view: 'logs' },
        loadComponent: () => import('./observability/observability').then((m) => m.Observability),
      },
      {
        // Split out of Observability: an inventory of what is stored on this
        // device, where every destructive control on local data now lives.
        path: 'storage-diagnostics',
        title: 'Storage Diagnostics',
        loadComponent: () =>
          import('./observability/storage-diagnostics/storage-diagnostics').then(
            (m) => m.StorageDiagnostics,
          ),
      },
      // In-app project pages. Their public, prerendered counterparts have
      // separate top-level routes and stay stable on a fresh visit.
      {
        // About & legal: the project pages plus the server's own rules and terms.
        // Formerly `/blog` (it never held posts); not `/docs`, which the mock
        // backend's FastAPI serves as Swagger UI.
        path: 'app/legal',
        title: 'The project in plain terms',
        loadComponent: () => import('./public-pages/docs/docs').then((m) => m.Docs),
      },
      {
        // "Design" — the project story, as a virtual tweet in the centre column.
        path: 'app/about',
        title: 'Why this bird exists',
        loadComponent: () => import('./public-pages/about/about').then((m) => m.About),
      },
      {
        // "Funding" — who pays for what, also a virtual tweet. Its own route
        // rather than a tail section of Design, so it can be linked to.
        path: 'app/funding',
        title: 'How the lights stay on',
        loadComponent: () => import('./public-pages/funding/funding').then((m) => m.Funding),
      },
      {
        // "Plans" — the exhaustive free/signed-in/Plus reference. Deliberately
        // outside `/settings`, and reachable signed out: it is the page the
        // upgrade pitch links to for its numbers, and someone weighing whether
        // to sign up at all must be able to read it without an account.
        // Gated with the Plus tab it prices. The page quotes a yearly figure
        // and exists to sell the subscription, so wherever Plus cannot be
        // bought this must not be readable either — otherwise the flag hides
        // the checkout and leaves the price list standing.
        path: 'plans',
        title: 'Plans',
        canActivate: [featureFlagGuard],
        data: { featureFlag: 'mawkingbird-plus' },
        loadComponent: () => import('./public-pages/plans/plans').then((m) => m.Plans),
      },
      {
        // The server as a profile: its identity plus every announcement it has
        // posted, dismissed ones included. The banner above the timeline shows
        // what you have not seen; this is where the rest stay findable.
        path: 'server',
        title: 'This server',
        loadComponent: () =>
          import('./public-pages/server-announcements/server-announcements').then(
            (m) => m.ServerAnnouncements,
          ),
      },
      {
        path: 'server-rules',
        title: 'Server rules',
        loadComponent: () =>
          import('./public-pages/server-rules/server-rules').then((m) => m.ServerRules),
      },
      {
        // The home server's privacy policy and its published domain blocks: the
        // My Server page links to these the same way it links to the rules.
        path: 'server-privacy',
        title: 'Privacy policy',
        loadComponent: () =>
          import('./public-pages/server-privacy/server-privacy').then((m) => m.ServerPrivacy),
      },
      {
        path: 'server-moderated',
        title: 'Moderated servers',
        loadComponent: () =>
          import('./public-pages/server-moderated/server-moderated').then((m) => m.ServerModerated),
      },
      {
        path: 'terms',
        title: 'Terms',
        loadComponent: () => import('./public-pages/terms/terms').then((m) => m.Terms),
      },
      {
        path: 'credits',
        title: 'Credits',
        loadComponent: () => import('./public-pages/credits/credits').then((m) => m.Credits),
      },
      {
        // The web app manifest's share_target: another app's Share menu opens
        // this with title/text/url. It fills an unsent post and goes Home.
        path: 'share',
        title: 'Share',
        loadComponent: () => import('./shell/app-install/share-target').then((m) => m.ShareTarget),
      },
      {
        // Posts written offline, waiting to send (low-bandwidth Sprint 5).
        path: 'outbox',
        title: 'Outbox',
        loadComponent: () => import('./publishing/outbox/outbox-page').then((m) => m.OutboxPage),
      },
      {
        path: 'drafts',
        title: 'Drafts',
        loadComponent: () => import('./publishing/drafts/drafts-page').then((m) => m.DraftsPage),
      },
      {
        path: 'write',
        title: 'Write',
        canDeactivate: [(page: { canLeave: () => boolean | Promise<boolean> }) => page.canLeave()],
        canActivate: [featureFlagGuard],
        data: { featureFlag: 'write' },
        loadComponent: () => import('./publishing/write/write-page').then((m) => m.WritePage),
      },
      {
        path: 'pastes',
        title: 'Pastes',
        canActivate: [featureFlagGuard],
        data: { featureFlag: 'pastebin' },
        loadComponent: () => import('./publishing/pastes/pastes-page').then((m) => m.PastesPage),
      },
      {
        path: 'links',
        title: 'Links',
        canActivate: [featureFlagGuard],
        data: { featureFlag: 'links' },
        loadComponent: () => import('./publishing/links/links-page').then((m) => m.LinksPage),
      },
      {
        // Posts sharing one trending link: `/link?url=…`.
        path: 'link',
        title: 'Posts about a link',
        loadComponent: () =>
          import('./feeds/link-timeline/link-timeline').then((m) => m.LinkTimeline),
      },
      // Explore mode (spec/sprint/explore-2026-11.md): four tabs for crafting a
      // Home feed, each a page that also lives elsewhere. Under /explore/, so
      // the Wellness discovery window gates the whole mode. Bare /explore is
      // the signed-out trending landing, outside the shell, and unchanged.
      {
        path: 'explore/feed',
        title: 'Feed checkup',
        canActivate: [discoveryWindowGuard],
        data: { explore: true },
        loadComponent: () =>
          import('./feeds/feed-doctor/feed-doctor-page').then((m) => m.FeedDoctorPage),
      },
      {
        path: 'explore/kits',
        title: 'People to follow',
        canActivate: [discoveryWindowGuard],
        loadComponent: () =>
          import('./discovery/bundled-starter-kits/bundled-starter-kits').then(
            (m) => m.BundledStarterKits,
          ),
      },
      {
        path: 'explore/people',
        title: 'Find people',
        canMatch: [misskeyPrimaryMatch],
        canActivate: [discoveryWindowGuard],
        loadComponent: () =>
          import('./discovery/misskey-search/misskey-search').then((m) => m.MisskeySearch),
      },
      {
        path: 'explore/people',
        title: 'Find people',
        canActivate: [discoveryWindowGuard],
        data: { peopleOnly: true },
        loadComponent: () =>
          import('./discovery/explore-people/explore-people').then((m) => m.ExplorePeople),
      },
      {
        path: 'explore/tags',
        title: 'Hashtags',
        canActivate: [discoveryWindowGuard],
        // `only: 'tags'` filters the Feeds hub's sections the page embeds.
        data: { only: 'tags' },
        loadComponent: () =>
          import('./discovery/explore-tags/explore-tags').then((m) => m.ExploreTags),
      },
      {
        path: 'find-friends',
        title: 'Find friends',
        loadComponent: () =>
          import('./discovery/find-friends/find-friends').then((m) => m.FindFriends),
      },
      {
        path: 'lists/:id',
        title: 'List',
        loadComponent: () =>
          import('./feeds/list-timeline/list-timeline').then((m) => m.ListTimeline),
      },
      {
        // Client-side lists work signed out as well as signed in, so this route is
        // deliberately not behind the auth guard.
        path: 'client-lists/:id',
        title: 'List',
        loadComponent: () =>
          import('./feeds/client-list/client-list-page').then((m) => m.ClientListPage),
      },
      {
        // Tag timelines are readable anonymously, so bundles work in every session.
        path: 'tag-bundles/:id',
        title: 'Tag bundle',
        loadComponent: () =>
          import('./feeds/tag-bundle/tag-bundle-page').then((m) => m.TagBundlePage),
      },
      {
        path: 'feeds/:feed',
        title: 'Feed',
        loadComponent: () => import('./feeds/server-feed/server-feed').then((m) => m.ServerFeed),
      },
      {
        // The server's year-in-review ("Wrapstodon"). Needs a Mastodon account.
        path: 'annual-report',
        title: 'Annual report',
        canActivate: [anonymousUnavailableGuard],
        data: { anonymousFeature: 'Annual reports' },
        loadComponent: () =>
          import('./accounts/annual-report/annual-report').then((m) => m.AnnualReportPage),
      },
      {
        path: 'annual-report/:year',
        title: 'Annual report',
        canActivate: [anonymousUnavailableGuard],
        data: { anonymousFeature: 'Annual reports' },
        loadComponent: () =>
          import('./accounts/annual-report/annual-report').then((m) => m.AnnualReportPage),
      },
      {
        path: 'endorsed/:accountId',
        title: 'Endorsed accounts',
        loadComponent: () =>
          import('./discovery/endorsed-list/endorsed-list').then((m) => m.EndorsedList),
      },
      {
        path: 'collections/starter',
        title: 'Starter collections',
        loadComponent: () =>
          import('./discovery/starter-collection/starter-collection').then(
            (m) => m.StarterCollection,
          ),
      },
      // The hand-picked legacy kits were retired on 2026-11-26 (owner): links to
      // them, in old builds and the retired /follow/ pages, open the catalogue
      // pack or Feed Builder page on the same topic.
      {
        path: 'collections/starter/us-journalists',
        redirectTo: '/collections/starter/catalog-en-news-and-journalism',
        pathMatch: 'full',
      },
      {
        path: 'collections/starter/retro-computing',
        redirectTo: '/collections/starter/catalog-en-retro-computing',
        pathMatch: 'full',
      },
      {
        path: 'collections/starter/comics',
        redirectTo: '/collections/starter/catalog-en-comics',
        pathMatch: 'full',
      },
      {
        path: 'collections/starter/visual-arts',
        redirectTo: '/collections/starter/catalog-en-art-and-illustration',
        pathMatch: 'full',
      },
      {
        path: 'collections/starter/infosec',
        redirectTo: '/collections/starter/catalog-en-security-and-privacy',
        pathMatch: 'full',
      },
      {
        path: 'collections/starter/sci-fi',
        redirectTo: '/collections/starter/catalog-en-science-fiction-and-fantasy',
        pathMatch: 'full',
      },
      {
        path: 'collections/starter/canadian-politics',
        redirectTo: '/canadian-politics-on-mastodon',
        pathMatch: 'full',
      },
      {
        path: 'collections/starter/books',
        redirectTo: '/collections/starter/catalog-en-books-and-writing',
        pathMatch: 'full',
      },
      {
        path: 'collections/starter/mastodon-activitypub',
        redirectTo: '/collections/starter/catalog-en-fediverse',
        pathMatch: 'full',
      },
      {
        path: 'collections/starter/war-in-ukraine',
        redirectTo: '/war-in-ukraine-on-mastodon',
        pathMatch: 'full',
      },
      {
        path: 'collections/starter/:slug',
        title: 'Starter collection',
        loadComponent: () =>
          import('./discovery/starter-collection/starter-collection').then(
            (m) => m.StarterCollection,
          ),
      },
      {
        path: 'collections/preview/:id',
        title: 'Collection preview',
        loadComponent: () =>
          import('./discovery/collection/collection').then((m) => m.CollectionPage),
      },
      {
        path: 'collections/:id',
        title: 'Collection',
        canActivate: [anonymousCollectionGuard],
        data: { anonymousFeature: 'Collections' },
        loadComponent: () =>
          import('./discovery/collection/collection').then((m) => m.CollectionPage),
      },
      {
        // A Misskey antenna, list, channel or clip, opened from Feeds (M3).
        path: 'misskey/:kind/:id',
        title: 'Misskey feed',
        canMatch: [misskeyPrimaryMatch],
        loadComponent: () => import('./feeds/misskey-feed/misskey-feed').then((m) => m.MisskeyFeed),
      },
      {
        path: 'tags/:tag',
        title: 'Tag',
        canMatch: [misskeyPrimaryMatch],
        loadComponent: () => import('./feeds/misskey-tag/misskey-tag').then((m) => m.MisskeyTag),
      },
      {
        path: 'tags/:tag',
        title: 'Tag',
        loadComponent: () => import('./feeds/tag/tag').then((m) => m.Tag),
      },
      {
        path: 'unavailable',
        title: 'Unavailable',
        loadComponent: () => import('./shell/unavailable/unavailable').then((m) => m.Unavailable),
      },
      {
        path: 'listen',
        title: 'Listen',
        loadComponent: () => import('./reading/radio/listen-page').then((m) => m.ListenPage),
      },
      {
        path: 'watch',
        title: 'Watch',
        loadComponent: () => import('./reading/watch/watch').then((m) => m.Watch),
      },
      {
        // One post's reach and engagement. Anonymous-capable like the thread:
        // takes the same ids, including anonymous public refs.
        path: 'statuses/:id/analytics',
        title: 'Post analytics',
        loadComponent: () =>
          import('./posts/post-analytics/post-analytics').then((m) => m.PostAnalytics),
      },
      {
        path: 'statuses/:id',
        title: 'Post',
        // Opened from Forum, a post stays in Forum (its rails and menu).
        canActivate: [forumThreadGuard],
        loadComponent: () => import('./reading/thread/thread').then((m) => m.Thread),
      },
      // Copied "Copy link" deep links (posts/copy-link/deep-links.ts). Each lands
      // on the reader's own view of the post or account and replaces its URL.
      {
        // `/<server>/@<acct>/<id>/analytics`: a post's analytics, shareable the
        // same way as the post (Copy link on the analytics page writes it).
        matcher: mastodonPostAnalyticsLinkMatcher,
        title: 'Post analytics',
        data: { kind: 'mastodon-post', suffix: 'analytics' },
        loadComponent: () => import('./posts/copy-link/deep-link-page').then((m) => m.DeepLinkPage),
      },
      {
        // `/<server>/@<acct>/<id>`, Elk's shape: ids belong to `<server>`.
        matcher: mastodonPostLinkMatcher,
        title: 'Post',
        data: { kind: 'mastodon-post' },
        loadComponent: () => import('./posts/copy-link/deep-link-page').then((m) => m.DeepLinkPage),
      },
      {
        // `/@user@host`
        matcher: accountHandleLinkMatcher,
        title: 'Profile',
        data: { kind: 'account' },
        loadComponent: () => import('./posts/copy-link/deep-link-page').then((m) => m.DeepLinkPage),
      },
      {
        // `/<server>/anything else`: another server's page with mawkingbird.com
        // in front. Says it can't be opened here and links the original,
        // instead of the catch-all's silent trip to Home.
        matcher: foreignAddressMatcher,
        title: 'Link',
        data: { kind: 'foreign' },
        loadComponent: () => import('./posts/copy-link/deep-link-page').then((m) => m.DeepLinkPage),
      },
      {
        // A Bluesky group's join link, the same shape as bsky.app's /chat/<code>.
        path: 'bsky/chat/:code',
        title: 'Join a Bluesky group',
        loadComponent: () =>
          import('./publishing/conversations/bluesky-group/bluesky-join-group').then(
            (m) => m.BlueskyJoinGroup,
          ),
      },
      {
        path: 'bsky/profile/:actor/post/:rkey',
        title: 'Post',
        data: { kind: 'bsky-post' },
        loadComponent: () => import('./posts/copy-link/deep-link-page').then((m) => m.DeepLinkPage),
      },
      {
        path: 'bsky/profile/:actor',
        title: 'Profile',
        data: { kind: 'bsky-profile' },
        loadComponent: () => import('./posts/copy-link/deep-link-page').then((m) => m.DeepLinkPage),
      },
      {
        path: 'twitter/:user/status/:id',
        title: 'Post',
        data: { kind: 'twitter' },
        loadComponent: () => import('./posts/copy-link/deep-link-page').then((m) => m.DeepLinkPage),
      },
      {
        path: 'twitter/:user',
        title: 'Profile',
        data: { kind: 'twitter' },
        loadComponent: () => import('./posts/copy-link/deep-link-page').then((m) => m.DeepLinkPage),
      },
      {
        // The reader: one document, the whole screen. Takes the same ids as
        // `statuses/:id` (including the `rss:` prefix), so a link to a post and
        // a link to reading it address the same thing. `statuses/:id?reader=1`
        // redirects here. See sprint/kindle-0-overview.md.
        //
        // Deliberately not anonymous-guarded: reading is the thing a visitor
        // with no account is most likely to want, and the article pipeline
        // already works without a session.
        path: 'read/:id',
        title: 'Reader',
        loadComponent: () => import('./reading/read/read-page').then((m) => m.ReadPage),
      },
      // Blog mode (spec/sprint/blog-2026-11.md): Mastodon accounts read as
      // blogs. Not anonymous-guarded: a blog is for readers. (Until 2026-11-17
      // /blog redirected to /legal; the owner retired that address for this.)
      {
        path: 'blog',
        title: 'Blog',
        pathMatch: 'full',
        loadComponent: () => import('./blog/blog-landing').then((m) => m.BlogLanding),
      },
      {
        path: 'blog/me',
        title: 'My blog',
        data: { mine: true },
        loadComponent: () => import('./blog/blog-page').then((m) => m.BlogPage),
      },
      {
        // Before `blog/:handle`, which would take "roll" for a handle.
        path: 'blog/roll',
        title: 'Roll',
        loadComponent: () => import('./blog/blog-roll-page').then((m) => m.BlogRollPage),
      },
      {
        path: 'blog/search',
        title: 'Search for Long Posts',
        loadComponent: () => import('./blog/blog-search-page').then((m) => m.BlogSearchPage),
      },
      {
        // `@user@server`: a handle, never an id, so the link works from any server.
        path: 'blog/:handle',
        title: 'Blog',
        loadComponent: () => import('./blog/blog-page').then((m) => m.BlogPage),
      },
      {
        // One blog post; the id is the post's id on the author's own server.
        path: 'blog/:handle/:id',
        title: 'Blog post',
        loadComponent: () => import('./blog/blog-post-page').then((m) => m.BlogPostPage),
      },
      {
        // Friendly alias for Eliza's synthetic profile (id `eliza:self`).
        path: 'eliza',
        title: 'Eliza',
        redirectTo: 'accounts/eliza:self',
        pathMatch: 'full',
      },
      {
        // The same for OpenRouter's (id `openrouter:self`). The profile itself
        // reports "not found" unless a key is connected and AI is on.
        path: 'openrouter',
        title: 'OpenRouter',
        redirectTo: 'accounts/openrouter:self',
        pathMatch: 'full',
      },
      {
        // Eliza's chat and inbox used to live on their own routes, outside the
        // ordinary chat surface. Both are gone: she is now one correspondent in
        // Conversations like any other, and her notification inbox has been
        // removed entirely. Redirected rather than deleted so old bookmarks and
        // any link still pointing here land somewhere sensible.
        path: 'eliza/chat',
        title: 'Eliza chat',
        redirectTo: 'conversations',
        pathMatch: 'full',
      },
      {
        path: 'eliza/inbox',
        title: 'Eliza inbox',
        redirectTo: 'conversations',
        pathMatch: 'full',
      },
      {
        // Two segments so the handle can ride in the path: `/accounts/123/@a@b`
        // (Elk's shape). Account ids are per-server, and a short id from one
        // server often resolves to a *different real account* on another —
        // silently. The handle is what makes that recoverable, so it must
        // survive truncation and hand-typed URLs, which a query param does not.
        path: 'accounts/:id/:handle',
        title: 'Profile',
        loadComponent: () => import('./accounts/profile/profile').then((m) => m.Profile),
      },
      {
        // One segment: either a bare id (every existing link in the app) or a
        // bare `@user@host`. See `parseAccountRoute`.
        path: 'accounts/:id',
        title: 'Profile',
        loadComponent: () => import('./accounts/profile/profile').then((m) => m.Profile),
      },
      {
        path: 'admin',
        title: 'Admin',
        canActivate: [adminGuard],
        loadComponent: () => import('./admin/admin-shell/admin-shell').then((m) => m.AdminShell),
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'accounts' },
          {
            path: 'accounts',
            title: 'Accounts',
            loadComponent: () =>
              import('./admin/accounts/admin-accounts').then((m) => m.AdminAccounts),
          },
          {
            path: 'reports',
            title: 'Reports',
            loadComponent: () =>
              import('./admin/reports/admin-reports').then((m) => m.AdminReports),
          },
          {
            path: 'domains',
            title: 'Domains',
            loadComponent: () =>
              import('./admin/domains/admin-domains').then((m) => m.AdminDomains),
          },
          {
            path: 'domain-allows',
            title: 'Allowed domains',
            loadComponent: () =>
              import('./admin/domain-allows/admin-domain-allows').then((m) => m.AdminDomainAllows),
          },
          {
            path: 'email-blocks',
            title: 'Email blocks',
            loadComponent: () =>
              import('./admin/email-blocks/admin-email-blocks').then((m) => m.AdminEmailBlocks),
          },
          {
            path: 'canonical-blocks',
            title: 'Canonical blocks',
            loadComponent: () =>
              import('./admin/canonical-blocks/admin-canonical-blocks').then(
                (m) => m.AdminCanonicalBlocks,
              ),
          },
          {
            path: 'ip-blocks',
            title: 'IP blocks',
            loadComponent: () =>
              import('./admin/ip-blocks/admin-ip-blocks').then((m) => m.AdminIpBlocks),
          },
          {
            path: 'announcements',
            title: 'Announcements',
            loadComponent: () =>
              import('./admin/announcements/admin-announcements').then((m) => m.AdminAnnouncements),
          },
          {
            path: 'trends',
            title: 'Trends',
            loadComponent: () => import('./admin/trends/admin-trends').then((m) => m.AdminTrends),
          },
          {
            path: 'hashtags',
            title: 'Hashtags',
            loadComponent: () => import('./admin/tags/admin-tags').then((m) => m.AdminTags),
          },
          {
            path: 'metrics',
            title: 'Metrics',
            loadComponent: () =>
              import('./admin/metrics/admin-metrics').then((m) => m.AdminMetrics),
          },
        ],
      },
    ],
  },
  // Unknown URL → `/home`, not `/`: `/` is now the public pitch page, and showing
  // it to a signed-in user who merely fat-fingered a path reads as a logout. The
  // auth guard sends a visitor with no account on to `/` from here anyway.
  { path: '**', redirectTo: 'home' },
];
