import { catchError, forkJoin, from, map, Observable, of } from 'rxjs';
import { adaptPost, flattenReplies } from '../../connections/bluesky/bluesky-adapter';
import type { BlueskyApi } from '../../connections/bluesky/bluesky-api';
import type { BlueskyModerationState } from '../../connections/bluesky/bluesky-moderation-state';
import { sortThreadReplies } from '../../connections/bluesky/bluesky-reading-prefs';
import type { BskyThreadNode } from '../../connections/bluesky/bluesky-types';
import type { MisskeyApi } from '../../connections/misskey/misskey-api';
import type { MisskeyRef } from '../../connections/misskey/misskey-adapter';
import type { MkNote } from '../../connections/misskey/misskey-types';
import type { Status } from '../../platform/api/models';
import type { PreloadedThread } from './thread-preload';

export interface SocialThreadReader {
  original: string | null;
  read(): Observable<PreloadedThread | null>;
  replies(): Observable<Status[]>;
  errorKey(error: unknown): string;
}

export function blueskyThread(
  api: BlueskyApi,
  prefs: BlueskyModerationState,
  uri: string,
): SocialThreadReader {
  const match = /^at:\/\/([^/]+)\/app\.bsky\.feed\.post\/([^/]+)$/.exec(uri);
  const replies = (thread: BskyThreadNode) =>
    flattenReplies(sortThreadReplies(thread.replies ?? [], prefs.threadSort()));
  return {
    original: match ? `https://bsky.app/profile/${match[1]}/post/${match[2]}` : null,
    read: () =>
      api.getPostThread(uri).pipe(
        map(({ thread }) => {
          if (!thread.post) return null;
          const ancestors: Status[] = [];
          for (let node = thread.parent; node; node = node.parent) {
            if (node.post) ancestors.unshift(adaptPost(node.post));
          }
          return { status: adaptPost(thread.post), ancestors, descendants: replies(thread) };
        }),
      ),
    replies: () => api.getPostThread(uri).pipe(map(({ thread }) => replies(thread))),
    errorKey: () => 'pages.thread.error.blueskyUnavailable',
  };
}

export function misskeyThread(
  api: MisskeyApi,
  { server, noteId }: MisskeyRef,
  activeServer?: string,
): SocialThreadReader {
  // Never send the viewer's token to an issuer named by a shared link.
  const local = activeServer === server;
  const children = () =>
    local
      ? api.children(noteId)
      : api.call<MkNote[]>(server, 'notes/children', { noteId, limit: 30 });
  const adapter = from(import('../../connections/misskey/misskey-adapter'));
  return {
    original: `${server}/notes/${noteId}`,
    read: () =>
      forkJoin([
        local ? api.note(noteId) : api.call<MkNote>(server, 'notes/show', { noteId }),
        (local
          ? api.conversation(noteId)
          : api.call<MkNote[]>(server, 'notes/conversation', { noteId, limit: 30 })
        ).pipe(catchError(() => of([]))),
        children().pipe(catchError(() => of([]))),
        adapter,
      ]).pipe(
        map(([note, parents, replies, { adaptMisskeyNote }]) => {
          const adapt = (item: MkNote) => adaptMisskeyNote(item, server);
          return {
            status: adapt(note),
            ancestors: [...parents].reverse().map(adapt),
            descendants: replies.map(adapt),
          };
        }),
      ),
    replies: () =>
      forkJoin([children(), adapter]).pipe(
        map(([notes, { adaptMisskeyNote }]) => notes.map((n) => adaptMisskeyNote(n, server))),
      ),
    errorKey: (error) =>
      (error as { code?: string })?.code === 'NO_SUCH_NOTE'
        ? 'pages.thread.error.notFound'
        : 'pages.thread.error.loadPost',
  };
}
