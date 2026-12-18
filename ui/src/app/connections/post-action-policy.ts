import { inject, Injectable } from '@angular/core';
import { AnonymousCapabilities } from '../accounts/anonymous/anonymous-capabilities';
import { LocalModeration } from '../moderation/local-moderation';
import { Server } from '../platform/http/server';
import type { Status } from '../platform/api/models';
import { blueskyPostRef } from '../platform/api/post-reference';
import { isElizaId } from '../chat/eliza/eliza-identity';
import { BlueskySession } from './bluesky/bluesky-session';
import type { BskyRef } from './bluesky/bluesky-types';
import { PROVIDER_CAPS, type ProviderCapabilities } from './provider';

export type ActionDecision =
  | 'available'
  | 'login-bluesky'
  | 'login-mastodon'
  | 'blocked'
  | 'closed'
  | 'missing-reference'
  | 'foreign-server'
  | 'read-only'
  | 'restricted-visibility'
  | 'unsupported';

export type PostActions = Record<keyof ProviderCapabilities, ActionDecision>;

function all(decision: ActionDecision): PostActions {
  return { reply: decision, favourite: decision, reblog: decision };
}

export function actionCaps(actions: PostActions): ProviderCapabilities {
  return {
    reply: actions.reply === 'available',
    favourite: actions.favourite === 'available',
    reblog: actions.reblog === 'available',
  };
}

export function remoteMastodon(status: Status, home: string): boolean {
  if (status.provider !== 'anonymous-mastodon') return false;
  const ref = status.providerRef as { server?: string } | undefined;
  try {
    return !ref?.server || new URL(ref.server).origin !== new URL(home || location.origin).origin;
  } catch {
    return true;
  }
}

/** Resolve network writes on the original post. Local saves and link sharing
 * don't require the credentials or permissions of the post's authoring network. */
@Injectable({ providedIn: 'root' })
export class PostActionPolicy {
  private capabilities = inject(AnonymousCapabilities);
  private bluesky = inject(BlueskySession);
  private server = inject(Server);
  private moderation = inject(LocalModeration);

  forPost(post: Status): PostActions {
    const provider = post.provider ?? 'mastodon';
    if (post.id.startsWith('local:') || isElizaId(post.id))
      return { ...all('unsupported'), reply: 'available' };
    const supported = PROVIDER_CAPS[provider];
    if (!supported || !(supported.reply || supported.favourite || supported.reblog))
      return all('unsupported');
    if (post.account && this.moderation.isBlocked(post.account)) return all('blocked');
    if (provider === 'bluesky') {
      if (!this.bluesky.linked()) return all('login-bluesky');
      if (!blueskyPostRef(post)) return all('missing-reference');
      const ref = post.providerRef as BskyRef;
      return {
        ...all('available'),
        reply: ref.replyDisabled
          ? 'closed'
          : ref.replyRoot?.uri && ref.replyRoot.cid
            ? 'available'
            : 'missing-reference',
      };
    }
    if (provider === 'misskey') {
      if (!this.capabilities.canWriteMisskey) return all('read-only');
      if (!this.capabilities.canWriteNote(post)) return all('foreign-server');
    } else if (provider === 'mastodon' || provider === 'anonymous-mastodon') {
      if (!this.capabilities.canUseServerActions) return all('login-mastodon');
      if (remoteMastodon(post, this.server.baseUrl())) return all('foreign-server');
      if (provider === 'anonymous-mastodon') {
        const id = (post.providerRef as { statusId?: unknown } | undefined)?.statusId;
        if (typeof id !== 'string' || !id) return all('missing-reference');
      }
    } else return all('unsupported');
    const restricted = ['private', 'direct'].includes(post.visibility) && !post.reblogged;
    return {
      reply: supported.reply ? 'available' : 'unsupported',
      favourite: supported.favourite ? 'available' : 'unsupported',
      reblog: !supported.reblog
        ? 'unsupported'
        : restricted
          ? 'restricted-visibility'
          : 'available',
    };
  }
}
