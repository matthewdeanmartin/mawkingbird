import type { AccountKind } from '../../platform/session/auth';
import type { Status } from '../../platform/api/models';
import type { PartyMode } from '../videos/watch-party-prefs';
import type { ActionDecision } from '../../connections/post-action-policy';

export function supportsPartyTags(kind: AccountKind | null): boolean {
  return kind === 'mastodon' || kind === 'anonymous';
}

/** The network that owns a post is independent of the video host and party server. */
export function watchConversation(options: {
  root: Status | null;
  kind: AccountKind | null;
  decision: ActionDecision;
  canReply: boolean;
  canRefreshReplies: boolean;
  youtube: boolean;
}) {
  const { root, kind, decision, canReply, canRefreshReplies, youtube } = options;
  const tags = supportsPartyTags(kind);
  const modes: PartyMode[] = [];
  if (root) modes.push('replies');
  if (tags) modes.push('hashtag');
  if (root && tags) modes.push('both');
  if (youtube) modes.push('youtube');

  let reply: 'login-bluesky' | 'bluesky' | 'closed' | 'mastodon' | 'none' = 'none';
  if (root?.provider === 'bluesky') {
    if (decision === 'available') reply = 'bluesky';
    if (decision === 'login-bluesky' || decision === 'closed') reply = decision;
  } else if (
    root &&
    canReply &&
    kind === 'mastodon' &&
    decision === 'available' &&
    (!root.provider || root.provider === 'mastodon')
  ) {
    reply = 'mastodon';
  }
  return { modes, tags, reply, refreshReplies: !!root && canRefreshReplies };
}
