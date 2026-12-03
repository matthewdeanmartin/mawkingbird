import { Status } from '../platform/api/models';
import { postAcctParam } from '../posts/copy-link/deep-links';
import {
  AnonymousPublicRef,
  anonymousStatusRouteRef,
} from '../accounts/anonymous/anonymous-route-ref';

/** Portable public identifiers; never share server-local IDs or private list state. */
export function radioPostRef(raw: string | null): AnonymousPublicRef | null {
  try {
    const url = new URL(raw ?? '');
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    const match = /^\/(?:@[^/]+\/|users\/[^/]+\/statuses\/|(?:web\/)?statuses\/)(\d+)\/?$/.exec(
      url.pathname,
    );
    return match
      ? { server: url.origin, id: match[1], originalUrl: `${url.origin}${url.pathname}` }
      : null;
  } catch {
    return null;
  }
}

/** A Bluesky post's public link, by the handle (or DID) in it and its record key. */
export interface BlueskyPostLink {
  actor: string;
  rkey: string;
  originalUrl: string;
}

/** `https://bsky.app/profile/<handle or did>/post/<rkey>`, the link every Bluesky post carries. */
export function blueskyPostRef(raw: string | null): BlueskyPostLink | null {
  try {
    const url = new URL(raw ?? '');
    if (url.protocol !== 'https:' || url.hostname !== 'bsky.app' || url.port) return null;
    const match = /^\/profile\/([^/]+)\/post\/([A-Za-z0-9._~:-]{1,512})\/?$/.exec(url.pathname);
    if (!match) return null;
    const actor = decodeURIComponent(match[1]);
    if (!/^(did:[a-z]+:[A-Za-z0-9._:%-]+|[A-Za-z0-9.-]+\.[A-Za-z]{2,})$/.test(actor)) return null;
    return {
      actor,
      rkey: match[2],
      originalUrl: `https://bsky.app/profile/${actor}/post/${match[2]}`,
    };
  } catch {
    return null;
  }
}

/** The portable link Radio plays a post by: a Mastodon post's, or a Bluesky post's. */
export function playablePostUrl(raw: string | null): string | null {
  return radioPostRef(raw)?.originalUrl ?? blueskyPostRef(raw)?.originalUrl ?? null;
}

export function radioAccount(raw: string | null): { acct: string; server: string } | null {
  const acct = (raw ?? '').trim().replace(/^@/, '');
  const match = /^([^\s@/?#]+)@([a-z0-9.-]+)$/i.exec(acct);
  if (!match || !match[2].includes('.')) return null;
  return { acct, server: `https://${match[2].toLowerCase()}` };
}

/**
 * Query parameters for the Listen page, matching Watch: the post as this client
 * reached it and the server it came from. `media` picks one recording of several.
 */
export function listenParams(
  status: Status,
  server: string,
  media?: string,
): Record<string, string> {
  const post = status.reblog ?? status;
  const ref = post.providerRef as { server?: string; statusId?: string } | undefined;
  return {
    post:
      post.provider === 'anonymous-mastodon' && ref?.server && ref.statusId
        ? anonymousStatusRouteRef({
            server: ref.server,
            id: ref.statusId,
            originalUrl: post.url ?? undefined,
          })
        : post.id,
    server: new URL(server || location.origin).origin,
    ...postAcctParam(post, server || location.origin),
    ...(media ? { media } : {}),
  };
}
