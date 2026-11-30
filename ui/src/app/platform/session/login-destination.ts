import { FOCUSED_APPS } from '../../shell/mode-nav';
import discoveryLanguages from '../../public-pages/language-discovery/language-pages.json';

function isLanguageDiscovery(path: string): boolean {
  return (
    path === '/build-your-own-starter-kit' ||
    (Object.hasOwn(discoveryLanguages, path.replace(/^\/build-your-own-starter-kit\//, '')) &&
      path.startsWith('/build-your-own-starter-kit/'))
  );
}

/**
 * App pages that pick up after sign-in besides the mini-apps: Unbird keeps the
 * reader's archive on the device, so signing up mid-way returns to it. Watch
 * offers sign-in to chat, and its query only names a public post and a video.
 * The last group are the pages that turn Anonymous away to `/unavailable`,
 * which offers to sign in and come back, and the Mastodon connection page;
 * opening one changes nothing.
 */
const RETURN_PAGES: readonly string[] = [
  '/watch',
  '/unbird',
  '/unbird/people',
  '/unbird/posts',
  '/unbird/archive',
  '/unbird/profile',
  '/analytics',
  '/annual-report',
  '/chat',
  '/forum',
  '/notifications',
  '/settings/blocks',
  '/settings/bulk-actions',
  '/settings/connections/mastodon',
  '/settings/filters',
  '/settings/follows',
  '/settings/moderation',
  '/settings/mutes',
  '/settings/privacy',
  '/settings/pseudonymity',
];

/** Public pages carry a trailing slash in the address bar; their registry paths do not. */
function barePath(path: string): string {
  return path.length > 1 ? path.replace(/\/$/, '') : path;
}

/**
 * The page to open after signing in: a mini-app's root named in `?next=`, else Home.
 *
 * An allowlist, not a same-origin check: `?next=` arrives in a URL anyone can
 * craft, and only pages built to pick up after sign-in belong here.
 */
export function loginDestination(next: string | null | undefined): string {
  if (!next) return '/home';
  // A tool's own query string survives (`/mastodon-analytics?acct=…`), so a
  // visitor who typed something before signing in gets it back. Only the path
  // is checked against the allowlist; a fragment is dropped, and anything that
  // is not a plain path ("//host", "https:…", "\\host") fails the path test.
  const queryAt = next.indexOf('?');
  const path = barePath((queryAt < 0 ? next : next.slice(0, queryAt)).split('#')[0]);
  if (
    !FOCUSED_APPS.some((app) => app.root === path) &&
    !RETURN_PAGES.includes(path) &&
    !isLanguageDiscovery(path)
  )
    return '/home';
  if (queryAt < 0) return path;
  const query = next.slice(queryAt + 1).split('#')[0];
  return query ? `${path}?${new URLSearchParams(query).toString()}` : path;
}

/** Whether a destination is a mini-app only a Mastodon sign-in opens. */
export function destinationNeedsMastodon(destination: string | null): boolean {
  const path = destination?.split('?')[0];
  return (
    !!path &&
    (isLanguageDiscovery(barePath(path)) ||
      FOCUSED_APPS.some((app) => app.root === path && app.signIn === 'mastodon'))
  );
}

/**
 * Carries `next` across Bluesky's OAuth redirect, whose state the SDK owns.
 * Tab-lived and consumed once by the callback.
 */
const NEXT_KEY = 'mockingbird_login_next';

export function stashLoginNext(next: string): void {
  try {
    if (next === '/home') sessionStorage.removeItem(NEXT_KEY);
    else sessionStorage.setItem(NEXT_KEY, next);
  } catch {
    // Without storage the sign-in still works; it lands on Home.
  }
}

/** Read and clear a stashed destination, re-checked against the allowlist. */
export function takeLoginNext(): string {
  try {
    const next = sessionStorage.getItem(NEXT_KEY);
    sessionStorage.removeItem(NEXT_KEY);
    return loginDestination(next);
  } catch {
    return '/home';
  }
}

/** Settings → Connections → Bluesky, where a connector OAuth link returns by default. */
export const BLUESKY_CONNECTION_PAGE = '/settings/connections/bluesky';

/**
 * Carries the page that started a Bluesky *connector* link across the OAuth
 * redirect. Separate from `next`: a connector link returns to where the reader
 * was (the connection page, or a mini-app embedding it), not to a sign-in landing.
 */
const CONNECTOR_RETURN_KEY = 'mockingbird_bsky_connector_return';

function connectorDestination(path: string | null | undefined): string {
  const bare = path && barePath(path);
  return bare && FOCUSED_APPS.some((app) => app.root === bare) ? bare : BLUESKY_CONNECTION_PAGE;
}

export function stashConnectorReturn(path: string): void {
  try {
    sessionStorage.setItem(CONNECTOR_RETURN_KEY, connectorDestination(path));
  } catch {
    // Storage blocked: the callback falls back to the connection page.
  }
}

/** The stashed connector return, without consuming it, or null for a sign-in. */
export function peekConnectorReturn(): string | null {
  try {
    const path = sessionStorage.getItem(CONNECTOR_RETURN_KEY);
    return path === null ? null : connectorDestination(path);
  } catch {
    return null;
  }
}

/** Read and clear the stashed connector return, re-checked against the allowlist. */
export function takeConnectorReturn(): string {
  const path = peekConnectorReturn();
  try {
    sessionStorage.removeItem(CONNECTOR_RETURN_KEY);
  } catch {
    // Nothing to clear when storage is blocked.
  }
  return path ?? BLUESKY_CONNECTION_PAGE;
}
