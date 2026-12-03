import { directAudioUrl, locItemIds } from '../audio-embeds/linked-audio';
import { externalMedia } from '../audio-embeds/providers';
import { Status } from '../../platform/api/models';

/** Lines such as `3. Title` or `3) Title` number distinct playlist entries. */
const NUMBERED = /^\s*\d{1,3}[.)]\s+/;

/** Whether a link can name a recording: a playable file, an LoC item or an audio player. */
export function audioLink(href: string): boolean {
  return (
    !!directAudioUrl(href) || locItemIds(href).length > 0 || externalMedia(href)?.type === 'audio'
  );
}

/** Text lines of a post, each with the links it contains. */
function lines(post: Status): { text: string; links: string[] }[] {
  const html = (post.content ?? '').replace(/<br\s*\/?>|<\/p>/gi, '\n');
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const result: { text: string; links: string[] }[] = [{ text: '', links: [] }];
  const walk = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      const parts = (node.textContent ?? '').split('\n');
      parts.forEach((part, index) => {
        if (index) result.push({ text: '', links: [] });
        result.at(-1)!.text += part;
      });
    } else if (node instanceof HTMLAnchorElement) {
      const href = node.getAttribute('href');
      if (href) result.at(-1)!.links.push(href);
      result.at(-1)!.text += node.textContent ?? '';
    } else node.childNodes.forEach(walk);
  };
  doc.body.childNodes.forEach(walk);
  return result;
}

/**
 * Distinct recordings in one post. Each audio attachment is one. Links are
 * usually alternatives for the same song (Spotify, Apple, Bandcamp…), so all
 * the post's audio links count once — unless they sit on numbered lines, the
 * shape of a written playlist, where each numbered line is its own entry.
 */
export function postRecordings(post: Status): string[] {
  const own = post.reblog ?? post;
  // A playlist reply that quotes the original post holds that post's recordings.
  if (own.quote?.quoted_status && !own.media_attachments.some((media) => media.type === 'audio'))
    return postRecordings(own.quote.quoted_status);
  const keys = own.media_attachments
    .filter((media) => media.type === 'audio')
    .map((media) => `media:${media.url || media.id}`);
  const loose: string[] = [];
  // `3. Title` alone on a line claims the link on the line after it.
  let numbered = false;
  for (const line of lines(own)) {
    const audio = line.links.filter(audioLink);
    const isNumbered = NUMBERED.test(line.text);
    if (!audio.length) {
      if (line.text.trim()) numbered = isNumbered;
      continue;
    }
    if (isNumbered || numbered) keys.push(`link:${audio[0]}`);
    else loose.push(...audio);
    numbered = false;
  }
  // The preview card repeats one of the post's links; it never adds an entry.
  if (loose.length) keys.push(`link:${[...loose].sort()[0]}`);
  else if (!keys.length && own.card?.url && audioLink(own.card.url))
    keys.push(`link:${own.card.url}`);
  return keys;
}

export interface PlaylistThread {
  root: Status;
  posts: Status[];
  recordings: number;
}

/**
 * Group an account's own posts into self-reply threads and keep those holding
 * at least two distinct recordings: no hashtag or marker is required.
 */
export function playlistThreads(statuses: readonly Status[], accountId: string): PlaylistThread[] {
  const own = statuses.filter((post) => !post.reblog && post.account.id === accountId);
  const byId = new Map(own.map((post) => [post.id, post]));
  const children = new Map<string, Status[]>();
  for (const post of own) {
    const parent = post.in_reply_to_id;
    if (parent && post.in_reply_to_account_id === accountId && byId.has(parent))
      children.set(parent, [...(children.get(parent) ?? []), post]);
  }
  const threads: PlaylistThread[] = [];
  for (const root of own) {
    if (root.in_reply_to_id && byId.has(root.in_reply_to_id)) continue;
    if (root.in_reply_to_id && root.in_reply_to_account_id !== accountId) continue;
    const posts = [root];
    for (const post of posts)
      posts.push(
        ...(children.get(post.id) ?? []).sort((a, b) => a.created_at.localeCompare(b.created_at)),
      );
    const recordings = new Set(posts.flatMap(postRecordings)).size;
    if (recordings >= 2) threads.push({ root, posts, recordings });
  }
  return threads;
}

/** Root post text for a published playlist. Plain text: the server links nothing else. */
export function rootText(
  name: string,
  description: string,
  count: number,
  label: string,
  player = '',
): string {
  return [name.trim(), description.trim(), label.replace('{{count}}', String(count)), player]
    .filter(Boolean)
    .join('\n\n');
}

/**
 * A playlist reply that credits the original post: its title and author. The
 * post itself is quoted beside it, so its art, words and replies travel along;
 * `link` is set only when it cannot be quoted, so the reply still leads there.
 */
export function quoteEntryText(index: number, title: string, acct: string, link = ''): string {
  const name = title.replace(/\s+/g, ' ').trim().slice(0, 200);
  return [`${index + 1}. ${name}${acct ? ` · @${acct}` : ''}`, link].filter(Boolean).join('\n');
}

/** One reply per entry: a numbered title line, then the link. */
export function entryText(index: number, title: string, url: string): string {
  const name = title.replace(/\s+/g, ' ').trim().slice(0, 200);
  return `${index + 1}. ${name || url}\n${url}`;
}

/** Bluesky's post limit, in graphemes. */
export const BLUESKY_POST_LIMIT = 300;

function graphemes(text: string): string[] {
  return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map(
    (part) => part.segment,
  );
}

/** A long link as Bluesky shows one: no scheme, cut short, with the whole address behind it. */
export function shortLink(url: string, length = 32): string {
  const bare = url.replace(/^https?:\/\//i, '');
  const parts = graphemes(bare);
  return parts.length > length ? `${parts.slice(0, length - 1).join('')}…` : bare;
}

/** A Bluesky link facet over `text`'s first occurrence of `shown`, pointing at `url`. */
export function linkFacet(
  text: string,
  shown: string,
  url: string,
): { index: { byteStart: number; byteEnd: number }; features: { $type: string; uri: string }[] }[] {
  const at = text.indexOf(shown);
  if (at < 0 || !shown) return [];
  const encoder = new TextEncoder();
  const byteStart = encoder.encode(text.slice(0, at)).length;
  return [
    {
      index: { byteStart, byteEnd: byteStart + encoder.encode(shown).length },
      features: [{ $type: 'app.bsky.richtext.facet#link', uri: url }],
    },
  ];
}

/** `text` cut to `limit` graphemes with an ellipsis; unchanged when it fits. */
export function clip(text: string, limit: number): string {
  const parts = graphemes(text);
  return parts.length > limit ? `${parts.slice(0, Math.max(0, limit - 1)).join('')}…` : text;
}

/**
 * A Bluesky playlist root: name, description, the label and a short link that
 * plays it here. Bluesky posts cannot be edited, so the label carries no track
 * count, and the description gives way first when the post would be too long.
 */
export function blueskyRootText(
  name: string,
  description: string,
  label: string,
  player: string,
): { text: string; shown: string } {
  const shown = player ? shortLink(player) : '';
  const fixed = [label, shown].filter(Boolean).join('\n\n');
  const title = clip(name.trim(), 120);
  const room = BLUESKY_POST_LIMIT - graphemes(`${title}\n\n\n\n${fixed}`).length;
  const about = description.trim() && room > 10 ? clip(description.trim(), room) : '';
  return { text: [title, about, fixed].filter(Boolean).join('\n\n'), shown };
}

/** A Bluesky playlist reply, with its link (if any) shortened to fit. */
export function blueskyEntryText(
  index: number,
  title: string,
  acct: string,
  url: string,
): { text: string; shown: string } {
  const shown = url ? shortLink(url) : '';
  const head = `${index + 1}. `;
  const byline = acct ? ` · @${acct}` : '';
  const room =
    BLUESKY_POST_LIMIT - graphemes(`${head}${byline}${shown ? `\n${shown}` : ''}`).length;
  const name = clip(title.replace(/\s+/g, ' ').trim() || shown, Math.max(1, room));
  return { text: [`${head}${name}${byline}`, shown].filter(Boolean).join('\n'), shown };
}
