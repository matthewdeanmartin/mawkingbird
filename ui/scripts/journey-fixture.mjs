// Run the shipped app, router, storage, media elements and HTTP clients.
// Fulfil every request locally, including the OAuth issuer and remote embeds.
import { createRequire } from 'node:module';
import { test as base, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export { expect };
const root = path.resolve(import.meta.dirname, '../dist-mockingbird/browser');
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.html': 'text/html',
  '.wasm': 'application/wasm',
};
export const home = 'https://social.example';
export const uri = 'at://did:plc:bbbbbbbbbbbbbbbbbbbbbbbb/app.bsky.feed.post/clip';
const me = {
  id: '1',
  username: 'reader',
  acct: 'reader',
  display_name: 'Garden Reader',
  url: home + '/@reader',
  avatar: '',
  avatar_static: '',
  header: '',
  header_static: '',
  note: '',
  emojis: [],
  fields: [],
  followers_count: 5,
  following_count: 12,
  statuses_count: 30,
  locked: false,
  bot: false,
  created_at: '2024-01-01T00:00:00Z',
  source: { privacy: 'public', sensitive: false, language: 'en', note: '', fields: [] },
};
const author = {
  ...me,
  id: '2',
  acct: 'piper',
  username: 'piper',
  display_name: 'Piper',
  url: home + '/@piper',
};
function status(id, text, extra = {}) {
  const url = author.url + '/' + id;
  return {
    id,
    account: author,
    created_at: new Date(Date.now() - (100 - Number(id)) * 1000).toISOString(),
    edited_at: null,
    content: '<p>' + text + '</p>',
    url,
    uri: url,
    visibility: 'public',
    sensitive: false,
    spoiler_text: '',
    mentions: [],
    emojis: [],
    tags: [],
    media_attachments: [],
    reblog: null,
    in_reply_to_id: null,
    in_reply_to_account_id: null,
    favourited: false,
    reblogged: false,
    bookmarked: false,
    favourites_count: 0,
    reblogs_count: 0,
    replies_count: 0,
    ...extra,
  };
}
const video = 'RIGOIVIPWAE';
const youtube = 'https://www.youtube.com/watch?v=' + video;
function recording(id, description) {
  return status(id, description, {
    media_attachments: [
      {
        id: 'audio-' + id,
        type: 'audio',
        description,
        url: home + '/' + id + '.wav',
        preview_url: null,
        meta: { original: { duration: 30 } },
      },
    ],
  });
}
function wav() {
  const data = Buffer.alloc(44 + 8000 * 30);
  data.write('RIFF');
  data.writeUInt32LE(data.length - 8, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(8000, 24);
  data.writeUInt32LE(8000, 28);
  data.writeUInt16LE(1, 32);
  data.writeUInt16LE(8, 34);
  data.write('data', 36);
  data.writeUInt32LE(data.length - 44, 40);
  data.fill(128, 44);
  return data;
}
export const test = base.extend({
  linked: [false, { option: true }],
  garden: async ({ context, page, linked, baseURL }, use, testInfo) => {
    const posts = [
      status('99', 'Morning field notes'),
      recording('98', 'Dawn chorus'),
      status(
        '95',
        'Starlings above town <a href="https://www.youtube.com/watch?v=abcdefghijk">Second film</a>',
      ),
      status('97', 'Herons in flight <a href="' + youtube + '">Watch the herons</a>'),
      recording('96', 'Evening crickets'),
    ];
    const replies = [
      status('90', 'What a beautiful morning', {
        in_reply_to_id: '99',
        in_reply_to_account_id: '2',
      }),
    ];
    const trail = [],
      writes = [],
      errors = [],
      timeline = [];
    const clip = {
      uri,
      cid: 'clip-cid',
      author: {
        did: 'did:plc:bbbbbbbbbbbbbbbbbbbbbbbb',
        handle: 'artist.test',
        displayName: 'River Films',
      },
      indexedAt: new Date().toISOString(),
      record: {
        $type: 'app.bsky.feed.post',
        text: 'River birds on film. Field notes from the wetlands. We arrived at sunrise and watched a pair of herons land on the far bank. Later the tide turned and the birds began to feed in the shallows. Look closely at the willow branches by the water. The last scene shows a kingfisher.',
        createdAt: new Date().toISOString(),
      },
      replyCount: 0,
      repostCount: 0,
      likeCount: 0,
      viewer: {},
      embed: {
        $type: 'app.bsky.embed.external#view',
        external: { uri: youtube, title: 'Kingfisher', description: 'A short film' },
      },
    };
    const audio = wav();
    let film;
    page.on('pageerror', (err) => errors.push(err.message));
    await context.routeWebSocket('**/*', (socket) => socket.onMessage(() => {}));
    await context.route('**/*', async (route) => {
      const req = route.request(),
        url = new URL(req.url()),
        p = url.pathname;
      if (url.origin === baseURL && !p.startsWith('/api/')) {
        if (p === '/seed')
          return route.fulfill({
            contentType: 'text/html',
            body: '<!doctype html><title>Setup</title>',
          });
        const asset = req.isNavigationRequest() ? 'index.html' : decodeURIComponent(p.slice(1));
        const file = path.resolve(root, asset);
        if (!file.startsWith(root + path.sep)) return route.abort();
        try {
          const body = await readFile(file);
          return route.fulfill({
            body,
            contentType: types[path.extname(file)] ?? 'application/octet-stream',
          });
        } catch {
          return route.fulfill({ status: 404 });
        }
      }
      const headers = {
        'access-control-allow-origin': baseURL,
        'access-control-allow-methods': 'GET,POST,OPTIONS,DELETE',
        'access-control-allow-headers': req.headers()['access-control-request-headers'] ?? '*',
        'access-control-expose-headers': 'Link',
        'access-control-allow-credentials': 'true',
      };
      if (req.method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
      if (
        req.headers().authorization &&
        url.origin !== home &&
        url.hostname !== 'fixture.bsky.test'
      )
        errors.push('Credential on ' + url.hostname);
      const json = (body) => route.fulfill({ headers, json: body });
      trail.push(req.method() + ' ' + url.hostname + p);
      if (p.endsWith('.webm') && film)
        return route.fulfill({ headers, contentType: 'video/webm', body: film });
      if (p.endsWith('.wav')) {
        const start = Number(req.headers().range?.match(/bytes=(\d+)/)?.[1] ?? 0);
        return route.fulfill({
          headers: {
            ...headers,
            'accept-ranges': 'bytes',
            'content-range': 'bytes ' + start + '-' + (audio.length - 1) + '/' + audio.length,
          },
          status: 206,
          contentType: 'audio/wav',
          body: audio.subarray(start),
        });
      }
      if (url.hostname === 'www.youtube-nocookie.com' && p.startsWith('/embed/'))
        return route.fulfill({ contentType: 'text/html', body: '<title>Offline player</title>' });
      if (req.method() !== 'GET' && (p.startsWith('/api/') || p.startsWith('/xrpc/')))
        writes.push({
          host: url.hostname,
          path: p,
          body: req.postData() ? req.postDataJSON() : null,
          auth: req.headers().authorization,
        });
      if (p.startsWith('/xrpc/')) {
        if (p.endsWith('.getPostThread') && url.searchParams.get('uri') !== uri)
          return route.fulfill({ headers, status: 404 });
        if (p.endsWith('.getPostThread'))
          return json({
            thread: { $type: 'app.bsky.feed.defs#threadViewPost', post: clip, replies: [] },
          });
        if (p.endsWith('.getTimeline')) {
          timeline.push(url.searchParams.get('cursor'));
          if (url.searchParams.get('cursor') === 'older') return json({ feed: [{ post: clip }] });
          // Following hides replies addressed to strangers, but has another page.
          const parent = {
            uri: 'at://did:plc:cccccccccccccccccccccccc/app.bsky.feed.post/foreign',
            cid: 'foreign',
          };
          return json({
            cursor: 'older',
            feed: [
              {
                post: {
                  ...clip,
                  uri: uri + 'reply',
                  record: {
                    ...clip.record,
                    text: 'Unfollowed side conversation',
                    reply: { parent, root: parent },
                  },
                },
              },
            ],
          });
        }
        if (p.endsWith('.getPreferences')) return json({ preferences: [] });
        if (p.endsWith('.createRecord'))
          return json({
            uri: 'at://did:plc:aaaaaaaaaaaaaaaaaaaaaaaa/' + writes.at(-1).body.collection + '/123',
            cid: 'created',
          });
        return json({ posts: [], notifications: [], feeds: [], count: 0 });
      }
      if (p.startsWith('/api/notes/')) {
        if (writes.at(-1)?.body?.noteId !== 'n1') return route.fulfill({ headers, status: 404 });
        const user = { id: 'u1', name: 'Rin', username: 'rin', host: null, avatarUrl: null };
        const note = {
          id: 'n1',
          text: 'From ' + url.hostname,
          createdAt: new Date().toISOString(),
          user,
          userId: user.id,
          visibility: 'public',
          replyId: null,
        };
        if (p.endsWith('/show')) return json(note);
        if (p.endsWith('/children'))
          return json([
            { ...note, id: 'n2', text: 'A local reply from ' + url.hostname, replyId: 'n1' },
          ]);
        return json([]);
      }
      if (url.origin === home && p.startsWith('/api/')) {
        if (p.endsWith('/verify_credentials') || p.endsWith('/accounts/1')) return json(me);
        if (p.includes('/instance'))
          return json({
            domain: 'social.example',
            title: 'Garden',
            version: '4.5.0',
            usage: { users: { active_month: 10 } },
            configuration: {
              statuses: { max_characters: 500 },
              media_attachments: { supported_mime_types: ['audio/wav'] },
            },
          });
        if (p.endsWith('/relationships'))
          return json([{ id: '2', following: true, followed_by: true }]);
        if (p.endsWith('/timelines/home')) return json(url.searchParams.has('max_id') ? [] : posts);
        if (p === '/api/v1/statuses' && req.method() === 'POST') {
          const body = writes.at(-1).body;
          const reply = status('100', body.status, {
            account: me,
            in_reply_to_id: body.in_reply_to_id,
            in_reply_to_account_id: '2',
          });
          replies.push(reply);
          return json(reply);
        }
        const match = p.match(/^\/api\/v1\/statuses\/(\d+)(?:\/(\w+))?$/);
        if (match) {
          const [, id, action] = match,
            post = posts.find((item) => item.id === id);
          if (action === 'context')
            return json({
              ancestors: [],
              descendants: replies.filter((r) => r.in_reply_to_id === id),
            });
          if (action === 'favourite' || action === 'unfavourite') {
            post.favourited = action === 'favourite';
            post.favourites_count = Number(post.favourited);
          }
          if (action === 'reblog' || action === 'unreblog') post.reblogged = action === 'reblog';
          if (action === 'bookmark' || action === 'unbookmark')
            post.bookmarked = action === 'bookmark';
          return json(post ?? replies.find((r) => r.id === id) ?? {});
        }
        return json([]);
      }
      return route.fulfill({ status: 404, headers });
    });
    await page.addInitScript(
      ({ baseURL, home, me }) => {
        if (location.origin !== baseURL || localStorage.getItem('mastodon_mock_token')) return;
        localStorage.setItem('mastodon_mock_token', 'garden');
        localStorage.setItem('mastodon_mock_account_mode', 'mastodon');
        localStorage.setItem('mastodon_mock_server', home);
        localStorage.setItem(
          'mastodon_mock_sessions',
          JSON.stringify([{ id: 'garden-session', account: me, server: home }]),
        );
        localStorage.setItem(
          'mastodon_mock_session_tokens',
          JSON.stringify({ 'garden-session': 'garden' }),
        );
      },
      { baseURL, home, me },
    );
    if (linked) await linkBluesky(page);
    await use({
      writes,
      posts,
      clip,
      timeline,
      async addVideo() {
        await page.goto('/seed');
        // Chromium creates a decodable clip locally. No binary fixture or codecs on the host.
        const bytes = await page.evaluate(async () => {
          const canvas = document.createElement('canvas');
          canvas.width = 160;
          canvas.height = 90;
          const ctx = canvas.getContext('2d');
          const stream = canvas.captureStream(15);
          const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8' });
          const data = new Promise(
            (resolve) => (recorder.ondataavailable = (e) => resolve(e.data)),
          );
          recorder.start();
          for (let frame = 0; frame < 40; frame++) {
            ctx.fillStyle = frame % 2 ? '#31534a' : '#427369';
            ctx.fillRect(0, 0, 160, 90);
            await new Promise((resolve) => setTimeout(resolve, 50));
          }
          recorder.stop();
          stream.getTracks().forEach((track) => track.stop());
          return Array.from(new Uint8Array(await (await data).arrayBuffer()));
        });
        film = Buffer.from(bytes);
        posts.unshift(
          status('100', 'A walk by the water', {
            media_attachments: [
              {
                type: 'video',
                id: 'walk',
                url: home + '/walk.webm',
                description: 'Estuary walk',
                preview_url: null,
                meta: { original: { width: 160, height: 90, duration: 2 } },
              },
            ],
          }),
        );
      },
    });
    if (testInfo.status !== testInfo.expectedStatus)
      console.log(
        page.url(),
        errors,
        trail.slice(-25),
        (
          await page
            .locator('body')
            .innerText()
            .catch(() => '')
        ).slice(0, 1500),
      );
    expect(errors).toEqual([]);
  },
});
// Seed the same OAuth SDK database as Lite, with a linked account instead of a primary.
async function linkBluesky(page) {
  await page.goto('/seed');
  const require = createRequire(import.meta.url);
  const { build } = createRequire(require.resolve('@angular/build/package.json'))('esbuild');
  const sdk = await build({
    stdin: {
      contents:
        "export {BlueskyOAuthDatabase} from './src/app/connections/bluesky/bluesky-oauth-client'; export {blueskyLoopbackClientId} from './src/app/connections/bluesky/bluesky-oauth-config'; export {WebcryptoKey} from '@atproto/oauth-client-browser';",
      resolveDir: path.resolve(import.meta.dirname, '..'),
    },
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'oauthFixture',
    platform: 'browser',
  });
  await page.addScriptTag({ content: sdk.outputFiles[0].text });
  const issuer = 'https://issuer.bsky.test';
  await page.route(issuer + '/.well-known/oauth-authorization-server', (route) =>
    route.fulfill({
      json: {
        issuer,
        client_id_metadata_document_supported: true,
        authorization_endpoint: issuer + '/authorize',
        token_endpoint: issuer + '/token',
        pushed_authorization_request_endpoint: issuer + '/par',
        scopes_supported: ['atproto'],
        token_endpoint_auth_methods_supported: ['none'],
        response_types_supported: ['code'],
        grant_types_supported: ['authorization_code', 'refresh_token'],
        dpop_signing_alg_values_supported: ['ES256'],
        code_challenge_methods_supported: ['S256'],
      },
    }),
  );
  await page.evaluate(
    async ({ issuer }) => {
      const id = oauthFixture.blueskyLoopbackClientId(location.origin + '/');
      const sessions = new oauthFixture.BlueskyOAuthDatabase(id).store('session');
      const account = { did: 'did:plc:aaaaaaaaaaaaaaaaaaaaaaaa', handle: 'reader.bsky.test' };
      await sessions.set(account.did, {
        dpopKey: await oauthFixture.WebcryptoKey.generate(['ES256']),
        authMethod: { method: 'none' },
        tokenSet: {
          sub: account.did,
          iss: issuer,
          aud: 'https://fixture.bsky.test',
          scope: 'atproto transition:generic transition:chat.bsky',
          token_type: 'DPoP',
          access_token: 'fixture-' + account.handle,
          expires_at: new Date(Date.now() + 3600000).toISOString(),
        },
      });

      const suffix =
        '_mastodon_' +
        btoa(
          ['mastodon', localStorage.getItem('mastodon_mock_server'), '1'].join(
            String.fromCharCode(0),
          ),
        ).replace(/=+$/, '');
      localStorage.setItem(
        'mockingbird_bsky_profile' + suffix,
        JSON.stringify({
          ...account,
          service: 'https://fixture.bsky.test',
          pdsUrl: 'https://fixture.bsky.test',
        }),
      );
      localStorage.setItem(
        'mockingbird_bsky_credentials' + suffix,
        JSON.stringify({ authMethod: 'oauth', connectedAt: Date.now() }),
      );
    },
    { issuer },
  );
}
