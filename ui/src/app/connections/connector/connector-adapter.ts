import { Account, MediaAttachment, PreviewCard, Status } from '../../platform/api/models';
import { WireAccount, WireMedia, WirePost } from './connector-types';
import type { ConnectorRef } from './connector-ref';

/**
 * Connector posts as Mastodon-shaped Status objects, so nothing outside
 * `connections/connector/` learns that a connector exists.
 *
 * Ids are namespaced `cx:<connectorKey>:p:<postId>` and `cx:<key>:u:<accountId>`,
 * so a connector id can never collide with a Mastodon id in an id-keyed cache.
 *
 * Every field comes from a program on the user's computer that we did not
 * write. Text is plain and always escaped; URLs that are not https are
 * dropped; a post without an id, date or author is dropped entirely.
 */

export const CONNECTOR_ID_PREFIX = 'cx:';

export interface AdaptContext {
  key: string;
  badge: string;
  capabilities?: readonly string[];
}

export function connectorPostId(key: string, id: string): string {
  return `${CONNECTOR_ID_PREFIX}${key}:p:${id}`;
}

export function connectorAccountId(key: string, id: string): string {
  return `${CONNECTOR_ID_PREFIX}${key}:u:${id}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function https(raw: unknown): string {
  if (typeof raw !== 'string' || raw.length > 2048) return '';
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

function str(raw: unknown, max: number): string {
  return typeof raw === 'string' ? raw.slice(0, max) : '';
}

function count(raw: unknown): number {
  return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : 0;
}

function isoDate(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const ms = Date.parse(raw);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

// URLs first, so the `#` and `@` inside a URL are not taken as tags or mentions.
const TOKEN = /(https:\/\/[^\s<>"]+)|(^|[^\w])([@#])([\p{L}\p{N}_]{1,64})/gu;

/** One line of plain text with URLs linked and tags and mentions marked. */
function renderLine(line: string): string {
  let out = '';
  let last = 0;
  for (const match of line.matchAll(TOKEN)) {
    out += escapeHtml(line.slice(last, match.index));
    last = match.index + match[0].length;
    if (match[1]) {
      // Trailing punctuation belongs to the sentence, not the link.
      const trimmed = match[1].replace(/[.,;:!?)\]]+$/, '');
      const href = https(trimmed);
      out += href
        ? `<a href="${escapeHtml(href)}" target="_blank" rel="nofollow noopener noreferrer">${escapeHtml(trimmed)}</a>`
        : escapeHtml(trimmed);
      out += escapeHtml(match[1].slice(trimmed.length));
    } else {
      const cls = match[3] === '#' ? 'hashtag' : 'mention';
      out += `${escapeHtml(match[2])}<span class="${cls}">${escapeHtml(match[3] + match[4])}</span>`;
    }
  }
  return out + escapeHtml(line.slice(last));
}

/** Plain text as Mastodon-style paragraphs. */
export function renderConnectorText(text: string): string {
  if (!text.trim()) return '';
  return text
    .split(/\n{2,}/)
    .map((p) => `<p>${p.split('\n').map(renderLine).join('<br />')}</p>`)
    .join('');
}

export function toConnectorAccount(wire: WireAccount, ctx: AdaptContext): Account | null {
  const id = str(wire.id, 200);
  const handle = str(wire.handle, 100).replace(/^@/, '');
  if (!id || !handle) return null;
  const url = https(wire.url);
  // `https()` already parsed it, so this cannot throw.
  const host = url ? new URL(url).host : '';
  const avatar = https(wire.avatarUrl);
  const header = https(wire.headerUrl);
  const bio = str(wire.bio, 4000);
  return {
    id: connectorAccountId(ctx.key, id),
    username: handle,
    acct: host ? `${handle}@${host}` : handle,
    display_name: str(wire.displayName, 200) || handle,
    note: bio ? `<p>${renderLine(bio)}</p>` : '',
    url,
    avatar,
    avatar_static: avatar,
    header,
    header_static: header,
    followers_count: count(wire.followersCount),
    following_count: count(wire.followingCount),
    statuses_count: count(wire.postsCount),
    created_at: isoDate(wire.createdAt) ?? undefined,
    bot: false,
    locked: wire.protected === true,
    fields: [],
  };
}

const MEDIA_TYPES: Record<string, string> = {
  MEDIA_KIND_IMAGE: 'image',
  MEDIA_KIND_VIDEO: 'video',
  MEDIA_KIND_GIF: 'gifv',
  MEDIA_KIND_AUDIO: 'audio',
};

function toMedia(media: WireMedia[] | undefined, postId: string): MediaAttachment[] {
  if (!Array.isArray(media)) return [];
  const out: MediaAttachment[] = [];
  media.slice(0, 8).forEach((m, index) => {
    const type = MEDIA_TYPES[str(m?.kind, 40)];
    const url = https(m?.url);
    if (!type || !url) return;
    const width = count(m.width) || undefined;
    const height = count(m.height) || undefined;
    out.push({
      id: `${postId}#${index}`,
      type,
      url,
      preview_url: https(m.previewUrl) || (type === 'image' ? url : ''),
      description: str(m.description, 1500) || null,
      ...(width && height && { meta: { original: { width, height, aspect: width / height } } }),
    });
  });
  return out;
}

function toCard(post: WirePost): PreviewCard | null {
  const url = https(post.card?.url);
  if (!url) return null;
  return {
    url,
    title: str(post.card?.title, 300),
    description: str(post.card?.description, 1000),
    type: 'link',
    provider_name: '',
    image: https(post.card?.imageUrl) || null,
  };
}

/**
 * A connector post as a Status, or null when it is unusable.
 *
 * Posts by protected accounts are dropped: Home is a public reading surface
 * and a connector should not have sent them.
 */
export function toConnectorStatus(post: WirePost, ctx: AdaptContext, depth = 0): Status | null {
  if (!post || typeof post !== 'object') return null;
  const id = str(post.id, 200);
  const createdAt = isoDate(post.createdAt);
  const account = post.author ? toConnectorAccount(post.author, ctx) : null;
  if (!id || !createdAt || !account || account.locked) return null;

  // One level of nesting, as the protocol says; deeper chains are dropped.
  const reblog =
    depth === 0 && post.repostOf ? toConnectorStatus(post.repostOf, ctx, depth + 1) : null;
  if (depth === 0 && post.repostOf && !reblog) return null;
  const quoted =
    depth === 0 && !reblog && post.quote ? toConnectorStatus(post.quote, ctx, depth + 1) : null;
  const statusId = connectorPostId(ctx.key, id);
  const replyTo = str(post.inReplyToPostId, 200);
  const replyToAccount = str(post.inReplyToAccountId, 200);

  return {
    provider: 'connector',
    providerRef: {
      connector: ctx.key,
      badge: ctx.badge,
      postId: id,
      accountId: str(post.author?.id, 200),
      canOpenPost: ctx.capabilities?.includes('CAPABILITY_POST') === true,
      canOpenAccount: ctx.capabilities?.includes('CAPABILITY_ACCOUNT') === true,
    } satisfies ConnectorRef,
    id: statusId,
    created_at: createdAt,
    edited_at: null,
    content: reblog ? '' : renderConnectorText(str(post.text, 20_000)),
    spoiler_text: str(post.spoilerText, 500),
    visibility: 'public',
    url: https(post.url) || null,
    account,
    reblog,
    quote: quoted ? { state: 'accepted', quoted_status: quoted } : null,
    in_reply_to_id: replyTo ? connectorPostId(ctx.key, replyTo) : null,
    in_reply_to_account_id: replyToAccount ? connectorAccountId(ctx.key, replyToAccount) : null,
    replies_count: count(post.repliesCount),
    reblogs_count: count(post.repostsCount),
    favourites_count: count(post.likesCount),
    favourited: false,
    reblogged: false,
    bookmarked: false,
    muted: false,
    pinned: false,
    sensitive: post.sensitive === true,
    poll: null,
    quote_approval_policy: null,
    language: str(post.language, 35) || null,
    media_attachments: reblog ? [] : toMedia(post.media, statusId),
    card: reblog ? null : toCard(post),
  };
}
