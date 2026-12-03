import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AnonymousPublicApi } from '../../accounts/anonymous/anonymous-public-api';
import { adaptPost, flattenReplies } from '../../connections/bluesky/bluesky-adapter';
import { BlueskyApi } from '../../connections/bluesky/bluesky-api';
import { Status } from '../../platform/api/models';
import { RadioHandoff } from '../radio-handoff';
import { BlueskyPostLink, blueskyPostRef, radioPostRef } from '../radio-links';

/** A post and the replies under it, as a playlist thread is read. */
export interface RadioThread {
  root: Status;
  replies: Status[];
}

/** Deep enough for a playlist thread: one self-reply per track, up to the playlist limit. */
const THREAD_DEPTH = 201;

/**
 * The post a portable Radio link names. A post card hands its own copy over;
 * otherwise (a reload, a shared link) it is fetched from where it lives: a
 * Mastodon server's public API, or Bluesky's public AppView. Both work with no
 * account on that network.
 */
@Injectable({ providedIn: 'root' })
export class RadioPostLoader {
  private readonly handoff = inject(RadioHandoff);
  private readonly publicApi = inject(AnonymousPublicApi);
  private readonly bluesky = inject(BlueskyApi);

  /** Null when `url` is not a post link Radio knows; throws when the fetch fails. */
  async load(url: string): Promise<Status | null> {
    return this.handoff.take(url) ?? this.fetch(url);
  }

  /** Like {@link load}, but always from the post's origin: a linked post inside a thread. */
  async fetch(url: string): Promise<Status | null> {
    const mastodon = radioPostRef(url);
    if (mastodon) return firstValueFrom(this.publicApi.getStatus(mastodon));
    const bluesky = blueskyPostRef(url);
    if (!bluesky) return null;
    const { thread } = await firstValueFrom(
      this.bluesky.getPostThread(await this.atUri(bluesky), 0),
    );
    if (!thread.post) throw new Error('Bluesky post not found');
    return adaptPost(thread.post);
  }

  /** A post with its replies; null when `url` is not a post link Radio knows. */
  async thread(url: string): Promise<RadioThread | null> {
    const mastodon = radioPostRef(url);
    if (mastodon) {
      const root = await firstValueFrom(this.publicApi.getStatus(mastodon));
      const context = await firstValueFrom(this.publicApi.getContext(mastodon));
      return { root, replies: context.descendants };
    }
    const bluesky = blueskyPostRef(url);
    if (!bluesky) return null;
    const { thread } = await firstValueFrom(
      this.bluesky.getPostThread(await this.atUri(bluesky), THREAD_DEPTH),
    );
    if (!thread.post) throw new Error('Bluesky post not found');
    return { root: adaptPost(thread.post), replies: flattenReplies(thread.replies ?? []) };
  }

  private async atUri(link: BlueskyPostLink): Promise<string> {
    const did = link.actor.startsWith('did:')
      ? link.actor
      : (await firstValueFrom(this.bluesky.resolveHandle(link.actor))).did;
    return `at://${did}/app.bsky.feed.post/${link.rkey}`;
  }
}
