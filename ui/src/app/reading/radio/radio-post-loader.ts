import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AnonymousPublicApi } from '../../accounts/anonymous/anonymous-public-api';
import { adaptPost } from '../../connections/bluesky/bluesky-adapter';
import { BlueskyApi } from '../../connections/bluesky/bluesky-api';
import { Status } from '../../platform/api/models';
import { RadioHandoff } from '../radio-handoff';
import { blueskyPostRef, radioPostRef } from '../radio-links';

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
    const offered = this.handoff.take(url);
    if (offered) return offered;
    const mastodon = radioPostRef(url);
    if (mastodon) return firstValueFrom(this.publicApi.getStatus(mastodon));
    const bluesky = blueskyPostRef(url);
    if (!bluesky) return null;
    const did = bluesky.actor.startsWith('did:')
      ? bluesky.actor
      : (await firstValueFrom(this.bluesky.resolveHandle(bluesky.actor))).did;
    const { thread } = await firstValueFrom(
      this.bluesky.getPostThread(`at://${did}/app.bsky.feed.post/${bluesky.rkey}`, 0),
    );
    if (!thread.post) throw new Error('Bluesky post not found');
    return adaptPost(thread.post);
  }
}
