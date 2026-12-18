import type { Status } from './models';
import type { MisskeyRef } from '../../connections/misskey/misskey-adapter';
import type { BskyRef } from '../../connections/bluesky/bluesky-types';

const noteId = /^[A-Za-z0-9_-]+$/;
// A qualified note travels in one existing /statuses/:id route segment.
const noteHost = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*(?::\d{1,5})?$/i;

export function misskeyRef(status: Status): MisskeyRef | null {
  const ref = status.providerRef as Partial<MisskeyRef> | undefined;
  if (
    status.provider !== 'misskey' ||
    typeof ref?.server !== 'string' ||
    typeof ref.noteId !== 'string' ||
    !noteId.test(ref.noteId)
  )
    return null;
  try {
    const url = new URL(ref.server);
    if (
      !['https:', 'http:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.pathname !== '/' ||
      url.search ||
      url.hash
    )
      return null;
    return { server: url.origin, noteId: ref.noteId };
  } catch {
    return null;
  }
}

export function misskeyRoute(ref: MisskeyRef): string {
  const url = new URL(ref.server);
  return url.protocol === 'https:' && noteHost.test(url.host)
    ? `mk:${ref.noteId}@${url.host}`
    : `mk:${ref.noteId}`;
}

export function parseMisskeyRoute(id: string): MisskeyRef | null {
  const match = /^mk:([A-Za-z0-9_-]+)@([^@]+)$/.exec(id);
  if (!match || !noteHost.test(match[2])) return null;
  try {
    const url = new URL('https://' + match[2]);
    return noteHost.test(url.host) ? { server: url.origin, noteId: match[1] } : null;
  } catch {
    return null;
  }
}

export function blueskyPostRef(status: Status): Pick<BskyRef, 'uri' | 'cid'> | null {
  const ref = status.providerRef as Partial<BskyRef> | undefined;
  return status.provider === 'bluesky' &&
    typeof ref?.uri === 'string' &&
    ref.uri.startsWith('at://') &&
    typeof ref.cid === 'string' &&
    ref.cid
    ? { uri: ref.uri, cid: ref.cid }
    : null;
}

/** Feed events keep their own IDs. Open, save or play the underlying post. */
export function postRouteId(status: Status): string {
  const post = status.reblog ?? status;
  const note = misskeyRef(post);
  if (note) return misskeyRoute(note);
  const bsky = blueskyPostRef(post);
  if (bsky) return 'bsky:' + bsky.uri;
  if (post.provider === 'twitter') {
    const tweet = (post.providerRef as { tweetId?: unknown } | undefined)?.tweetId;
    if (typeof tweet === 'string' && /^\d+$/.test(tweet)) return 'twitter:' + tweet;
  }
  return post.id;
}

/** A Mastodon id or legacy bare Misskey id still needs its issuing origin. */
export function selfContainedPostId(id: string): boolean {
  return id.startsWith('bsky:at://') || /^twitter:\d+$/.test(id) || !!parseMisskeyRoute(id);
}
