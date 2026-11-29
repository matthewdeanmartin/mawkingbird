// Production mobile-web journeys. The fixture is a real local HTTP server:
// Playwright request fulfillment can bypass offline mode and would hide failures.
import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const root = path.resolve(import.meta.dirname, '../dist-mockingbird/browser');
const mime = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};
let server;
let base;
let buildPath;
let actionFixture;
let failContext = false;
let translationFixture = false;
let newest = 60;
const requests = [];

const account = {
  id: '1',
  username: 'reader',
  acct: 'reader',
  display_name: 'Mall Reader',
  note: '',
  avatar: '',
  avatar_static: '',
  header: '',
  header_static: '',
  url: 'https://fixture.example/@reader',
  locked: false,
  bot: false,
  created_at: '2020-01-01T00:00:00Z',
  followers_count: 3,
  following_count: 4,
  statuses_count: 60,
  emojis: [],
  fields: [],
  source: { privacy: 'public', sensitive: false, language: 'en', note: '', fields: [] },
};
const otherAccount = {
  ...account,
  id: '2',
  username: 'other',
  acct: 'other',
  display_name: 'Other Reader',
};
function post(id, owner = account) {
  return {
    id: String(id),
    account: owner,
    content: `<p>Saved reading ${id}. A quiet moment in the mall. Private to ${owner.username}.</p>`,
    created_at: '2026-11-29T10:00:00Z',
    edited_at: null,
    spoiler_text: '',
    sensitive: false,
    visibility: 'public',
    url: `${base}/@reader/${id}`,
    uri: `${base}/statuses/${id}`,
    reblog: null,
    in_reply_to_id: null,
    replies_count: 1,
    reblogs_count: 0,
    favourites_count: 0,
    favourited: false,
    reblogged: false,
    bookmarked: false,
    muted: false,
    pinned: false,
    poll: null,
    emojis: [],
    mentions: [],
    tags: [],
    media_attachments: [],
  };
}

test.beforeAll(async () => {
  const html = await readFile(path.join(root, 'index.html'), 'utf8');
  buildPath = html.match(/<base href="(\/[^"]*)"/)?.[1] ?? '/';
  server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    requests.push(url.pathname + url.search);
    res.setHeader('Cache-Control', 'no-store');
    if (url.pathname === '/fixture-bootstrap') {
      res.setHeader('Content-Type', 'text/html');
      res.end('<!doctype html><title>Local fixture</title>');
      return;
    }
    if (url.pathname.startsWith('/api/')) {
      const owner = req.headers.authorization?.endsWith('lite-browser-other')
        ? otherAccount
        : account;
      res.setHeader('Content-Type', 'application/json');
      const action = await actionFixture?.(req, url);
      if (action !== undefined) {
        res.end(JSON.stringify(action));
        return;
      }
      let body = [];
      if (url.pathname.endsWith('/verify_credentials') || url.pathname === '/api/v1/accounts/1') {
        body = { ...owner, url: `${base}/@${owner.username}` };
      } else if (url.pathname === '/api/v2/search') {
        const spanish =
          url.searchParams.get('type') === 'statuses' &&
          url.searchParams.get('q') === 'aves language:es';
        body = {
          accounts: [],
          hashtags: [],
          statuses: spanish
            ? [{ ...post(71), content: '<p>🦜</p>', language: 'es' }]
            : [{ ...post(70), language: 'en' }],
        };
      } else if (translationFixture && url.pathname === '/api/v1/instance/translation_languages') {
        body = { es: ['en'], fr: ['en'] };
      } else if (translationFixture && url.pathname === '/api/v1/statuses/60/translate') {
        body = {
          content: '<p>The library opens tomorrow.</p>',
          spoiler_text: '',
          detected_source_language: 'es',
          provider: 'Local fixture',
        };
      } else if (translationFixture && url.pathname === '/api/v1/statuses/59/translate') {
        res.statusCode = 503;
        body = { error: 'Translator unavailable' };
      } else if (url.pathname.endsWith('/context')) {
        if (failContext) {
          res.statusCode = 503;
          body = { error: 'Temporary failure' };
        } else body = { ancestors: [post(61)], descendants: [post(59)] };
      } else if (/^\/api\/v1\/statuses\/\d+$/.test(url.pathname)) {
        body = post(url.pathname.split('/').at(-1));
      } else if (
        url.pathname === '/api/v1/timelines/home' ||
        url.pathname === '/api/v1/accounts/1/statuses'
      ) {
        const top = url.searchParams.has('max_id')
          ? Number(url.searchParams.get('max_id')) - 1
          : newest;
        body = Array.from({ length: Math.min(20, Math.max(0, top)) }, (_, i) =>
          post(top - i, owner),
        );
        if (translationFixture && top === 60) {
          Object.assign(body[0], { language: 'es', content: '<p>La biblioteca abre mañana.</p>' });
          Object.assign(body[1], {
            language: 'fr',
            content: '<p>La bibliothèque ouvre demain.</p>',
          });
        }
      } else if (/\/instance$/.test(url.pathname)) {
        body = {
          domain: new URL(base).host,
          uri: new URL(base).host,
          title: 'Local fixture',
          version: '4.4.0',
          configuration: { statuses: { max_characters: 500, max_media_attachments: 4 } },
        };
      } else if (url.pathname === '/api/v1/preferences') body = {};
      res.end(JSON.stringify(body));
      return;
    }
    try {
      const pathname = url.pathname.startsWith(buildPath)
        ? '/' + url.pathname.slice(buildPath.length)
        : url.pathname;
      let file = path.resolve(root, '.' + decodeURIComponent(pathname));
      if (!file.startsWith(root + path.sep)) file = path.join(root, 'index.html');
      try {
        if (!(await stat(file)).isFile()) file = path.join(root, 'index.html');
      } catch {
        file = path.join(root, 'index.html');
      }
      res.setHeader('Content-Type', mime[path.extname(file)] ?? 'application/octet-stream');
      res.end(await readFile(file));
    } catch {
      res.statusCode = 500;
      res.end();
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.afterAll(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});
test.beforeEach(async ({ page, context }) => {
  actionFixture = undefined;
  failContext = false;
  translationFixture = false;
  newest = 60;
  requests.length = 0;
  await context.route(
    (url) => url.origin !== base,
    (route) => route.abort(),
  );
  await page.goto(`${base}/fixture-bootstrap`);
  await page.evaluate((origin) => {
    localStorage.setItem('mastodon_mock_token', 'lite-browser-reader');
    localStorage.setItem('mastodon_mock_account_mode', 'mastodon');
    localStorage.setItem('mastodon_mock_server', origin);
  }, base);
});

async function openHome(page) {
  await page.goto(`${base}/m/home`);
  await expect(page.locator('app-lite-feed [data-lite-item]')).toHaveCount(20);
}

test('Lite Settings changes the interface language and Back restores the original-language search', async ({
  page,
}) => {
  await page.goto(`${base}/m/search?q=aves`);
  const gear = page.locator('header a[href="/m/settings"]');
  const written = page.locator('select[name="written"]');
  const facet = page.locator('.lite-facet select');
  await gear.click();
  await page.locator('app-language-select .language-trigger').click();
  await page.locator('app-language-select button[data-value="es"]').click();
  await page.goBack();
  await written.selectOption('es');
  await page.locator('.lite-search button[type="submit"]').click();
  await expect(page.locator('app-lite-search app-status-card')).toContainText('🦜');
  const searchCount = () => requests.filter((path) => path.startsWith('/api/v2/search?')).length;
  const beforeFacet = searchCount();
  await facet.selectOption('es');
  await expect(page).toHaveURL(/facet=es/);
  expect(searchCount()).toBe(beforeFacet);

  await gear.click();
  await page.locator('app-locale-picker .language-trigger').click();
  await page.locator('app-locale-picker button[data-value="ar"]').click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.goBack();
  await expect(written).toHaveValue('es');
  await expect(facet).toHaveValue('es');
  await expect(page.locator('.lite-search input')).toHaveValue('aves');
  await expect(page.locator('app-lite-search app-status-card')).toContainText('🦜');
});

test('phone profile, Inbox and private Chat work through the production entry point', async ({
  page,
}) => {
  const other = {
    ...otherAccount,
    url: base + '/@other',
    note: '<p>Community librarian</p>',
    locked: true,
  };
  const relationship = {
    id: other.id,
    following: false,
    requested: false,
    followed_by: false,
    muting: false,
    blocking: false,
  };
  let submitted;
  let approved = false;
  const dm = {
    ...post(100, account),
    visibility: 'direct',
    content: '<p>@other موعد المكتبة</p>',
    mentions: [{ id: other.id, acct: other.acct, username: other.username, url: other.url }],
  };
  actionFixture = async (req, url) => {
    switch (url.pathname) {
      case '/api/v1/accounts/2':
        return other;
      case '/api/v1/accounts/relationships':
        return [relationship];
      case '/api/v1/accounts/2/follow':
        relationship.requested = true;
        return relationship;
      case '/api/v1/notifications':
        return [
          ...(approved
            ? []
            : [{ id: '99', type: 'follow_request', account: other, created_at: dm.created_at }]),
          {
            id: '98',
            type: 'mention',
            account: other,
            status: post(61, other),
            created_at: dm.created_at,
          },
        ];
      case '/api/v1/follow_requests/2/authorize':
        approved = true;
        return relationship;
      case '/api/v2/search':
        return { accounts: [other], statuses: [], hashtags: [] };
      case '/api/v1/statuses':
        if (req.method !== 'POST') return undefined;
        {
          const chunks = [];
          for await (const part of req) chunks.push(part);
          submitted = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        }
        return submitted.in_reply_to_id ? { ...dm, id: '101', content: '<p>@other شكراً</p>' } : dm;
      case '/api/v1/statuses/100':
        return dm;
      case '/api/v1/statuses/100/context':
        return { ancestors: [], descendants: [] };
      case '/api/v1/statuses/101/context':
        return { ancestors: [dm], descendants: [] };
      default:
        return undefined;
    }
  };
  const lite = base + buildPath + 'm/';
  await page.goto(lite + 'search?q=library');
  await page.locator('app-lite-search a').filter({ hasText: 'Other Reader' }).click();
  await expect(page.locator('app-lite-profile')).toContainText('Community librarian');
  await page.getByRole('button', { name: 'Follow', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Requested', exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.locator('input[name="q"]')).toHaveValue('library');
  await page.locator('a[href$="/m/notifications"]').first().click();
  await page.getByRole('button', { name: 'Approve', exact: true }).click();
  await expect(
    page.locator('.lite-notification').filter({ hasText: 'Follow request approved.' }),
  ).toBeVisible();
  expect(approved).toBe(true);
  await page.locator('.lite-notification a[href$="/m/statuses/61"]').click();
  await expect(page.locator('app-lite-thread .focus')).toBeVisible();
  await page.goBack();
  await expect(page.locator('app-lite-notifications')).toBeVisible();
  await page.locator('header a[href$="/m/settings"]').click();
  await page.locator('app-locale-picker .language-trigger').click();
  await page.locator('app-locale-picker button[data-value="ar"]').click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.locator('a[href$="/m/conversations"]').first().click();
  await expect(page.locator('app-lite-conversations')).toContainText('لا توجد محادثات بعد.');
  await page.getByRole('link', { name: 'رسالة جديدة' }).click();
  const chat = page.locator('app-lite-chat-editor');
  await chat.locator('form input').fill('@other');
  await chat.locator('form button').click();
  await expect(chat).toContainText('إلى @other');
  await expect(chat).toContainText('الإرسال باسم @reader');
  await chat.locator('textarea').fill('@other موعد المكتبة');
  await chat.locator('button.compose-submit').click();
  await expect(page).toHaveURL(/message=100/);
  expect(submitted).toMatchObject({ visibility: 'direct', status: '@other موعد المكتبة' });
  await expect(page.locator('app-lite-private-thread app-status-card')).toContainText(
    'موعد المكتبة',
  );
  await chat.locator('textarea').fill('@other شكراً');
  await chat.locator('button.compose-submit').click();
  await expect(page).toHaveURL(/message=101/);
  expect(submitted).toMatchObject({
    visibility: 'direct',
    status: '@other شكراً',
    in_reply_to_id: '100',
  });
});

test('Bluesky-first phone journeys use Bluesky with no Mastodon account or requests', async ({
  page,
}) => {
  const me = {
    did: 'did:plc:aaaaaaaaaaaaaaaaaaaaaaaa',
    handle: 'reader.bsky.test',
    displayName: 'Lite Reader',
  };
  const alice = {
    did: 'did:plc:bbbbbbbbbbbbbbbbbbbbbbbb',
    handle: 'alice.bsky.test',
    displayName: 'Alice',
    description: 'Community librarian',
  };
  const cid = 'bafylitepost';
  const at = '2026-11-29T12:00:00.000Z';
  const uri = 'at://' + alice.did + '/app.bsky.feed.post/post1';
  const makePost = (text, id = uri, author = alice) => ({
    uri: id,
    cid,
    author,
    record: { $type: 'app.bsky.feed.post', text, langs: ['es'], createdAt: at },
    indexedAt: at,
  });
  const post = makePost('Aves del bosque');
  const saved = new Map([[uri, post]]);
  const mastodon = [],
    searches = [],
    timeline = [],
    sent = [],
    records = [];
  const convo = {
    id: 'private1',
    rev: '1',
    members: [me, alice],
    unreadCount: 0,
    status: 'accepted',
  };
  let following;
  let refuseMessage = true;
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
    async ({ me, alice, buildPath, issuer }) => {
      const id = oauthFixture.blueskyLoopbackClientId(new URL(buildPath, location.origin).href);
      const sessions = new oauthFixture.BlueskyOAuthDatabase(id).store('session');
      const profiles = {},
        credentials = {};
      for (const account of [me, alice]) {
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
        profiles[account.did] = {
          ...account,
          service: 'https://fixture.bsky.test',
          pdsUrl: 'https://fixture.bsky.test',
        };
        credentials[account.did] = { authMethod: 'oauth', connectedAt: Date.now() };
      }
      localStorage.clear();
      localStorage.setItem('mastodon_mock_account_mode', 'bluesky');
      localStorage.setItem('mockingbird_bsky_active_identity_did', me.did);
      localStorage.setItem('mockingbird_bsky_identity_profile', JSON.stringify(profiles));
      localStorage.setItem('mockingbird_bsky_identity_credentials', JSON.stringify(credentials));
    },
    { me, alice, buildPath, issuer },
  );
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (/\/api\/v[12]\//.test(u.pathname)) mastodon.push(u.pathname);
  });
  await page.route('**/xrpc/**', async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      method = url.pathname.split('/').at(-1),
      q = url.searchParams;
    let data = {};
    switch (method) {
      case 'app.bsky.feed.getTimeline':
        if (req.headers()['authorization'] === 'DPoP fixture-' + alice.handle) {
          data = { feed: [{ post: makePost('Second account Home', uri + '3') }] };
          break;
        }
        timeline.push(q.get('cursor'));
        data = q.has('cursor')
          ? { feed: [{ post: makePost('Página dos', uri + '2') }] }
          : { feed: [{ post }], cursor: 'opaque-next' };
        break;
      case 'app.bsky.feed.getPostThread':
        data = { thread: { post: saved.get(q.get('uri')) ?? post, replies: [] } };
        break;
      case 'app.bsky.feed.getPosts':
        data = { posts: q.getAll('uris').map((u) => saved.get(u) ?? post) };
        break;
      case 'app.bsky.feed.searchPosts':
        searches.push([q.get('q'), q.get('lang')]);
        data = { posts: [post] };
        break;
      case 'app.bsky.actor.searchActors':
        data = { actors: [alice] };
        break;
      case 'app.bsky.actor.getProfile':
        data = { ...(q.get('actor') === me.did ? me : alice), viewer: { following } };
        break;
      case 'app.bsky.feed.getAuthorFeed':
        data = { feed: [{ post }] };
        break;
      case 'app.bsky.notification.listNotifications':
        data = { notifications: [{ ...post, reason: 'mention', isRead: false }] };
        break;
      case 'app.bsky.actor.getPreferences':
        data = { preferences: [] };
        break;
      case 'chat.bsky.convo.listConvos':
        data = { convos: sent.length ? [convo] : [] };
        break;
      case 'chat.bsky.convo.getConvoForMembers':
        data = { convo };
        break;
      case 'chat.bsky.convo.getConvoMembers':
        data = { members: convo.members };
        break;
      case 'chat.bsky.convo.getMessages':
        data = { messages: [...sent].reverse() };
        break;
      case 'chat.bsky.convo.sendMessage': {
        if (refuseMessage) {
          refuseMessage = false;
          return route.fulfill({
            status: 400,
            json: { error: 'InvalidRequest', message: 'Fixture rejected send' },
          });
        }
        const body = req.postDataJSON();
        expect(body.convoId).toBe(convo.id);
        expect(req.headers()['atproto-proxy']).toContain('bsky_chat');
        const message = {
          id: 'dm' + sent.length,
          rev: '1',
          sender: { did: me.did },
          sentAt: at,
          text: body.message.text,
        };
        sent.push(message);
        data = { ...message };
        break;
      }
      case 'com.atproto.repo.createRecord': {
        const body = req.postDataJSON();
        records.push(body);
        const ref = 'at://' + me.did + '/' + body.collection + '/' + (body.rkey ?? 'test');
        if (body.collection === 'app.bsky.graph.follow') following = ref;
        if (body.collection === 'app.bsky.feed.post')
          saved.set(ref, makePost(body.record.text, ref, me));
        data = { uri: ref, cid };
        break;
      }
    }
    await route.fulfill({ json: data });
  });
  const lite = base + buildPath + 'm/';
  await page.goto(lite + 'home');
  await expect(page.locator('.lite-account-link')).toContainText('@reader.bsky.test');
  await expect(page.locator('app-lite-feed')).toContainText('Aves del bosque');
  await page.locator('app-lite-feed .more').click();
  await expect(page.locator('app-lite-feed')).toContainText('Página dos');
  expect(timeline).toEqual([null, 'opaque-next']);
  await page.locator('header a[href$="/m/settings"]').click();
  await expect(page.locator('app-lite-settings app-unfamiliar-posts')).toBeVisible();
  await page.goBack();
  const composer = page.locator('.lite-quick-compose');
  await composer.locator('textarea').fill('Hello from Bluesky Lite');
  await composer.locator('.compose-submit').click();
  await expect
    .poll(() =>
      records.some(
        (r) => r.collection === 'app.bsky.feed.post' && r.record.text === 'Hello from Bluesky Lite',
      ),
    )
    .toBe(true);
  await page.goto(lite + 'search?q=aves&lang=es');
  await expect(page.locator('app-lite-search')).toContainText('Aves del bosque');
  expect(searches.at(-1)).toEqual(['aves', 'es']);
  const before = searches.length;
  await page.locator('.lite-facet select').selectOption('es');
  await page
    .locator('app-lite-search li')
    .getByRole('link', { name: 'Alice', exact: true })
    .click();
  await expect(page.locator('app-lite-profile')).toContainText('Community librarian');
  await page.getByRole('button', { name: 'Follow', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Unfollow', exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.locator('.lite-facet select')).toHaveValue('es');
  expect(searches).toHaveLength(before);
  await page.locator('a[href$="/m/notifications"]').first().click();
  await page.locator('app-lite-notifications').getByRole('link', { name: 'Open thread' }).click();
  await expect(page.locator('app-lite-thread .focus')).toContainText('Aves del bosque');
  const focus = page.locator('app-lite-thread .focus');
  await focus.getByRole('button', { name: 'Reply', exact: true }).click();
  const reply = focus.locator('app-bsky-reply');
  await reply.locator('textarea').fill('Reply from Bluesky Lite');
  await reply.locator('.compose-submit').click();
  await expect
    .poll(
      () =>
        records.find((r) => r.record.text === 'Reply from Bluesky Lite')?.record.reply?.parent?.uri,
    )
    .toBe(uri);
  await page.locator('a[href$="/m/conversations"]').first().click();
  await page.getByRole('link', { name: 'New message' }).click();
  await page.locator('app-lite-bluesky-chat form input').fill('@alice.bsky.test');
  await page.locator('app-lite-bluesky-chat form button').click();
  const chat = page.locator('app-lite-bluesky-messages');
  await expect(chat).toContainText('To @alice.bsky.test');
  await chat.locator('textarea').fill('Only in Bluesky chat');
  await chat.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(chat.getByRole('alert')).toBeVisible();
  await expect(chat.locator('textarea')).toHaveValue('Only in Bluesky chat');
  expect(sent).toHaveLength(0);
  await page.reload();
  await expect(chat).toContainText('To @alice.bsky.test');
  await expect(chat.locator('textarea')).toHaveValue('Only in Bluesky chat');
  await chat.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(chat.locator('article')).toContainText('Only in Bluesky chat');
  expect(sent.map((m) => m.text)).toEqual(['Only in Bluesky chat']);
  expect(records.some((r) => r.record.text === 'Only in Bluesky chat')).toBe(false);
  await page.locator('.lite-account-link').click();
  await page
    .locator('app-lite-accounts')
    .getByRole('button', { name: /alice.bsky.test/ })
    .click();
  await expect(page.locator('.lite-account-link')).toContainText('@alice.bsky.test');
  await expect(page.locator('app-lite-feed')).toContainText('Second account Home');
  await expect(page).toHaveURL(lite + 'home');
  expect(mastodon).toEqual([]);
});

test('Lite Home translates on view and keeps the original when the translator fails', async ({
  page,
}) => {
  translationFixture = true;
  await page.goto(`${base}/m/settings`);
  await page.getByRole('radio', { name: 'Translate as I read' }).check();
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Translate as I read' })).toBeChecked();
  await openHome(page);
  const first = page.locator('[data-lite-item="60"]');
  await first.scrollIntoViewIfNeeded();
  await expect(first).toContainText('The library opens tomorrow.');
  const second = page.locator('[data-lite-item="59"]');
  await second.scrollIntoViewIfNeeded();
  await expect.poll(() => requests.includes('/api/v1/statuses/59/translate')).toBe(true);
  await expect(second).toContainText('La bibliothèque ouvre demain.');
});

async function waitForOfflineCopy(page) {
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          if (!navigator.serviceWorker.controller) return false;
          const shell = await caches.open('mawkingbird-root-shell');
          if (
            !(await shell.match('__shell__')) ||
            !(await shell.match('/boot.js')) ||
            !(await shell.match('/i18n/en.json', { ignoreSearch: true }))
          )
            return false;
          const build = await caches.open('mawkingbird-root-build');
          const scripts = performance
            .getEntriesByType('resource')
            .map((entry) => entry.name)
            .filter((url) => /[-.][a-z0-9_-]{8}\.(js|css)$/i.test(url));
          return (await Promise.all(scripts.map((url) => build.match(url)))).every(Boolean);
        }),
      { timeout: 15_000 },
    )
    .toBe(true);
}

test('reading a thread keeps its replies after a failed refresh', async ({ page }) => {
  await page.goto(`${base}/m/statuses/60`);
  await expect(page.locator('app-lite-thread app-status-card')).toHaveCount(3);
  // Simulate eviction of the disk copy; the loaded conversation must still survive.
  await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('mawkingbird-read-cache', 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('reads', 'readwrite');
          const cursor = tx.objectStore('reads').openCursor();
          cursor.onsuccess = () => {
            const row = cursor.result;
            if (!row) return;
            if (String(row.key).endsWith('/api/v1/statuses/60/context')) row.delete();
            row.continue();
          };
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => {
            db.close();
            reject(tx.error);
          };
        };
      }),
  );
  failContext = true;
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(page.locator('app-lite-thread [role="alert"]')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('app-lite-thread app-status-card')).toHaveCount(3);
  actionFixture = undefined;
  failContext = false;
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.locator('app-lite-thread [role="alert"]')).toHaveCount(0);
});

test('offline reload opens a saved Home in an ordinary mobile browser tab', async ({
  page,
  context,
}) => {
  await openHome(page);
  await page.getByRole('button', { name: 'Load more', exact: true }).click();
  await expect(page.locator('app-lite-feed [data-lite-item]')).toHaveCount(40);
  await page.getByRole('button', { name: 'Load more', exact: true }).click();
  await expect(page.locator('app-lite-feed [data-lite-item]')).toHaveCount(60);
  await page.locator('[data-lite-item="30"]').evaluate((node) => {
    window.scrollBy(0, node.getBoundingClientRect().top - 80);
  });
  const anchor = await page.locator('app-lite-feed [data-lite-item]').evaluateAll((nodes) => {
    const node = nodes.find((item) => item.getBoundingClientRect().bottom > 60);
    return { id: node.getAttribute('data-lite-item'), offset: node.getBoundingClientRect().top };
  });
  await expect
    .poll(() =>
      page.evaluate(
        ({ id }) =>
          new Promise((resolve) => {
            const request = indexedDB.open('mawkingbird-read-cache', 1);
            request.onsuccess = () => {
              const db = request.result;
              const tx = db.transaction('reads', 'readonly');
              const rows = tx.objectStore('reads').getAll();
              rows.onsuccess = () =>
                resolve(
                  rows.result.some((entry) => {
                    if (!entry.key.endsWith('/lite-reading/v1/home')) return false;
                    const saved = JSON.parse(entry.body);
                    return saved.items.length === 60 && saved.anchorId === id;
                  }),
                );
              tx.oncomplete = () => db.close();
            };
          }),
        anchor,
      ),
    )
    .toBe(true);
  await waitForOfflineCopy(page);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('app-lite-feed [data-lite-item]')).toHaveCount(60);
  await expect
    .poll(async () =>
      page
        .locator(`[data-lite-item="${anchor.id}"]`)
        .evaluate(
          (node, offset) => Math.abs(node.getBoundingClientRect().top - offset),
          anchor.offset,
        ),
    )
    .toBeLessThan(8);
  await expect(page.locator('app-lite-feed')).toContainText('Saved reading 60');
  await context.setOffline(false);
  newest = 62;
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(page.locator('app-lite-new-pill button')).toContainText('2');
  await expect(page.locator('app-lite-feed [data-lite-item]')).toHaveCount(60);
  await page.locator('app-lite-new-pill button').click();
  await expect(page.locator('app-lite-feed [data-lite-item]')).toHaveCount(62);
  const ids = await page
    .locator('app-lite-feed [data-lite-item]')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-lite-item')));
  expect(new Set(ids).size).toBe(ids.length);
});

test('a failed older-page load keeps the posts already being read', async ({ page, context }) => {
  await openHome(page);
  expect(requests.filter((url) => url.startsWith('/api/v1/timelines/home'))).toHaveLength(1);
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Load more', exact: true }).click();
  await expect(page.locator('app-lite-feed [role="alert"]')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('app-lite-feed [data-lite-item]')).toHaveCount(20);
});

test('switching from Lite preserves the first account’s unsent draft and isolates both Home feeds', async ({
  page,
}) => {
  await page.evaluate(
    ({ base, accounts }) => {
      localStorage.setItem(
        'mastodon_mock_sessions',
        JSON.stringify(accounts.map((a) => ({ id: a.username, account: a, server: base }))),
      );
      localStorage.setItem(
        'mastodon_mock_session_tokens',
        JSON.stringify({
          reader: 'lite-browser-reader',
          other: 'lite-browser-other',
        }),
      );
    },
    { base, accounts: [account, otherAccount] },
  );
  await openHome(page);
  const editor = page.locator('.lite-quick-compose textarea').first();
  const picker = page.locator('.lite-account-link');
  const gear = page.locator('header a[href="/m/settings"]');
  const privacy = page.locator('input[name="pseudonymity"]');
  const switchTo = async (name) => {
    await picker.click();
    await page.locator('app-lite-accounts li button').filter({ hasText: name }).click();
    await expect(page).toHaveURL(/\/m\/home$/);
    await expect(picker).toContainText(name);
  };
  await gear.click();
  await privacy.check();
  await page.goBack();
  await editor.fill('Draft belonging to reader');
  await switchTo('other@');
  await expect(editor).toHaveValue('');
  await expect(page.locator('app-lite-feed')).toContainText('Private to other.');
  await expect(page.locator('app-lite-feed')).not.toContainText('Private to reader.');
  await page.goBack();
  await expect(picker).toContainText('other@');
  await expect(page.locator('app-lite-feed')).toContainText('Private to other.');
  await gear.click();
  await expect(privacy).not.toBeChecked();
  await switchTo('reader@');
  await expect(editor).toHaveValue('Draft belonging to reader');
  await expect(page.locator('app-lite-feed')).toContainText('Private to reader.');
  await gear.click();
  await expect(privacy).toBeChecked();
});

test('offline recovery shows only the active account even when post IDs overlap', async ({
  page,
  context,
}) => {
  await openHome(page);
  await expect(page.locator('app-lite-feed')).toContainText('Private to reader.');
  await waitForOfflineCopy(page);
  await page.goto(`${base}/fixture-bootstrap`);
  await page.evaluate((origin) => {
    // Switch the signed-in identity while leaving IndexedDB (both saved accounts) intact.
    localStorage.clear();
    localStorage.setItem('mastodon_mock_token', 'lite-browser-other');
    localStorage.setItem('mastodon_mock_account_mode', 'mastodon');
    localStorage.setItem('mastodon_mock_server', origin);
  }, base);
  await openHome(page);
  await expect(page.locator('app-lite-feed')).toContainText('Private to other.');
  await waitForOfflineCopy(page);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('app-lite-feed [data-lite-item]')).toHaveCount(20);
  await expect(page.locator('app-lite-feed')).toContainText('Private to other.');
  await expect(page.locator('app-lite-feed')).not.toContainText('Private to reader.');
});

test('visited threads and profiles reopen offline without waiting for an API', async ({
  page,
  context,
}) => {
  await page.goto(`${base}/m/statuses/60`);
  await expect(page.locator('app-lite-thread app-status-card')).toHaveCount(3);
  await page.goto(`${base}/m/accounts/1`);
  await expect(page.locator('app-lite-profile h1')).toHaveText('Mall Reader');
  await expect(page.locator('app-lite-feed [data-lite-item]')).toHaveCount(20);
  await waitForOfflineCopy(page);
  await context.setOffline(true);
  const before = requests.filter((url) => url.startsWith('/api/')).length;
  await page.reload();
  await expect(page.locator('app-lite-profile h1')).toHaveText('Mall Reader');
  await expect(page.locator('app-lite-feed [data-lite-item]')).toHaveCount(20);
  await page.goto(`${base}/m/statuses/60`);
  await expect(page.locator('app-lite-thread app-status-card')).toHaveCount(3);
  expect(requests.filter((url) => url.startsWith('/api/')).length).toBe(before);
});
