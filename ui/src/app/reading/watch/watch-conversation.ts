import type { AccountKind } from '../../platform/session/auth';
import type { Status } from '../../platform/api/models';
import type { PartyMode } from '../videos/watch-party-prefs';
import type { BskyRef } from '../../connections/bluesky/bluesky-types';

export function supportsPartyTags(kind: AccountKind | null): boolean {
  return kind === 'mastodon' || kind === 'anonymous';
}

/** The network that owns a post is independent of the video host and party server. */
export function watchConversation(options: {
  root: Status | null;
  kind: AccountKind | null;
  linked: boolean;
  canReply: boolean;
  canRefreshReplies: boolean;
  youtube: boolean;
}) {
  const { root, kind, linked, canReply, canRefreshReplies, youtube } = options;
  const tags = supportsPartyTags(kind);
  const modes: PartyMode[] = [];
  if (root) modes.push('replies');
  if (tags) modes.push('hashtag');
  if (root && tags) modes.push('both');
  if (youtube) modes.push('youtube');

  const ref = root?.providerRef as BskyRef | undefined;
  const reply =
    root?.provider === 'bluesky'
      ? !linked
        ? 'login-bluesky'
        : ref?.uri && ref.cid && ref.replyRoot?.uri && ref.replyRoot.cid && !ref.replyDisabled
          ? 'bluesky'
          : 'closed'
      : canReply && kind === 'mastodon'
        ? 'mastodon'
        : 'none';
  return { modes, tags, reply, refreshReplies: !!root && canRefreshReplies };
}
