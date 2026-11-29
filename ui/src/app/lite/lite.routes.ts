import { Routes } from '@angular/router';
import { inject } from '@angular/core';
import { Auth } from '../platform/session/auth';
import { AccountSwitchDrafts } from '../publishing/compose/account-switch-drafts';
import { featureFlagGuard } from '../platform/build/feature-flag.guard';
import { liteStatusRefMatcher, mastodonPostLinkMatcher } from '../posts/copy-link/deep-links';

/**
 * The `/m/` screens. Each is a thin page in `lite-pages.ts` (sharing one chunk
 * with the status card), except Write (the full app's blog-style writer) and
 * the media players, which are heavier and load only when opened. `npm run bundle:report -- --check` holds
 * these routes to the Lite budget (scripts/report-bundle.mjs).
 */
export const LITE_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  {
    path: 'home',
    title: 'Home',
    loadComponent: () => import('./lite-pages').then((m) => m.LiteHome),
  },
  {
    path: 'notifications',
    title: 'Notifications',
    loadComponent: () => import('./lite-pages').then((m) => m.LiteNotifications),
  },
  // A shared Lite post, `/m/<server>/@<acct>/<id>` (what a Lite thread's address
  // becomes), or a queued post from another server: found on this reader's
  // server, then opened in Lite.
  {
    matcher: mastodonPostLinkMatcher,
    title: 'Post',
    data: { kind: 'mastodon-post', lite: true },
    loadComponent: () => import('../posts/copy-link/deep-link-page').then((m) => m.DeepLinkPage),
  },
  {
    matcher: liteStatusRefMatcher,
    title: 'Post',
    data: { kind: 'post-ref', lite: true },
    loadComponent: () => import('../posts/copy-link/deep-link-page').then((m) => m.DeepLinkPage),
  },
  {
    path: 'bsky/profile/:actor/post/:rkey',
    title: 'Post',
    data: { kind: 'bsky-post', lite: true },
    loadComponent: () => import('../posts/copy-link/deep-link-page').then((m) => m.DeepLinkPage),
  },
  {
    path: 'bsky/profile/:actor',
    title: 'Profile',
    data: { kind: 'bsky-profile', lite: true },
    loadComponent: () => import('../posts/copy-link/deep-link-page').then((m) => m.DeepLinkPage),
  },
  {
    path: 'statuses/:id',
    title: 'Thread',
    loadComponent: () => import('./lite-pages').then((m) => m.LiteThread),
  },
  {
    path: 'accounts/:id/:handle',
    title: 'Profile',
    loadComponent: () => import('./lite-pages').then((m) => m.LiteProfile),
  },
  {
    path: 'accounts/:id',
    title: 'Profile',
    loadComponent: () => import('./lite-pages').then((m) => m.LiteProfile),
  },
  {
    path: 'search',
    title: 'Search',
    loadComponent: () => import('./lite-pages').then((m) => m.LiteSearch),
  },
  {
    path: 'tags/:tag',
    title: 'Hashtag',
    loadComponent: () => import('./lite-pages').then((m) => m.LiteTag),
  },
  {
    path: 'lists',
    title: 'Lists',
    loadComponent: () => import('./lite-pages').then((m) => m.LiteLists),
  },
  {
    path: 'lists/:id',
    title: 'List',
    loadComponent: () => import('./lite-pages').then((m) => m.LiteListTimeline),
  },
  {
    path: 'bookmarks',
    title: 'Bookmarks',
    loadComponent: () => import('./lite-pages').then((m) => m.LiteBookmarks),
  },
  {
    path: 'conversations',
    title: 'Direct messages',
    canMatch: [() => inject(Auth).isBlueskyPrimary],
    loadComponent: () => import('./lite-bluesky-chat').then((m) => m.LiteBlueskyChat),
  },
  {
    path: 'conversations',
    title: 'Direct messages',
    loadComponent: () => import('./lite-pages').then((m) => m.LiteConversations),
  },
  {
    // The full app's blog-style writer, unchanged; the quick composer is on Lite Home.
    path: 'write',
    title: 'Write',
    canDeactivate: [(page: { canLeave: () => boolean | Promise<boolean> }) => page.canLeave()],
    canActivate: [featureFlagGuard],
    data: { featureFlag: 'write' },
    loadComponent: () => import('../publishing/write/write-page').then((m) => m.WritePage),
  },
  { path: 'compose', redirectTo: 'write' },
  {
    path: 'switch-account',
    title: 'Switch account',
    canActivate: [() => inject(AccountSwitchDrafts).prepare()],
    loadComponent: () => import('./lite-accounts').then((m) => m.LiteAccounts),
  },
  {
    path: 'settings',
    title: 'Settings',
    loadComponent: () => import('./lite-settings').then((m) => m.LiteSettings),
  },
  {
    // Posts written offline, shown with Lite's chrome (the full app's page, unchanged).
    path: 'outbox',
    title: 'Outbox',
    loadComponent: () => import('../publishing/outbox/outbox-page').then((m) => m.OutboxPage),
  },
  {
    path: 'radio',
    title: 'Radio',
    loadComponent: () => import('./lite-media').then((m) => m.LiteRadio),
  },
  {
    path: 'videos',
    title: 'Videos',
    loadComponent: () => import('./lite-media').then((m) => m.LiteVideos),
  },
  { path: '**', redirectTo: 'home' },
];
