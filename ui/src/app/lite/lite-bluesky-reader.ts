import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';
import { BlueskyApi } from '../connections/bluesky/bluesky-api';
import { BlueskyNotifications } from '../connections/bluesky/bluesky-notifications';
import {
  adaptPost,
  adaptFeedItem,
  adaptAuthor,
  adaptProfile,
  flattenReplies,
} from '../connections/bluesky/bluesky-adapter';
import { isBskyPostView, BskyTimeline } from '../connections/bluesky/bluesky-types';
import { Page } from './lite-store';
import { Account, Context, SearchResults, Status } from '../platform/api/models';

function page<T>(items: T[], next: string | null | undefined, previous?: string): Page<T> {
  return { items, cursor: next || undefined, done: !next || next === previous };
}

@Injectable({ providedIn: 'root' })
export class LiteBlueskyReader {
  private readonly api = inject(BlueskyApi);
  private readonly inbox = inject(BlueskyNotifications);

  private feed(data: Observable<BskyTimeline>, cursor?: string) {
    return data.pipe(map((p) => page(p.feed.map(adaptFeedItem), p.cursor, cursor)));
  }
  home(cursor?: string) {
    return this.feed(this.api.getTimeline(cursor ?? null), cursor);
  }
  profile(id: string): Observable<Account> {
    return this.api.getProfile(id.replace(/^bsky:/, '')).pipe(map(adaptProfile));
  }
  author(id: string, cursor?: string) {
    return this.feed(this.api.getAuthorFeed(id.replace(/^bsky:/, ''), cursor ?? null), cursor);
  }
  search(text: string, language: string | null): Observable<SearchResults> {
    return forkJoin([
      this.api.searchActors(text, null),
      this.api.searchPosts({ text, language: language || undefined }, null),
    ]).pipe(
      map(([people, posts]) => ({
        accounts: people.actors.map(adaptAuthor),
        statuses: posts.posts.map(adaptPost),
        hashtags: [],
      })),
    );
  }
  tag(tag: string, cursor?: string) {
    return this.api
      .searchPosts({ text: '#' + tag, tags: [tag] }, cursor ?? null)
      .pipe(map((p) => page(p.posts.map(adaptPost), p.cursor, cursor)));
  }
  lists() {
    return this.api
      .ownCurationLists()
      .pipe(map((rows) => rows.map((r) => ({ id: r.uri, title: r.name }))));
  }
  list(uri: string) {
    return this.api.getList(uri).pipe(map(({ list }) => ({ id: list.uri, title: list.name })));
  }
  listFeed(uri: string, cursor?: string) {
    return this.feed(this.api.getListFeed(uri, cursor ?? null), cursor);
  }
  bookmarks(cursor?: string) {
    return this.api.getBookmarks(cursor ?? null).pipe(
      map((p) =>
        page(
          p.bookmarks
            .map((b) => b.item)
            .filter(isBskyPostView)
            .map((p) => ({ ...adaptPost(p), bookmarked: true })),
          p.cursor,
          cursor,
        ),
      ),
    );
  }
  notifications(cursor?: string) {
    return this.inbox
      .page(cursor ?? null)
      .pipe(map((p) => page(p.notifications, p.cursor, cursor)));
  }
  thread(id: string): Observable<{ post: Status; context: Context }> {
    return this.api.getPostThread(id.replace(/^bsky:/, '')).pipe(
      map(({ thread }) => {
        if (!thread.post) throw new Error('Post unavailable');
        const ancestors: Status[] = [];
        for (let p = thread.parent; p; p = p.parent)
          if (p.post) ancestors.unshift(adaptPost(p.post));
        return {
          post: adaptPost(thread.post),
          context: { ancestors, descendants: flattenReplies(thread.replies ?? []) },
        };
      }),
    );
  }
}
