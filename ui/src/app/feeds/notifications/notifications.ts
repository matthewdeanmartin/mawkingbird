import { ReadingPostChanges } from '../../posts/reading-post-changes';
import type { BskyRef } from '../../connections/bluesky/bluesky-types';
import { ExcerptTranslation } from '../../translation/excerpt-translation';
import { AccountName } from '../../accounts/account-name';
import { CompactLinksPipe, ContentLinks } from '../../posts/content-links';
import { LocalModeration } from '../../moderation/local-moderation';
import { accountScopeSuffix } from '../../platform/session/account-scope';
import { MbButton } from '../../design-system/button/button';
import { MbBadge } from '../../design-system/badge/badge';
import { ReplyGuys } from '../../accounts/reply-guys';
import { ConversationOrigins } from '../../accounts/conversation-origins';
import { isIncomingConversation } from '../../accounts/reply-guys-model';
import { firstValueFrom } from 'rxjs';
import { accountProfilePath } from '../../accounts/account-route';
import { CustomEmojiPipe } from '../../publishing/custom-emoji.pipe';
import {
  Component,
  computed,
  effect,
  inject,
  OnDestroy,
  OnInit,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { StatusActions } from '../../connections/status-actions';
import { MbPostAction } from '../../design-system/post-actions/post-actions';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PollResults } from '../../posts/poll-results/poll-results';
import { catchError, forkJoin, from, map, Observable, of, Subscription, timeout } from 'rxjs';
import { NgOptimizedImage, NgTemplateOutlet } from '@angular/common';
import { Terminology } from '../../i18n/terminology';
import { Api } from '../../platform/api/api';
import { ClientPrefs } from '../../platform/storage/client-prefs';
import { Wellness } from '../../wellness/wellness';
import { isEngagementNotification } from '../../wellness/wellness-model';
import { Account, MastodonNotification, Relationship, Status } from '../../platform/api/models';
import { Streaming } from '../../platform/api/streaming';
import {
  AccountListDialog,
  AccountListMode,
} from '../../posts/account-list-dialog/account-list-dialog';
import { AccountResultCard } from '../../discovery/search/account-result-card';
import { AccountWithMatches } from '../../discovery/search/account-refine';
import { PageDiagnostics } from '../../platform/diagnostics/page-diagnostics';
import { Auth } from '../../platform/session/auth';
import { AccountReplyCounts } from '../../accounts/account-reply-counts';
import { BlueskyNotifications } from '../../connections/bluesky/bluesky-notifications';
import { MisskeyApi } from '../../connections/misskey/misskey-api';
import {
  misskeyIdentity,
  misskeyIdentityCanWrite,
} from '../../connections/misskey/misskey-identity-store';
import { BlueskySession } from '../../connections/bluesky/bluesky-session';
import { BlueskyApi } from '../../connections/bluesky/bluesky-api';
import { adaptRelationship } from '../../connections/bluesky/bluesky-adapter';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { isSafetyNotice, SafetyNotice } from './safety-notice';
import { ReadMarkers } from '../home/read-markers';
import { InboxSeen } from './inbox-seen';
import { digestNotifications, EngagementDigest } from './notification-digest';
import {
  FOLLOW_REQUEST_TYPES,
  inTab,
  InboxTab,
  INBOX_TABS,
  isStatsType,
  parseInboxTab,
} from './inbox-scenarios';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MbNavigation, MbNavLink } from '../../design-system/navigation/navigation';
import { HumanTimePipe } from '../../i18n/human-time.pipe';

type NotifAudience = 'all' | 'friends' | 'followers' | 'mutuals' | 'not-following';

/** Each network keeps its own cursor; rows can be merged by creation time. */
export type NotificationSource = 'all' | 'mastodon' | 'bluesky' | 'misskey';

export interface NewAccountCandidate {
  account: Account;
  relationship: Relationship;
  notification: MastodonNotification;
  notificationCount: number;
}

/** English source strings; see scripts/extract-i18n.mjs. */
// i18n pages.notifications.views.label: Inbox views
// i18n pages.notifications.views.conversations: Conversations
// i18n pages.notifications.views.stats: Stats
// i18n pages.notifications.views.who: Who
// i18n pages.notifications.views.stream: Stream
// i18n pages.notifications.who.followers: New followers
// i18n pages.notifications.digest.likes.one: {{count}} like
// i18n pages.notifications.digest.likes.other: {{count}} likes
// i18n pages.notifications.digest.boosts.one: {{count}} boost
// i18n pages.notifications.digest.boosts.other: {{count}} boosts
// i18n pages.notifications.digest.onPosts.one: on {{count}} post
// i18n pages.notifications.digest.onPosts.other: on {{count}} posts
// i18n pages.notifications.digest.followers.one: {{count}} new follower
// i18n pages.notifications.digest.followers.other: {{count}} new followers
// i18n pages.notifications.digest.sinceLast: +{{count}} since you last looked
// i18n pages.notifications.digest.openPost: Open {{post}}
// i18n pages.notifications.digest.more: and {{count}} more
// i18n pages.notifications.hide: Hide notification
// i18n pages.notifications.hideFailed: Could not hide the notification. Try again.
// i18n pages.notifications.sourceAriaLabel: Notification source
// i18n pages.notifications.source.mastodon: 🐘 Mastodon
// i18n pages.notifications.source.bluesky: 🦋 Bluesky
// i18n pages.notifications.source.misskey: Ⓜ️ Misskey
// i18n pages.notifications.source.all: Both
// i18n pages.notifications.mastodonLoadFailed: Could not load Mastodon notifications. Try refreshing.
// i18n pages.notifications.viewAriaLabel: Notification view
// i18n pages.notifications.newAccounts: Accounts New to Me
// i18n pages.notifications.audience.from: From
// i18n pages.notifications.audience.all: All
// i18n pages.notifications.audience.friends: Friends
// i18n pages.notifications.audience.following: Following
// i18n pages.notifications.audience.mutuals: Mutuals
// i18n pages.notifications.audience.notFollowing: Not following
// i18n pages.notifications.audience.followers: Followers
// i18n pages.notifications.type.title: Notification type
// i18n pages.notifications.type.all: All types
// i18n pages.notifications.live.title: Live: new notifications stream in as they arrive. Turn off in Blue → Auto-refresh timeline.
// i18n pages.notifications.live.label: ● Live
// i18n pages.notifications.refresh.title: Check for new notifications
// i18n pages.notifications.refresh.label: ↻ Refresh
// i18n pages.notifications.loading: Loading…
// i18n pages.notifications.empty: No notifications yet.
// i18n pages.notifications.checkingAccounts: Checking which accounts are new to you…
// i18n pages.notifications.checkingRelationships: Checking account relationships…
// i18n pages.notifications.relationshipCheckFailed: Couldn’t check account relationships. Try this view again.
// i18n pages.notifications.noUnfamiliarAccounts: No unfamiliar accounts in the notifications loaded so far.
// i18n pages.notifications.noMatch: No notifications match the filters.
// i18n pages.notifications.seeEveryone: {{type}} — see everyone
// i18n pages.notifications.openChat: 💬 Open in chat
// i18n pages.notifications.viewThread: 🧵 View thread
// i18n pages.notifications.caughtUp: You're all caught up.
// i18n pages.notifications.loadMore: Load more
// i18n pages.notifications.bskyNotLinked: Link a Bluesky account in Settings → Connections to see its notifications.
// i18n pages.notifications.bskyLoadFailed: Could not load Bluesky notifications.
// i18n pages.notifications.misskeyLoadFailed: Could not load Misskey notifications.
// i18n pages.notifications.reason.likedPost: liked your post
// i18n pages.notifications.reason.boostedPost: boosted your post
// i18n pages.notifications.reason.replied: replied to you
// i18n pages.notifications.reason.mentioned: mentioned you
// i18n pages.notifications.reason.followed: followed you
// i18n pages.notifications.reason.more.one: {{base}} · {{count}} more recent notification
// i18n pages.notifications.reason.more.other: {{base}} · {{count}} more recent notifications
// i18n pages.notifications.followFailed: Could not follow @{{acct}}.
// i18n pages.notifications.muteFailed: Could not mute @{{acct}}.
// i18n pages.notifications.blockFailed: Could not block @{{acct}}.
// i18n pages.notifications.others.one: and {{count}} other
// i18n pages.notifications.others.other: and {{count}} others
// i18n pages.notifications.label.favourite: favourited your status
// i18n pages.notifications.label.reblog: boosted your status
// i18n pages.notifications.requests.approve: Approve
// i18n pages.notifications.requests.deny: Deny
// i18n pages.notifications.requests.manage: Manage follow requests
// i18n pages.notifications.requests.error: Could not update this follow request. Please try again.
// i18n pages.notifications.label.followRequest: requested to follow you
// i18n pages.notifications.label.follow: followed you
// i18n pages.notifications.label.mention: mentioned you
// i18n pages.notifications.label.status: posted
// i18n pages.notifications.label.verified: verified your account
// i18n pages.notifications.label.unverified: removed your verification
// i18n pages.notifications.label.contactMatch: is in your contacts
// i18n pages.notifications.like: Like reply
// i18n pages.notifications.unlike: Undo like
// i18n pages.notifications.star: Star reply
// i18n pages.notifications.unstar: Undo star
// i18n pages.notifications.likeLabel: Like
// i18n pages.notifications.starLabel: Star
// i18n pages.notifications.likeFailed: Could not update this like. Try again.
// i18n pages.notifications.replyGuy.cw: From someone you don't follow

function normalizedAccountUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    parsed.hash = '';
    parsed.search = '';
    return parsed.toString().replace(/\/$/, '').toLocaleLowerCase();
  } catch {
    return null;
  }
}

/** Compare two accounts as identities from the current Mastodon server. */
export function isSameAccount(candidate: Account, self: Account | null): boolean {
  if (!self) return false;
  if (candidate.id && self.id && candidate.id === self.id) return true;

  const candidateUrl = normalizedAccountUrl(candidate.url);
  const selfUrl = normalizedAccountUrl(self.url);
  if (candidateUrl && selfUrl && candidateUrl === selfUrl) return true;

  const candidateAcct = candidate.acct.replace(/^@/, '').toLocaleLowerCase();
  const selfAcct = self.acct.replace(/^@/, '').toLocaleLowerCase();
  if (candidateAcct.includes('@') && selfAcct.includes('@')) return candidateAcct === selfAcct;

  // Mastodon commonly returns the current account's acct as just "alice" but
  // notification actors as "alice@example.social". Qualify the local form
  // from its profile URL before comparing.
  const candidateHost = candidateUrl ? new URL(candidateUrl).host : null;
  const selfHost = selfUrl ? new URL(selfUrl).host : null;
  const qualifiedCandidate = candidateAcct.includes('@')
    ? candidateAcct
    : candidateHost
      ? `${candidate.username.toLocaleLowerCase()}@${candidateHost}`
      : candidateAcct;
  const qualifiedSelf = selfAcct.includes('@')
    ? selfAcct
    : selfHost
      ? `${self.username.toLocaleLowerCase()}@${selfHost}`
      : selfAcct;
  return qualifiedCandidate === qualifiedSelf;
}

/** Collapse buckets only once they outgrow this many distinct people. */
export const GROUP_THRESHOLD = 3;

export type NotifRow =
  | { kind: 'single'; key: string; notif: MastodonNotification }
  | {
      kind: 'group';
      key: string;
      type: string;
      status: Status;
      /** First few distinct accounts, for the stacked avatars / name line. */
      sample: MastodonNotification[];
      /** Distinct accounts in the bucket (one person twice counts once). */
      count: number;
    };

/**
 * Group notifications that point at the same status (100 boosts of one post
 * read as one row, not 100). Mentions stay individual — each reply is its own
 * conversation — as do types without a status (follow, admin reports…).
 * Buckets at or under the threshold stay expanded in place; a collapsed group
 * takes its newest member's position, so the list stays newest-first.
 */
export function groupNotifications(
  list: MastodonNotification[],
  threshold = GROUP_THRESHOLD,
): NotifRow[] {
  const buckets = new Map<string, MastodonNotification[]>();
  for (const n of list) {
    if (n.type === 'mention' || !n.status) {
      continue;
    }
    const key = `${n.type}:${n.status.id}`;
    buckets.set(key, [...(buckets.get(key) ?? []), n]);
  }

  const rows: NotifRow[] = [];
  const emitted = new Set<string>();
  for (const n of list) {
    const key = n.type === 'mention' || !n.status ? null : `${n.type}:${n.status.id}`;
    const bucket = key ? buckets.get(key)! : null;
    if (!key || !bucket) {
      rows.push({ kind: 'single', key: `n:${n.id}`, notif: n });
      continue;
    }
    const distinct = dedupeByAccount(bucket);
    if (distinct.length <= threshold) {
      rows.push({ kind: 'single', key: `n:${n.id}`, notif: n });
      continue;
    }
    if (emitted.has(key)) {
      continue; // already collapsed at the newest member's position
    }
    emitted.add(key);
    rows.push({
      kind: 'group',
      key: `g:${key}`,
      type: n.type,
      status: n.status!,
      sample: distinct.slice(0, 3),
      count: distinct.length,
    });
  }
  return rows;
}

function dedupeByAccount(bucket: MastodonNotification[]): MastodonNotification[] {
  const seen = new Set<string>();
  const out: MastodonNotification[] = [];
  for (const n of bucket) {
    if (!seen.has(n.account.id)) {
      seen.add(n.account.id);
      out.push(n);
    }
  }
  return out;
}

/** One newest notification per unfamiliar account, preserving notification order. */
export function accountsNewToMe(
  notifications: MastodonNotification[],
  relationships: ReadonlyMap<string, Relationship>,
  dismissed: ReadonlySet<string> = new Set(),
  self: Account | null = null,
): NewAccountCandidate[] {
  const candidates = new Map<string, NewAccountCandidate>();
  for (const notification of notifications) {
    if (isSafetyNotice(notification)) continue;
    const id = notification.account.id;
    const relationship = relationships.get(id);
    if (
      isSameAccount(notification.account, self) ||
      !relationship ||
      relationship.following ||
      relationship.requested ||
      relationship.blocking ||
      relationship.muting ||
      dismissed.has(id)
    ) {
      continue;
    }
    const existing = candidates.get(id);
    if (existing) {
      existing.notificationCount += 1;
    } else {
      candidates.set(id, {
        account: notification.account,
        relationship,
        notification,
        notificationCount: 1,
      });
    }
  }
  return [...candidates.values()];
}

@Component({
  selector: 'app-notifications',
  imports: [
    ExcerptTranslation,
    AccountName,
    ContentLinks,
    CompactLinksPipe,
    MbButton,
    MbBadge,
    CustomEmojiPipe,
    MbPostAction,
    PollResults,
    RouterLink,
    FormsModule,
    AccountListDialog,
    NgOptimizedImage,
    AccountResultCard,
    TranslocoPipe,
    SafetyNotice,
    NgTemplateOutlet,
    MbNavigation,
    MbNavLink,
    HumanTimePipe,
  ],
  templateUrl: './notifications.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './notifications.css',
})
export class Notifications implements OnInit, OnDestroy {
  /** post/tweet/florp vocabulary, per the Blue setting. */
  protected words = inject(Terminology).words;
  private localModeration = inject(LocalModeration);
  protected blurAvatar(account: Account): boolean {
    const relationship = this.rels().get(account.id);
    return !!(
      relationship?.blocking ||
      relationship?.muting ||
      this.localModeration.isSuppressed(account)
    );
  }

  protected dismissing = signal(false);
  protected dismissError = signal(false);
  async dismiss(row: NotifRow): Promise<void> {
    if (this.dismissing()) return;
    const scope = accountScopeSuffix();
    this.dismissing.set(true);
    this.dismissError.set(false);
    const notifications =
      row.kind === 'single'
        ? [row.notif]
        : this.items().filter((n) => n.type === row.type && n.status?.id === row.status.id);
    for (const notification of notifications) {
      if (scope !== accountScopeSuffix()) break;
      try {
        await firstValueFrom(this.api.dismissNotification(notification.id));
        if (scope !== accountScopeSuffix()) break;
        this.items.update((items) => items.filter((n) => n.id !== notification.id));
      } catch {
        this.dismissError.set(true);
      }
    }
    this.dismissing.set(false);
  }

  protected readonly accountProfilePath = accountProfilePath;
  protected readonly isSafetyNotice = isSafetyNotice;
  private api = inject(Api);
  private readMarkers = inject(ReadMarkers);
  private statusActions = inject(StatusActions);
  protected likeBusy = signal(new Set<string>());
  protected favIcon = computed(() => (this.prefs.favStyle() === 'heart' ? '❤️' : '⭐'));
  protected favLabel = computed(() =>
    this.prefs.favStyle() === 'heart'
      ? 'pages.notifications.likeLabel'
      : 'pages.notifications.starLabel',
  );
  protected favActionLabel(status: Status): string {
    return this.prefs.favStyle() === 'heart'
      ? status.favourited
        ? 'pages.notifications.unlike'
        : 'pages.notifications.like'
      : status.favourited
        ? 'pages.notifications.unstar'
        : 'pages.notifications.star';
  }
  protected likeError = signal('');

  protected canLike(status: Status): boolean {
    if (status.provider === 'bluesky')
      return (
        this.bskySession.linked() &&
        !(status.providerRef as BskyRef | undefined)?.viewerStateUnknown
      );
    if (status.provider === 'misskey') return this.misskeyCanWrite();
    return !!this.auth.token();
  }

  private readonly postChanges = inject(ReadingPostChanges);

  private applyStatus(updated: Status): void {
    this.items.update((items) =>
      items.map((item) =>
        item.status?.id === updated.id &&
        (!item.status.uri || !updated.uri || item.status.uri === updated.uri)
          ? { ...item, status: updated }
          : item,
      ),
    );
  }

  protected toggleLike(status: Status): void {
    if (!this.canLike(status) || this.likeBusy().has(status.id)) return;
    this.likeError.set('');
    this.likeBusy.update((busy) => new Set(busy).add(status.id));
    const done = () =>
      this.likeBusy.update((busy) => {
        const next = new Set(busy);
        next.delete(status.id);
        return next;
      });
    this.statusActions.toggleFavourite(status).subscribe({
      next: (updated) => {
        this.applyStatus(updated);
        this.postChanges.publish({ owner: this, status: updated, deleted: false });
        done();
      },
      error: () => {
        this.likeError.set(this.transloco.translate('pages.notifications.likeFailed'));
        done();
      },
    });
  }
  private streaming = inject(Streaming);
  private prefs = inject(ClientPrefs);
  private wellness = inject(Wellness);
  private replyGuys = inject(ReplyGuys);
  /** Notifications shown despite the reply-guy guard, one click each. */
  private replyGuyRevealed = signal<ReadonlySet<string>>(new Set());

  private origins = inject(ConversationOrigins);

  /** A reply, mention or quote from someone the reader doesn't follow: the chip. */
  private fromStranger(n: MastodonNotification): boolean {
    return isIncomingConversation(n.type) && this.replyGuys.notFollowed(n.account);
  }

  /**
   * A stranger starting something: a fresh mention or quote, or a reply in a
   * conversation the reader began without a hashtag. A reply in a thread the
   * reader joined is the mosh pit and is never guarded or hidden. The root
   * lookup happens only after the cheap stranger check says it's needed.
   */
  private fromReplyGuy(n: MastodonNotification): boolean {
    return this.fromStranger(n) && this.origins.unsolicited(n.status) === true;
  }

  protected replyGuyChip(n: MastodonNotification): boolean {
    return this.fromStranger(n);
  }

  /** Its words wait behind one click (Settings → Wellness turns this off). */
  protected replyGuyGuarded(n: MastodonNotification): boolean {
    return this.replyGuys.cwOn() && !this.replyGuyRevealed().has(n.id) && this.fromReplyGuy(n);
  }

  protected revealReplyGuy(n: MastodonNotification): void {
    this.replyGuyRevealed.update((set) => new Set(set).add(n.id));
  }
  private diagnostics = inject(PageDiagnostics);
  private auth = inject(Auth);
  private replyCounts = inject(AccountReplyCounts);
  private bskyNotifications = inject(BlueskyNotifications);
  private misskeyApi = inject(MisskeyApi);
  /** Misskey notifications exist only while a Misskey identity is the account. */
  protected readonly misskeyAvailable = computed(
    () => this.auth.activeMisskeyKey() !== null && !this.auth.isMisskeyVisitor,
  );
  /** Answering Misskey follow requests needs a token that may write. */
  protected readonly misskeyCanWrite = computed(() =>
    misskeyIdentityCanWrite(this.auth.activeMisskeyKey()),
  );
  private misskeyUntil: string | null = null;
  private misskeyDone = true;
  protected bskySession = inject(BlueskySession);
  private transloco = inject(TranslocoService);
  protected mastodonAvailable = computed(() => !!this.auth.token());

  /** Media thumbnails respect the feed-wide images on/off preference. */
  protected showImages = this.prefs.showImages;

  protected source = signal<NotificationSource>('mastodon');
  /** Bluesky's opaque paging cursor; null before the first page or once done. */
  private bskyCursor: string | null = null;
  private mastodonCursor: string | undefined;
  private mastodonDone = false;
  private bskyDone = false;
  private pageSub: Subscription | null = null;
  protected mastodonError = signal<string | null>(null);
  /** Why the Bluesky list is empty, when it is empty for a reason. */
  protected bskyError = signal<string | null>(null);
  protected misskeyError = signal<string | null>(null);

  protected items = signal<MastodonNotification[]>([]);
  protected loading = signal(true);
  protected live = signal(false);
  protected loadingMore = signal(false);
  /** An empty older page came back: the history is fully loaded. */
  protected exhausted = signal(false);

  // List filters: who the notification is from, and what kind it is.
  protected audience = signal<NotifAudience>('all');
  protected typeFilter = signal<string>('all');

  // --- Views (spec/sprint/inbox-views-2026-11.md) ---

  /** The open view, from `?tab=`; Conversations when none is named. */
  protected tab = signal<InboxTab>('conversations');
  /** Faces shown per post in Stats before "and N more". */
  protected readonly FACES = 12;
  protected readonly tabLabel: Record<InboxTab, string> = {
    conversations: 'pages.notifications.views.conversations',
    stats: 'pages.notifications.views.stats',
    who: 'pages.notifications.views.who',
    stream: 'pages.notifications.views.stream',
  };
  /** Stats is left out while Wellness keeps likes and boosts away. */
  protected shownTabs = computed(() =>
    INBOX_TABS.filter((t) => t !== 'stats' || !this.wellness.limitedNotifications()),
  );
  /** "+N" per view: arrived since the inbox was last read. */
  protected tabNew = computed(() => {
    const counts: Record<InboxTab, number> = { conversations: 0, stats: 0, who: 0, stream: 0 };
    const limited = this.wellness.limitedNotifications();
    for (const n of this.items()) {
      if (limited && isEngagementNotification(n.type)) continue;
      if (!this.isNewNotification(n)) continue;
      for (const t of INBOX_TABS) if (t !== 'stream' && inTab(t, n.type)) counts[t]++;
    }
    return counts;
  });

  /** Relationships for the friends/followers filters; fetched lazily. */
  private rels = signal<Map<string, Relationship>>(new Map());
  private requestedRels = new Set<string>();
  protected relationshipChecksPending = signal(0);
  protected relationshipCheckFailed = signal(false);
  private dismissedAccounts = signal<Set<string>>(new Set());
  protected accountActionBusy = signal<Set<string>>(new Set());
  protected accountActionError = signal<string | null>(null);

  /** Distinct notification types present in this view, for the type dropdown. */
  protected types = computed(() =>
    [...new Set(this.items().map((n) => n.type))]
      .filter((type) => inTab(this.tab(), type))
      .filter((type) => !(this.wellness.limitedNotifications() && isEngagementNotification(type)))
      .sort(),
  );

  protected visible = computed(() => {
    const tab = this.tab();
    const type = this.typeFilter();
    const audience = this.audience();
    const rels = this.rels();
    const limited = this.wellness.limitedNotifications();
    const hideReplyGuys = this.replyGuys.hideFromNotifications();
    return this.items().filter((n) => {
      // Wellness: likes, boosts and follows don't arrive at all. Before the
      // safety check, which none of them are.
      if (limited && isEngagementNotification(n.type)) return false;
      // Wellness, opt-in only: strangers starting something are removed, not
      // just put behind a click. Same rule as the guard: the mosh pit stays,
      // and an unanswered lookup leaves them shown.
      if (hideReplyGuys && this.fromReplyGuy(n)) return false;
      // The view comes first: each is its own page, and the filters below
      // narrow within it.
      if (!inTab(tab, n.type)) return false;
      // Account-safety notices (a moderator acted on you, you lost follows) are
      // not engagement: no type or audience filter hides them.
      if (isSafetyNotice(n)) return true;
      if (type !== 'all' && n.type !== type) {
        return false;
      }
      if (audience === 'all') {
        return true;
      }
      const r = rels.get(n.account.id) ?? n.relationship;
      if (!r) return false;
      switch (audience) {
        case 'friends':
          return r.following;
        case 'followers':
          return r.followed_by;
        case 'mutuals':
          return r.following && r.followed_by;
        case 'not-following':
          return !r.following;
      }
    });
  });

  /**
   * Conversations and Stream: notifications lightly grouped by post (likes on
   * one post read as one row), as the inbox was before the digest.
   */
  protected rows = computed<NotifRow[]>(() => groupNotifications(this.visible()));

  /** Stats: likes and boosts post by post, from the digest's per-post tally. */
  protected statsPosts = computed(() => {
    const rows = digestNotifications(
      this.visible().filter((n) => isStatsType(n.type)),
      this.isNewNotification,
    );
    const engagement = rows.find((row): row is EngagementDigest => row.kind === 'engagement');
    return engagement?.posts ?? [];
  });

  /** Who: requests (and admin sign-ups) as ordinary rows, they need an answer. */
  protected whoRequests = computed<NotifRow[]>(() =>
    groupNotifications(
      this.visible().filter((n) => FOLLOW_REQUEST_TYPES.has(n.type) || n.type === 'admin.sign_up'),
    ),
  );

  /** Who: each new follower once, newest first, with a face. */
  protected newFollowers = computed(() => {
    const seen = new Set<string>();
    const out: { account: Account; at: string; isNew: boolean }[] = [];
    for (const n of this.visible()) {
      if (n.type !== 'follow' || seen.has(n.account.id)) continue;
      seen.add(n.account.id);
      out.push({ account: n.account, at: n.created_at, isNew: this.isNewNotification(n) });
    }
    return out;
  });

  // --- Digest: every "number goes up" notification in one row (owner, 2026-11-22) ---

  private readonly inboxSeen = inject(InboxSeen);
  /** When the inbox was last read (ms), or null until known / on a first visit. */
  private inboxSince = signal<number | null>(null);

  /** Arrived after the inbox was last read. */
  private isNewNotification = (n: MastodonNotification): boolean => {
    const since = this.inboxSince();
    return since !== null && Date.parse(n.created_at) > since;
  };

  private countWord(count: number, one: string, other: string): string {
    return this.transloco.translate<string>(count === 1 ? one : other, { count });
  }

  /** "12 likes · 4 boosts", leaving out a zero. */
  protected tallyText(likes: number, boosts: number): string {
    const parts: string[] = [];
    if (likes) {
      parts.push(
        this.countWord(
          likes,
          'pages.notifications.digest.likes.one',
          'pages.notifications.digest.likes.other',
        ),
      );
    }
    if (boosts) {
      parts.push(
        this.countWord(
          boosts,
          'pages.notifications.digest.boosts.one',
          'pages.notifications.digest.boosts.other',
        ),
      );
    }
    return parts.join(' · ');
  }

  /** Notification actors the viewer has not followed, deduped to one profile row each. */
  protected newAccounts = computed(() =>
    accountsNewToMe(this.items(), this.rels(), this.dismissedAccounts(), this.auth.account()),
  );

  /** The "who favourited / who boosted" dialog opened from a group row. */
  protected listTarget = signal<{ statusId: string; mode: AccountListMode } | null>(null);

  constructor() {
    this.postChanges.changes.pipe(takeUntilDestroyed()).subscribe((change) => {
      if (change.owner !== this && !change.deleted) this.applyStatus(change.status);
    });
    const blueskyApi = inject(BlueskyApi);
    effect(() => {
      if (this.audience() === 'all' && this.tab() !== 'who') {
        return;
      }
      const missing = [
        ...new Set(
          this.items()
            .filter((notification) => !isSameAccount(notification.account, this.auth.account()))
            .filter((notification) => !notification.relationship)
            .map((n) => n.account.id)
            .filter((id) => !this.requestedRels.has(id)),
        ),
      ];
      if (!missing.length) {
        return;
      }
      for (const id of missing) {
        this.requestedRels.add(id);
      }
      this.relationshipChecksPending.update((count) => count + 1);
      this.relationshipCheckFailed.set(false);
      const mastodonIds = missing.filter((id) => !id.startsWith('bsky:'));
      const blueskyIds = missing.filter((id) => id.startsWith('bsky:'));
      const requests: Observable<Relationship[]>[] = [];
      if (mastodonIds.length) requests.push(this.api.relationships(mastodonIds));
      for (let offset = 0; offset < blueskyIds.length; offset += 25) {
        requests.push(
          blueskyApi
            .getProfiles(blueskyIds.slice(offset, offset + 25).map((id) => id.slice(5)))
            .pipe(
              map(({ profiles }) =>
                profiles.filter((profile) => !!profile.viewer).map(adaptRelationship),
              ),
            ),
        );
      }
      forkJoin(
        requests.map((request) =>
          request.pipe(
            timeout(15_000),
            catchError((error: unknown) => {
              for (const id of missing) this.requestedRels.delete(id);
              this.relationshipCheckFailed.set(true);
              this.diagnostics.error('Notifications', 'load:relationships-error', error, {
                accounts: missing.length,
              });
              return of([] as Relationship[]);
            }),
          ),
        ),
      )
        .pipe(map((batches) => batches.flat()))
        .subscribe({
          next: (list) => {
            this.rels.update((map) => {
              const next = new Map(map);
              for (const r of list) {
                next.set(r.id, r);
              }
              return next;
            });
            this.relationshipChecksPending.update((count) => Math.max(0, count - 1));
          },
          error: (error: unknown) => {
            for (const id of missing) {
              this.requestedRels.delete(id);
            }
            this.relationshipChecksPending.update((count) => Math.max(0, count - 1));
            this.relationshipCheckFailed.set(true);
            this.diagnostics.error('Notifications', 'load:relationships-error', error, {
              accounts: missing.length,
            });
          },
        });
    });
  }

  private liveSub: Subscription | null = null;

  /** Follow Blue → "Auto-refresh timeline" for as long as this page is open. */
  private readonly liveEffect = effect(() => this.syncLive());

  private route = inject(ActivatedRoute);

  /** The view is the URL's, so Back from a thread returns to it. */
  private readonly followTab = this.route.queryParamMap
    ?.pipe(takeUntilDestroyed())
    .subscribe((params) => {
      const next = parseInboxTab(params.get('tab'));
      if (next === this.tab()) return;
      this.tab.set(next);
      // A type picked in one view may not exist in the next.
      this.typeFilter.set('all');
      this.accountActionError.set(null);
      this.diagnostics.info('Notifications', 'user:set-view', { view: next });
    });

  ngOnInit(): void {
    this.source.set(
      this.misskeyAvailable()
        ? 'misskey'
        : this.bskySession.linked()
          ? this.mastodonAvailable()
            ? 'all'
            : 'bluesky'
          : 'mastodon',
    );
    this.diagnostics.info('Notifications', 'page:open', {
      source: this.source(),
      mastodonConfigured: this.mastodonAvailable(),
      blueskyConfigured: this.bskySession.linked(),
    });
    // Read "when was the inbox last read" before this visit's first page moves it.
    void this.inboxSeen.previousVisit().then((since) => this.inboxSince.set(since));
    this.load();
  }

  /** Load the first page of whichever source is selected. */
  private load(): void {
    this.pageSub?.unsubscribe();
    this.loading.set(true);
    this.loadingMore.set(false);
    this.items.set([]);
    this.exhausted.set(false);
    this.bskyError.set(null);
    this.mastodonError.set(null);
    this.misskeyError.set(null);
    this.bskyCursor = null;
    this.mastodonCursor = undefined;
    this.mastodonDone =
      this.source() === 'bluesky' || this.source() === 'misskey' || !this.mastodonAvailable();
    this.bskyDone =
      this.source() === 'mastodon' || this.source() === 'misskey' || !this.bskySession.linked();
    this.misskeyUntil = null;
    this.misskeyDone =
      (this.source() !== 'misskey' && this.source() !== 'all') || !this.misskeyAvailable();
    this.loadRound();
  }

  /**
   * Switch which network's notifications are showing. The list is reloaded from
   * scratch rather than kept per-source: notifications go stale fast, and a
   * cached page from five minutes ago is worse than a spinner.
   */
  setSource(source: NotificationSource): void {
    if (this.source() === source) {
      return;
    }
    this.source.set(source);
    // Keep the audience filter when moving between networks.
    // The view stays: Who on Bluesky is still Who.
    this.typeFilter.set('all');
    // No explicit stop: `syncLive` reads `source()`, so switching to Bluesky
    // closes the stream and switching back reopens it if the pref is on.
    this.diagnostics.info('Notifications', 'user:set-source', { source });
    this.load();
  }

  /** Re-read the current source from the top. */
  refresh(): void {
    this.holdReadingUpdates.set(false);
    this.load();
    this.syncLive();
  }

  /** Failures are isolated so a healthy network's notifications remain usable. */
  private loadRound(): void {
    const pages: Observable<MastodonNotification[]>[] = [];
    if (!this.mastodonDone) {
      pages.push(
        // Timeouts and retries come from the read policy on the request.
        this.api.notifications(this.mastodonCursor).pipe(
          map((batch) => {
            if (!this.mastodonCursor) {
              this.replyCounts.markCurrentRead('mastodon');
              // Opening the list reads it: move the server's notifications
              // marker so other devices know (parity item 7). Not a badge.
              if (batch[0]) this.readMarkers.noteNotificationsRead(batch[0].id);
            }
            const cursor = batch.at(-1)?.id;
            this.mastodonDone = !cursor || cursor === this.mastodonCursor;
            this.mastodonCursor = cursor ?? this.mastodonCursor;
            this.diagnostics.info('Notifications', 'load:success', { notifications: batch.length });
            return batch;
          }),
          catchError((error: unknown) => {
            this.mastodonDone = true;
            this.mastodonError.set(
              this.transloco.translate<string>('pages.notifications.mastodonLoadFailed'),
            );
            this.diagnostics.error('Notifications', 'load:error', error);
            return of([]);
          }),
        ),
      );
    }
    if (!this.bskyDone) {
      const cursor = this.bskyCursor;
      pages.push(
        this.bskyNotifications.page(cursor).pipe(
          timeout(15_000),
          map((page) => {
            this.bskyCursor = page.cursor;
            this.bskyDone = !page.cursor || page.cursor === cursor;
            this.diagnostics.info('Notifications', 'load:bsky-success', {
              notifications: page.notifications.length,
            });
            if (!cursor)
              this.bskyNotifications.markSeen().subscribe({
                next: () => this.replyCounts.markCurrentRead('bluesky'),
                error: () => undefined,
              });
            return page.notifications;
          }),
          catchError((error: unknown) => {
            this.bskyDone = true;
            this.bskyError.set(
              this.transloco.translate<string>('pages.notifications.bskyLoadFailed'),
            );
            this.diagnostics.error('Notifications', 'load:bsky-error', error);
            return of([]);
          }),
        ),
      );
    }
    if (!this.misskeyDone) {
      const until = this.misskeyUntil;
      const server = misskeyIdentity(this.auth.activeMisskeyKey())?.profile.server ?? '';
      pages.push(
        forkJoin([
          this.misskeyApi.notifications(until),
          from(import('../../connections/misskey/misskey-adapter')),
        ]).pipe(
          timeout(15_000),
          map(([batch, { adaptMisskeyNotification }]) => {
            if (!until) this.replyCounts.markCurrentRead('misskey');
            const last = batch.at(-1)?.id ?? null;
            this.misskeyDone = !last || last === until;
            this.misskeyUntil = last;
            this.diagnostics.info('Notifications', 'load:misskey-success', {
              notifications: batch.length,
            });
            return batch
              .map((n) => adaptMisskeyNotification(n, server))
              .filter((n): n is MastodonNotification => n !== null);
          }),
          catchError((error: unknown) => {
            this.misskeyDone = true;
            this.misskeyError.set(
              this.transloco.translate<string>('pages.notifications.misskeyLoadFailed'),
            );
            this.diagnostics.error('Notifications', 'load:misskey-error', error);
            return of([]);
          }),
        ),
      );
    }
    this.pageSub = (pages.length ? forkJoin(pages) : of([])).subscribe((batches) => {
      this.mergeItems(batches.flat());
      this.loading.set(false);
      this.loadingMore.set(false);
      this.exhausted.set(this.mastodonDone && this.bskyDone && this.misskeyDone);
    });
  }

  private mergeItems(batch: MastodonNotification[]): void {
    this.items.update((list) =>
      [...new Map([...list, ...batch].map((n) => [n.id, n])).values()].sort(
        (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
      ),
    );
  }

  private holdReadingUpdates = signal(false);

  suspendReading(): void {
    this.holdReadingUpdates.set(true);
    this.stopLive();
  }

  ngOnDestroy(): void {
    this.pageSub?.unsubscribe();
    this.liveSub?.unsubscribe();
  }

  loadMore(): void {
    if (this.loading() || this.loadingMore() || this.exhausted()) return;
    this.loadingMore.set(true);
    this.loadRound();
  }

  private stopLive(): void {
    this.liveSub?.unsubscribe();
    this.liveSub = null;
    this.live.set(false);
  }

  /**
   * Open or close the stream to match Blue → "Auto-refresh timeline", the same
   * preference Home and the public timeline follow. The "Go live" button that
   * used to sit in this page's header is gone: one setting now governs every
   * live surface, rather than each page carrying its own switch.
   *
   * Bluesky has no notification stream — it is polled — so the stream stays
   * shut while that source is selected no matter what the preference says.
   */
  private syncLive(): void {
    if (this.holdReadingUpdates()) return;
    const wanted =
      this.prefs.autoRefreshTimeline() && this.mastodonAvailable() && this.source() !== 'bluesky';
    if (wanted === this.live()) {
      return;
    }
    if (!wanted) {
      this.stopLive();
      return;
    }
    this.live.set(true);
    this.liveSub = this.streaming.open({ stream: 'user' }).subscribe(({ event, payload }) => {
      if (event === 'notification') {
        this.mergeItems([payload as MastodonNotification]);
      }
    });
  }

  newAccountItem(candidate: NewAccountCandidate): AccountWithMatches {
    return { account: candidate.account, matchingPosts: [] };
  }

  newAccountReason(candidate: NewAccountCandidate): string {
    const notification = candidate.notification;
    let base: string;
    switch (notification.type) {
      case 'favourite':
        base = this.transloco.translate<string>('pages.notifications.reason.likedPost');
        break;
      case 'reblog':
        base = this.transloco.translate<string>('pages.notifications.reason.boostedPost');
        break;
      case 'mention':
        base = this.transloco.translate<string>(
          notification.status?.in_reply_to_id
            ? 'pages.notifications.reason.replied'
            : 'pages.notifications.reason.mentioned',
        );
        break;
      case 'follow':
        base = this.transloco.translate<string>('pages.notifications.reason.followed');
        break;
      default:
        base = this.label(notification.type);
    }
    const extra = candidate.notificationCount - 1;
    return extra > 0
      ? this.transloco.translate<string>(
          extra === 1
            ? 'pages.notifications.reason.more.one'
            : 'pages.notifications.reason.more.other',
          { base, count: extra },
        )
      : base;
  }

  newAccountReasonLink(candidate: NewAccountCandidate): (string | number)[] | null {
    return candidate.notification.status ? ['/statuses', candidate.notification.status.id] : null;
  }

  isAccountActionBusy(id: string): boolean {
    return this.accountActionBusy().has(id);
  }

  followAccount(account: Account): void {
    if (this.isAccountActionBusy(account.id)) return;
    this.setAccountActionBusy(account.id, true);
    this.accountActionError.set(null);
    this.diagnostics.info('Notifications', 'user:follow-new-account', { accountId: account.id });
    this.api.follow(account.id).subscribe({
      next: (relationship) => {
        this.setRelationship(relationship);
        this.setAccountActionBusy(account.id, false);
      },
      error: () => {
        this.setAccountActionBusy(account.id, false);
        this.accountActionError.set(
          this.transloco.translate<string>('pages.notifications.followFailed', {
            acct: account.acct,
          }),
        );
      },
    });
  }

  muteAccount(request: { account: Account; seconds: number | null }): void {
    const { account, seconds } = request;
    if (this.isAccountActionBusy(account.id)) return;
    this.setAccountActionBusy(account.id, true);
    this.accountActionError.set(null);
    this.diagnostics.info('Notifications', 'user:mute-new-account', {
      accountId: account.id,
      seconds,
    });
    this.api.muteAccount(account.id, seconds ?? undefined).subscribe({
      next: (relationship) => this.finishModeration(account.id, relationship),
      error: () => {
        this.setAccountActionBusy(account.id, false);
        this.accountActionError.set(
          this.transloco.translate<string>('pages.notifications.muteFailed', {
            acct: account.acct,
          }),
        );
      },
    });
  }

  blockAccount(account: Account): void {
    if (this.isAccountActionBusy(account.id)) return;
    this.setAccountActionBusy(account.id, true);
    this.accountActionError.set(null);
    this.diagnostics.info('Notifications', 'user:block-new-account', { accountId: account.id });
    this.api.block(account.id).subscribe({
      next: (relationship) => this.finishModeration(account.id, relationship),
      error: () => {
        this.setAccountActionBusy(account.id, false);
        this.accountActionError.set(
          this.transloco.translate<string>('pages.notifications.blockFailed', {
            acct: account.acct,
          }),
        );
      },
    });
  }

  private finishModeration(accountId: string, relationship: Relationship): void {
    this.setRelationship(relationship);
    this.dismissedAccounts.update((ids) => new Set(ids).add(accountId));
    this.setAccountActionBusy(accountId, false);
  }

  private setRelationship(relationship: Relationship): void {
    this.rels.update((map) => new Map(map).set(relationship.id, relationship));
  }

  private setAccountActionBusy(id: string, busy: boolean): void {
    this.accountActionBusy.update((ids) => {
      const next = new Set(ids);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  /** Dialog mode for a grouped type; null when the API has no "who did it" list. */
  /**
   * Whether a group row's "and N others" opens the who-liked/who-boosted dialog.
   *
   * Null for Bluesky: the dialog fetches `/api/v1/statuses/{id}/favourited_by`,
   * and a `bsky:` id names nothing this server has seen. Bluesky's equivalents
   * (`getLikes` / `getRepostedBy`) exist and could back this later; until then
   * the count renders as plain text rather than a button that 404s.
   */
  listMode(type: string, status?: Status): AccountListMode | null {
    if (
      status?.provider === 'bluesky' ||
      status?.id.startsWith('bsky:') ||
      this.source() === 'bluesky'
    ) {
      return null;
    }
    return type === 'favourite' ? 'favourited_by' : type === 'reblog' ? 'reblogged_by' : null;
  }

  othersLabel(row: NotifRow & { kind: 'group' }): string {
    const rest = row.count - row.sample.length;
    return this.transloco.translate<string>(
      rest === 1 ? 'pages.notifications.others.one' : 'pages.notifications.others.other',
      { count: rest },
    );
  }

  openGroupList(row: NotifRow & { kind: 'group' }): void {
    const mode = this.listMode(row.type, row.status);
    if (mode) {
      this.listTarget.set({ statusId: row.status.id, mode });
    }
  }

  /**
   * The conversations-tab chat key for a mention, matching how the chat list
   * groups public replies (by the reply guy). Passed as `?open=` so the DM tab
   * opens straight onto that chat — we nudge people toward the chat view over
   * the raw thread.
   */
  /**
   * The chat row a mention belongs to, in the key format the Conversations page
   * groups by. Direct mentions are grouped there by participant set under
   * `priv:`, everything else by author under `pub:`.
   *
   * Sending a direct mention to a `pub:` key was the old behaviour and it
   * matched no row at all: Conversations then drafted an empty public stub
   * while the real DM sat unopened in the private tab. The participant set is
   * me plus everyone mentioned — the same list `privateKey` sorts and joins.
   */
  chatKey(n: MastodonNotification): string {
    if (n.status?.visibility !== 'direct') {
      return `pub:${n.account.acct}`;
    }
    const me = this.auth.account()?.acct;
    const accts = new Set<string>([n.account.acct]);
    for (const mention of n.status.mentions ?? []) {
      // My own handle is in `mentions` (I'm the one notified) but the
      // conversation's account list is the *other* participants, so drop it.
      if (mention.acct !== me) {
        accts.add(mention.acct);
      }
    }
    return `priv:${[...accts].sort().join(',')}`;
  }

  protected decideFollowRequest(account: Account, approve: boolean): void {
    if (this.isAccountActionBusy(account.id)) return;
    this.accountActionBusy.update((ids) => new Set([...ids, account.id]));
    this.accountActionError.set(null);
    const misskeyUser = account.id.startsWith('mk:') ? account.id.slice('mk:'.length) : null;
    const request: Observable<unknown> = misskeyUser
      ? approve
        ? this.misskeyApi.acceptFollowRequest(misskeyUser)
        : this.misskeyApi.rejectFollowRequest(misskeyUser)
      : approve
        ? this.api.authorizeFollowRequest(account.id)
        : this.api.rejectFollowRequest(account.id);
    request.subscribe({
      next: () => {
        this.items.update((items) =>
          items.filter((item) => item.type !== 'follow_request' || item.account.id !== account.id),
        );
        this.accountActionBusy.update((ids) => new Set([...ids].filter((id) => id !== account.id)));
      },
      error: () => {
        this.accountActionBusy.update((ids) => new Set([...ids].filter((id) => id !== account.id)));
        this.accountActionError.set(
          this.transloco.translate<string>('pages.notifications.requests.error'),
        );
      },
    });
  }

  label(type: string): string {
    switch (type) {
      case 'favourite':
        return this.transloco.translate<string>('pages.notifications.label.favourite');
      case 'reblog':
        return this.transloco.translate<string>('pages.notifications.label.reblog');
      case 'follow_request':
        return this.transloco.translate<string>('pages.notifications.label.followRequest');
      case 'follow':
        return this.transloco.translate<string>('pages.notifications.label.follow');
      case 'mention':
        return this.transloco.translate<string>('pages.notifications.label.mention');
      case 'status':
        return this.transloco.translate<string>('pages.notifications.label.status');
      // Bluesky reasons with no Mastodon type (see bluesky-notification-adapter).
      case 'verified':
        return this.transloco.translate<string>('pages.notifications.label.verified');
      case 'unverified':
        return this.transloco.translate<string>('pages.notifications.label.unverified');
      case 'contact-match':
        return this.transloco.translate<string>('pages.notifications.label.contactMatch');
      default:
        return type;
    }
  }
}
