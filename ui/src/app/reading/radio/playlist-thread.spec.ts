import { describe, expect, it } from 'vitest';
import { Status } from '../../platform/api/models';
import {
  BLUESKY_POST_LIMIT,
  blueskyEntryText,
  blueskyRootText,
  entryText,
  linkFacet,
  playlistThreads,
  postRecordings,
  rootText,
  shortLink,
} from './playlist-thread';

let next = 0;
function post(content: string, extra: Partial<Status> = {}): Status {
  return {
    id: String(++next),
    content,
    account: { id: 'me' },
    media_attachments: [],
    created_at: `2026-10-27T00:00:${String(next).padStart(2, '0')}Z`,
    ...extra,
  } as unknown as Status;
}

describe('playlist threads', () => {
  it('counts one song shared on several services as one recording', () => {
    expect(
      postRecordings(
        post(
          '<p>New single!</p><p><a href="https://open.spotify.com/track/a">Spotify</a><br><a href="https://music.apple.com/us/album/x/1?i=2">Apple</a><br><a href="https://soundcloud.com/me/single">SoundCloud</a></p>',
        ),
      ),
    ).toHaveLength(1);
  });

  it('counts numbered lines, attachments and files as separate recordings', () => {
    expect(
      postRecordings(
        post(
          '<p>1. One <a href="https://a.example/1.mp3">x</a><br>2) Two <a href="https://soundcloud.com/me/two">y</a></p>',
          {
            media_attachments: [{ id: 'm', type: 'audio', url: 'https://f.example/m.mp3' }],
          } as Partial<Status>,
        ),
      ),
    ).toHaveLength(3);
    expect(
      postRecordings(post('<p>Just words <a href="https://example.org/">link</a></p>')),
    ).toEqual([]);
  });

  it('pairs a numbered title line with the link on the next line', () => {
    expect(
      postRecordings(
        post(
          '<p>1. One<br><a href="https://a.example/1.mp3">https://a.example/1.mp3</a><br>2. Two<br><a href="https://a.example/2.mp3">https://a.example/2.mp3</a></p>',
        ),
      ),
    ).toHaveLength(2);
  });

  it('finds self-reply threads with two or more recordings and ignores others', () => {
    const root = post('<p>Sea songs</p>');
    const one = post('<p>1. A <a href="https://a.example/a.mp3">a</a></p>', {
      in_reply_to_id: root.id,
      in_reply_to_account_id: 'me',
    });
    const two = post('<p>2. B <a href="https://a.example/b.mp3">b</a></p>', {
      in_reply_to_id: one.id,
      in_reply_to_account_id: 'me',
    });
    const single = post('<p><a href="https://a.example/c.mp3">c</a></p>');
    const reply = post('<p><a href="https://a.example/d.mp3">d</a></p>', {
      in_reply_to_id: 'someone-else',
      in_reply_to_account_id: 'other',
    });
    const boosted = post('', { reblog: root });
    const threads = playlistThreads([two, single, reply, one, root, boosted], 'me');
    expect(threads.map((thread) => thread.root.id)).toEqual([root.id]);
    expect(threads[0].posts.map((item) => item.id)).toEqual([root.id, one.id, two.id]);
    expect(threads[0].recordings).toBe(2);
  });

  it('writes a named root and numbered one-track replies', () => {
    expect(rootText(' Sea songs ', '', 3, '{{count}} tracks')).toBe('Sea songs\n\n3 tracks');
    expect(entryText(1, '  Blow  the man ', 'https://a.example/b.mp3')).toBe(
      '2. Blow the man\nhttps://a.example/b.mp3',
    );
  });
});

describe('Bluesky playlist text', () => {
  const count = (text: string) =>
    [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].length;

  it('shows a long link short, with the whole address behind it', () => {
    const url = 'https://mawkingbird.com/playlists/shared?post=https%3A%2F%2Fbsky.app%2Fprofile';
    const shown = shortLink(url);
    expect(shown).toBe('mawkingbird.com/playlists/share…');
    const text = `Mix\n\n${shown}`;
    expect(linkFacet(text, shown, url)).toEqual([
      {
        index: { byteStart: 5, byteEnd: 5 + new TextEncoder().encode(shown).length },
        features: [{ $type: 'app.bsky.richtext.facet#link', uri: url }],
      },
    ]);
    expect(linkFacet('no link here', shown, url)).toEqual([]);
  });

  it('fits the root in one post, cutting the description first', () => {
    const root = blueskyRootText(
      'Sea songs',
      'Shanties and more. '.repeat(40),
      'One track per reply. Play them in order:',
      'https://mawkingbird.com/playlists/shared?post=x',
    );
    expect(count(root.text)).toBeLessThanOrEqual(BLUESKY_POST_LIMIT);
    expect(root.text.startsWith('Sea songs\n\nShanties')).toBe(true);
    expect(root.text.endsWith(root.shown)).toBe(true);
  });

  it('numbers a reply and cuts a long title to fit', () => {
    expect(blueskyEntryText(0, 'Song', 'singer.bsky.social', '').text).toBe(
      '1. Song · @singer.bsky.social',
    );
    const long = blueskyEntryText(4, 'x'.repeat(400), 'a@b.example', 'https://b.example/@a/1');
    expect(count(long.text)).toBeLessThanOrEqual(BLUESKY_POST_LIMIT);
    expect(long.text.endsWith('\nb.example/@a/1')).toBe(true);
    expect(long.text.startsWith('5. xxx')).toBe(true);
  });
});
