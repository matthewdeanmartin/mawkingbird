import { inject, Injectable, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom, Observable, timeout } from 'rxjs';
import { adaptFeedItem } from '../../connections/bluesky/bluesky-adapter';
import { BlueskyApi, tidFromSeed } from '../../connections/bluesky/bluesky-api';
import { BlueskySession } from '../../connections/bluesky/bluesky-session';
import { BskyRef, BskyTimeline } from '../../connections/bluesky/bluesky-types';
import { Api } from '../../platform/api/api';
import { Status } from '../../platform/api/models';
import { postTitle } from './track-title';
import { LinkedAudioResolver } from './linked-audio-resolver';
import {
  blueskyEntryText,
  blueskyRootText,
  entryText,
  linkFacet,
  PlaylistThread,
  playlistThreads,
  postRecordings,
  quoteEntryText,
  rootText,
} from './playlist-thread';
import { postHasPage } from './single-page';
import { RadioAccounts, RadioNetwork } from './radio-accounts';
import { RadioPlayer, RadioTrack } from './radio-player';
import {
  PublishedEntry,
  PublishedPlaylist,
  RadioPlaylists,
  SavedRadioPlaylist,
  trackUrl,
} from './radio-playlists';

// i18n radio.thread.root: {{count}} tracks, one per reply, each quoting the post it came from. Play them in order:
// i18n radio.thread.untitled: Playlist
// i18n radio.thread.rootBluesky: One track per reply. Play them in order:

/** Mastodon allows 30 deletions per 30 minutes per account. */
export const DELETE_BUDGET = 30;
const SCAN_PAGES = 5;
/** Bluesky author feeds come 20 posts a page; this reads about as far back as Mastodon's scan. */
const BLUESKY_SCAN_PAGES = 10;

/** What publishing or updating a thread will do, shown before anything is sent. */
export interface PublishPlan {
  /** Where the thread is, or will be. Bluesky threads cannot be edited. */
  network: RadioNetwork;
  /** Create the root post: the playlist is not published yet. */
  createRoot: boolean;
  editRoot: boolean;
  edit: { entry: PublishedEntry; index: number; track: RadioTrack; title: string }[];
  remove: PublishedEntry[];
  post: { index: number; track: RadioTrack; title: string }[];
  /** Why it cannot run: private tracks, or removals in a thread we did not lay out. */
  blocked: '' | 'private' | 'notEditable' | 'empty';
}

/** The Mawkingbird player's address for a posted playlist thread: it reads the thread. */
export function playerLink(rootUrl: string): string {
  const url = new URL('playlists/shared', document.baseURI);
  url.searchParams.set('post', rootUrl);
  return url.href;
}

/**
 * Publishes a saved playlist as a self-reply thread: a root post with its name
 * and a link to play it here, then one numbered reply per track that quotes the
 * post the recording came from, so its author, words and replies stay with it.
 * Progress is saved after every request, so an interrupted publication resumes
 * rather than posting duplicates.
 */
@Injectable({ providedIn: 'root' })
export class PlaylistPublisher {
  private readonly api = inject(Api);
  private readonly transloco = inject(TranslocoService);
  private readonly player = inject(RadioPlayer);
  private readonly playlists = inject(RadioPlaylists);
  private readonly linked = inject(LinkedAudioResolver);
  private readonly bluesky = inject(BlueskyApi);
  private readonly blueskySession = inject(BlueskySession);
  private readonly accounts = inject(RadioAccounts);
  readonly busy = signal(false);
  readonly progress = signal<{ done: number; total: number } | null>(null);
  readonly failed = signal(false);
  readonly found = signal<PlaylistThread[] | null>(null);
  readonly finding = signal(false);

  /** `network` is where a new thread would go; a published one stays where it is. */
  plan(row: SavedRadioPlaylist, network: RadioNetwork = 'mastodon'): PublishPlan {
    const tracks = row.tracks;
    const published = row.published;
    const where: RadioNetwork = published
      ? published.network === 'bluesky'
        ? 'bluesky'
        : 'mastodon'
      : network;
    const titled = tracks.map((track) => ({ track, title: this.player.title(track) }));
    const blocked: PublishPlan['blocked'] = !tracks.length
      ? 'empty'
      : tracks.some((track) => !trackUrl(track))
        ? 'private'
        : '';
    if (!published)
      return {
        network: where,
        createRoot: true,
        editRoot: false,
        edit: [],
        remove: [],
        post: titled.map((item, index) => ({ ...item, index })),
        blocked,
      };
    const entries = published.entries;
    let prefix = 0;
    while (
      prefix < entries.length &&
      prefix < tracks.length &&
      entries[prefix].key === tracks[prefix].key
    )
      prefix++;
    const remove = entries.slice(prefix);
    // Bluesky posts cannot be edited: the root and titles stay as first posted.
    if (where === 'bluesky')
      return {
        network: where,
        createRoot: false,
        editRoot: false,
        edit: [],
        remove,
        post: titled.slice(prefix).map((item, offset) => ({ ...item, index: prefix + offset })),
        blocked,
      };
    return {
      network: where,
      createRoot: false,
      editRoot:
        published.name !== row.name ||
        published.description !== (row.description ?? '') ||
        entries.length !== tracks.length,
      edit: published.editable
        ? titled
            .slice(0, prefix)
            .map((item, index) => ({ ...item, index, entry: entries[index] }))
            .filter((item) => item.entry.title !== item.title)
        : [],
      remove,
      post: titled.slice(prefix).map((item, offset) => ({ ...item, index: prefix + offset })),
      blocked: blocked || (remove.length && !published.editable ? 'notEditable' : ''),
    };
  }

  /** Requests the plan sends: shown so the cost of a reorder is visible. */
  cost(plan: PublishPlan): number {
    return (
      // A new Mastodon root is posted, then edited once its address can go in its
      // player link; a Bluesky root's address is chosen before posting.
      Number(plan.createRoot) * (plan.network === 'bluesky' ? 1 : 2) +
      Number(plan.editRoot) +
      plan.edit.length +
      plan.remove.length +
      plan.post.length
    );
  }

  async publish(
    rowId: string,
    visibility: string,
    network: RadioNetwork = 'mastodon',
  ): Promise<boolean> {
    const row = this.playlists.saved().find((item) => item.id === rowId);
    if (!row || this.busy()) return false;
    const plan = this.plan(row, network);
    if (plan.blocked) return false;
    this.busy.set(true);
    this.failed.set(false);
    let done = 0;
    const total = this.cost(plan);
    this.progress.set({ done, total });
    const step = () => this.progress.set({ done: ++done, total });
    if (plan.network === 'bluesky') return this.publishBluesky(row, plan, step);
    const label = this.transloco.translate('radio.thread.root');
    try {
      let published: PublishedPlaylist | undefined = row.published;
      if (!published) {
        const root = await this.send(
          this.api.postStatus(
            rootText(row.name, row.description ?? '', row.tracks.length, label),
            { visibility },
            `mb-playlist-${row.id}-root`,
          ),
        );
        published = {
          rootId: root.id,
          url: root.url ?? '',
          visibility,
          name: row.name,
          description: row.description ?? '',
          entries: [],
          editable: true,
        };
        this.record(rowId, published);
        step();
        // Only now is the thread's address known, for the link that plays it here.
        if (published.url)
          await this.send(
            this.api.editStatus(
              published.rootId,
              rootText(
                row.name,
                row.description ?? '',
                row.tracks.length,
                label,
                playerLink(published.url),
              ),
            ),
          );
        step();
      }
      for (const entry of plan.remove) {
        await this.send(this.api.deleteStatus(entry.postId));
        published = { ...published, entries: published.entries.filter((e) => e !== entry) };
        this.record(rowId, published);
        step();
      }
      for (const item of plan.edit) {
        await this.send(
          this.api.editStatus(
            item.entry.postId,
            this.entryBody(item.index, item.title, item.track, !!item.entry.quoted),
          ),
        );
        published = {
          ...published,
          entries: published.entries.map((e) =>
            e === item.entry ? { ...e, title: item.title } : e,
          ),
        };
        this.record(rowId, published);
        step();
      }
      // Replies are unlisted under a public root, so the playlist does not flood timelines.
      const replyVisibility = published.visibility === 'public' ? 'unlisted' : published.visibility;
      for (const item of plan.post) {
        const parent: string = published.entries.at(-1)?.postId ?? published.rootId;
        const quoteId = await this.quotableId(item.track);
        const reply: Status = await this.send(
          this.api.postStatus(
            this.entryBody(item.index, item.title, item.track, !!quoteId),
            {
              inReplyToId: parent,
              visibility: replyVisibility,
              ...(quoteId ? { quotedStatusId: quoteId } : {}),
            },
            `mb-playlist-${row.id}-${parent}-${item.track.key}`,
          ),
        );
        // A server without quotes ignores the request; the reply then links the post instead.
        const quoted = !!quoteId && !!reply.quote;
        if (quoteId && !quoted)
          await this.send(
            this.api.editStatus(
              reply.id,
              this.entryBody(item.index, item.title, item.track, false),
            ),
          );
        published = {
          ...published,
          entries: [
            ...published.entries,
            {
              key: item.track.key,
              postId: reply.id,
              title: item.title,
              ...(quoted ? { quoted: true } : {}),
            },
          ],
        };
        this.record(rowId, published);
        step();
      }
      if (plan.editRoot || published.name !== row.name) {
        await this.send(
          this.api.editStatus(
            published.rootId,
            rootText(
              row.name,
              row.description ?? '',
              row.tracks.length,
              label,
              published.url ? playerLink(published.url) : '',
            ),
          ),
        );
        published = { ...published, name: row.name, description: row.description ?? '' };
        this.record(rowId, published);
        step();
      }
      return true;
    } catch {
      this.failed.set(true);
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  /**
   * Publish to Bluesky. The root's record key is chosen first, so its address
   * (and the link that plays it here) is in the post from the start; every key
   * is derived from the playlist, so a retry finds the record it already wrote.
   */
  private async publishBluesky(
    row: SavedRadioPlaylist,
    plan: PublishPlan,
    step: () => void,
  ): Promise<boolean> {
    try {
      const session = this.blueskySession.session();
      if (!session) throw new Error('No Bluesky account');
      let published: PublishedPlaylist | undefined = row.published;
      if (!published) {
        const rkey = tidFromSeed(`mb-playlist-${row.id}-root`);
        const url = `https://bsky.app/profile/${session.handle}/post/${rkey}`;
        const player = playerLink(url);
        const root = blueskyRootText(
          row.name,
          row.description ?? '',
          this.transloco.translate('radio.thread.rootBluesky'),
          player,
        );
        const created = await this.send(
          this.bluesky.post(
            { text: root.text, facets: linkFacet(root.text, root.shown, player) },
            { rkey, createdAt: new Date().toISOString() },
          ),
        );
        published = {
          network: 'bluesky',
          rootId: created.uri,
          rootCid: created.cid,
          url,
          visibility: 'public',
          name: row.name,
          description: row.description ?? '',
          entries: [],
          editable: true,
        };
        this.record(row.id, published);
        step();
      }
      for (const entry of plan.remove) {
        await this.send(this.bluesky.deleteRecord(entry.postId));
        published = { ...published, entries: published.entries.filter((e) => e !== entry) };
        this.record(row.id, published);
        step();
      }
      const rootRef = { uri: published.rootId, cid: published.rootCid ?? '' };
      for (const item of plan.post) {
        const last: PublishedEntry | undefined = published.entries.at(-1);
        const parent: { uri: string; cid: string } = last
          ? { uri: last.postId, cid: last.cid ?? '' }
          : rootRef;
        const quote = this.blueskyQuote(item.track);
        const origin = this.origin(item.track);
        const link = quote ? '' : origin ? origin.url! : trackUrl(item.track)!;
        const entry = blueskyEntryText(
          item.index,
          item.title,
          quote || origin ? (origin?.account.acct ?? '') : '',
          link,
        );
        const reply: { uri: string; cid: string } = await this.send(
          this.bluesky.post(
            {
              text: entry.text,
              facets: linkFacet(entry.text, entry.shown, link),
              reply: { root: rootRef, parent },
              ...(quote
                ? { embed: { $type: 'app.bsky.embed.record' as const, record: quote } }
                : {}),
            },
            {
              rkey: tidFromSeed(`mb-playlist-${row.id}-${parent.uri}-${item.track.key}`),
              createdAt: new Date().toISOString(),
            },
          ),
        );
        published = {
          ...published,
          entries: [
            ...published.entries,
            {
              key: item.track.key,
              postId: reply.uri,
              cid: reply.cid,
              title: item.title,
              ...(quote ? { quoted: true } : {}),
            },
          ],
        };
        this.record(row.id, published);
        step();
      }
      return true;
    } catch {
      this.failed.set(true);
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  /** A Bluesky post to quote for this track: its own post, when quoting is allowed. */
  private blueskyQuote(track: RadioTrack): { uri: string; cid: string } | null {
    const post = this.origin(track);
    const ref = post?.provider === 'bluesky' ? (post.providerRef as BskyRef | null) : null;
    return ref?.uri && ref.cid && !ref.quoteDisabled ? { uri: ref.uri, cid: ref.cid } : null;
  }

  /**
   * Scan the account's recent posts for self-reply threads holding two or more
   * recordings: on Mastodon, on Bluesky, or both when both are signed in.
   */
  async find(): Promise<void> {
    if (this.finding()) return;
    this.finding.set(true);
    this.failed.set(false);
    try {
      const networks = this.accounts.networks;
      const threads = [
        ...(networks.includes('mastodon') ? await this.findMastodon() : []),
        ...(networks.includes('bluesky') ? await this.findBluesky() : []),
      ];
      const known = new Set(
        this.playlists.saved().flatMap((row) => (row.published ? [row.published.rootId] : [])),
      );
      this.found.set(threads.filter((thread) => !known.has(threadRootId(thread.root))));
    } catch {
      this.failed.set(true);
    } finally {
      this.finding.set(false);
    }
  }

  private async findMastodon(): Promise<PlaylistThread[]> {
    const me = await this.send(this.api.verifyCredentials());
    const posts: Status[] = [];
    let maxId: string | undefined;
    for (let page = 0; page < SCAN_PAGES; page++) {
      const batch = await this.send(
        this.api.getAccountStatuses(me.id, { maxId, limit: 40, excludeReblogs: true }),
      );
      posts.push(...batch);
      if (batch.length < 40) break;
      maxId = batch.at(-1)!.id;
    }
    return playlistThreads(posts, me.id);
  }

  private async findBluesky(): Promise<PlaylistThread[]> {
    const did = this.blueskySession.session()?.did;
    if (!did) return [];
    const posts: Status[] = [];
    let cursor: string | null = null;
    for (let page = 0; page < BLUESKY_SCAN_PAGES; page++) {
      const batch: BskyTimeline = await this.send(
        this.bluesky.getAuthorFeed(did, cursor, 'posts_and_author_threads'),
      );
      posts.push(...batch.feed.map(adaptFeedItem));
      cursor = batch.cursor ?? null;
      if (!cursor) break;
    }
    return playlistThreads(posts, `bsky:${did}`);
  }

  /**
   * Save a found thread as a playlist linked to it. One track is kept per
   * recording; replies holding a single recording can later be edited in place.
   */
  async adopt(thread: PlaylistThread): Promise<string | null> {
    await this.linked.ready(thread.posts);
    const entries: PublishedEntry[] = [];
    const tracks: RadioTrack[] = [];
    let editable = postRecordings(thread.root).length === 0;
    const bluesky = thread.root.provider === 'bluesky';
    for (const post of thread.posts) {
      const recordings = postRecordings(post).length;
      const chosen = this.recordingTracks(post).slice(0, Math.max(1, recordings));
      if (post !== thread.root && recordings !== 1) editable = false;
      const ref = bluesky ? (post.providerRef as BskyRef | null) : null;
      for (const track of chosen) {
        tracks.push(track);
        entries.push({
          key: track.key,
          postId: ref?.uri ?? post.id,
          ...(ref?.cid ? { cid: ref.cid } : {}),
          title: this.player.title(track),
        });
      }
    }
    if (!tracks.length) return null;
    const name = postTitle(thread.root) || this.transloco.translate('radio.thread.untitled');
    const id = this.playlists.create(name, tracks);
    if (!id) return null;
    const rootRef = bluesky ? (thread.root.providerRef as BskyRef | null) : null;
    this.record(id, {
      ...(bluesky ? { network: 'bluesky' as const } : {}),
      rootId: threadRootId(thread.root),
      ...(rootRef?.cid ? { rootCid: rootRef.cid } : {}),
      url: thread.root.url ?? '',
      visibility: thread.root.visibility,
      name,
      description: '',
      entries,
      editable,
    });
    this.found.update((list) => list?.filter((item) => item !== thread) ?? null);
    return id;
  }

  /**
   * The post a track came from, when it is a Mastodon post others can open:
   * its recording is credited by quoting it, never by linking the bare file.
   */
  private origin(track: RadioTrack): Status | null {
    const post = track.post;
    return postHasPage(post) && ['public', 'unlisted'].includes(post.visibility) && !!post.url
      ? post
      : null;
  }

  /**
   * The id this server knows the original post by, to quote it; null when it
   * cannot be quoted (another server's copy that will not resolve, or an
   * author who does not allow quotes). The reply then links the post instead.
   */
  private async quotableId(track: RadioTrack): Promise<string | null> {
    const post = this.origin(track);
    if (!post || post.quote_approval?.current_user === 'denied') return null;
    if (post.provider !== 'anonymous-mastodon' && /^\d+$/.test(post.id)) return post.id;
    try {
      const found = await this.send(
        this.api.search(post.uri || post.url!, 'statuses', { resolve: true, limit: 1 }),
      );
      const local = found.statuses[0];
      return local && local.quote_approval?.current_user !== 'denied' ? local.id : null;
    } catch {
      return null;
    }
  }

  /** A reply's text: title and author beside the quoted post, or with its link, or a catalogue link. */
  private entryBody(index: number, title: string, track: RadioTrack, quoted: boolean): string {
    const post = this.origin(track);
    if (!post) return entryText(index, title, trackUrl(track)!);
    return quoteEntryText(index, title, post.account.acct, quoted ? '' : post.url!);
  }

  /** Native recordings each, plus the first playable alternative for the post's links. */
  private recordingTracks(post: Status): RadioTrack[] {
    // A posted thread's page-only players (Spotify, Bandcamp…) are kept and marked;
    // a reply quoting the original post holds that post's recordings.
    const tracks = [
      ...this.player.singleTracks(post),
      ...(post.quote?.quoted_status ? this.player.singleTracks(post.quote.quoted_status) : []),
    ];
    const native = tracks.filter((track) => !track.external);
    return native.length ? native : tracks.slice(0, 1);
  }

  private record(id: string, published: PublishedPlaylist): void {
    this.playlists.update(id, (row) => ({ ...row, published }));
  }

  private send<T>(source: Observable<T>): Promise<T> {
    return firstValueFrom(source.pipe(timeout(60_000)));
  }
}

/** How a published playlist stores its root: a Bluesky at-uri, or the Mastodon status id. */
function threadRootId(root: Status): string {
  const ref = root.provider === 'bluesky' ? (root.providerRef as BskyRef | null) : null;
  return ref?.uri ?? root.id;
}
