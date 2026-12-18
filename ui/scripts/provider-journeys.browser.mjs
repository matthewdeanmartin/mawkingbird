import { test, expect, home, uri } from './journey-fixture.mjs';
const card = (page, text) => page.locator('app-status-card').filter({ hasText: text }).first();
const button = (area, name) => area.getByRole('button', { name, exact: true });
const link = (area, name) => area.getByRole('link', { name, exact: true });
test('Favourite in Home, undo in the thread and boost after returning', async ({
  page,
  garden,
}) => {
  await page.goto('/home');
  const post = card(page, 'Morning field notes');
  await button(post, 'Favourite').click();
  await expect(button(post, 'Undo favourite')).toBeVisible();
  await post.locator('a.post-time').click();
  await expect(card(page, 'What a beautiful morning')).toBeVisible();
  await button(card(page, 'Morning field notes'), 'Undo favourite').click();
  await expect(button(card(page, 'Morning field notes'), 'Favourite')).toBeVisible();
  await page.goBack();
  await expect(button(post, 'Favourite')).toBeVisible();
  await button(post, 'Boost, quote or share').click();
  await page.getByRole('button', { name: /^Boost Show it to your followers/ }).click();
  await expect
    .poll(() => garden.writes.map((w) => w.path).filter((p) => p.startsWith('/api/v1/statuses/')))
    .toEqual([
      '/api/v1/statuses/99/favourite',
      '/api/v1/statuses/99/unfavourite',
      '/api/v1/statuses/99/reblog',
    ]);
});
test('Choose where to bookmark a post and remove it later from its thread', async ({
  page,
  garden,
}) => {
  await page.goto('/seed');
  await page.evaluate(() =>
    localStorage.setItem(
      'mockingbird_raindrop_token',
      JSON.stringify({
        accessToken: 'offline',
        refreshToken: 'offline',
        expiresAt: Date.now() + 3600000,
      }),
    ),
  );
  await page.goto('/home');
  const post = card(page, 'Morning field notes');
  await button(post, 'Bookmark').click();
  const picker = page.locator('app-bookmark-provider-dialog');
  await expect(picker).toContainText('Raindrop.io');
  await picker.getByRole('button', { name: /Mastodon.*Save the native bookmark/ }).click();
  await expect(button(post, 'Remove bookmark')).toBeVisible();
  await post.locator('a.post-time').click();
  await expect(card(page, 'What a beautiful morning')).toBeVisible();
  await button(post, 'Remove bookmark').click();
  await picker.getByRole('button', { name: /Mastodon.*Remove the native bookmark/ }).click();
  await expect(button(post, 'Bookmark')).toBeVisible();
  expect(garden.writes.filter((w) => w.path.endsWith('bookmark')).map((w) => w.path)).toEqual([
    '/api/v1/statuses/99/bookmark',
    '/api/v1/statuses/99/unbookmark',
  ]);
});

test('Play a recording from Home and keep it playing in Listen', async ({ page, garden }) => {
  await page.goto('/home');
  await button(card(page, 'Dawn chorus'), 'Play in Radio').click();
  const audio = page.locator('audio[data-radio]');
  await expect(audio).toHaveJSProperty('paused', false);
  await expect.poll(() => audio.evaluate((a) => a.currentTime)).toBeGreaterThan(0);
  await link(page.locator('app-radio-controls'), 'Open in Listen').click();
  await expect(page).toHaveURL(/listen\?/);
  await expect(audio).toHaveJSProperty('paused', false);
  await button(page, 'Save single').first().click();
  await page.goto('/singles');
  await page.reload();
  const saved = page.locator('app-singles-page li[mbItemRow]').filter({ hasText: 'Dawn chorus' });
  await expect(saved).toHaveCount(1);
  await saved.getByRole('button', { name: /^Play / }).click();
  await expect(audio).toHaveJSProperty('paused', false);
  await expect(audio).toHaveJSProperty('src', home + '/98.wav');
});
test('Queue a film, watch and reply', async ({ page, garden }) => {
  await page.goto('/home');
  const post = card(page, 'Herons in flight');
  await post.getByRole('button', { name: /to your watch queue/ }).click();
  await card(page, 'Starlings above town')
    .getByRole('button', { name: /to your watch queue/ })
    .click();
  await link(post, 'Open Watch').click();
  await page.locator('.chat-box textarea').fill('That landing!');
  await button(page.locator('.chat-box'), 'Send').click();
  await expect(
    page
      .locator('app-party-conversation')
      .getByText(/That landing!/)
      .first(),
  ).toBeVisible();
  expect(garden.writes.filter((w) => w.path === '/api/v1/statuses')).toMatchObject([
    {
      host: 'social.example',
      auth: 'Bearer garden',
      body: { status: 'That landing!', in_reply_to_id: '97', visibility: 'unlisted' },
    },
  ]);
  await page.locator('a[href*="/videos/queue"]').first().click();
  const queue = page.locator('a[mbItemTitle][href*="/watch?"]');
  await expect(queue).toHaveCount(2);
  await page.reload();
  await expect(queue).toHaveCount(2);
  await queue.first().click();
  await expect(page.locator('.watch-root')).toContainText('Herons in flight');
  await page.locator('.watch-nav').getByRole('button', { name: /Next/ }).click();
  await expect(page.locator('.watch-root')).toContainText('Starlings above town');
  await expect(page.locator('iframe[src*="youtube-nocookie"]')).toHaveAttribute(
    'src',
    /abcdefghijk/,
  );
});
test('Open a shared film without Bluesky and keep the film as the return destination at sign-in', async ({
  page,
  garden,
}) => {
  await page.goto(
    '/watch?' + new URLSearchParams({ post: 'bsky:' + uri, server: home, youtube: 'RIGOIVIPWAE' }),
  );
  const login = page.locator('app-party-conversation a[href^="/login/bluesky"]');
  await expect(login).toBeVisible();
  await expect(page.locator('.watch-root')).toContainText('kingfisher');
  await expect(page.locator('app-party-conversation textarea')).toHaveCount(0);
  await login.click();
  await expect(page).toHaveURL(/login\/bluesky/);
  const back = new URL(new URL(page.url()).searchParams.get('next'), page.url());
  expect(back.pathname).toBe('/watch');
  expect(back.searchParams.get('post')).toBe('bsky:' + uri);
  expect(garden.writes.filter((w) => w.path.endsWith('.createRecord'))).toEqual([]);
});
test.describe('Linked Bluesky', () => {
  test.use({ linked: true });
  test('Read a mixed Home, open the film from Following and return to Mastodon', async ({
    page,
    garden,
  }) => {
    await page.goto('/home');
    const film = card(page, 'River birds on film');
    await expect(film).toBeVisible();
    await expect(card(page, 'Morning field notes')).toBeVisible();
    await expect(card(page, 'Unfollowed side conversation')).toHaveCount(0);
    expect(garden.timeline).toEqual(expect.arrayContaining([null, 'older']));
    await link(film, 'Open Watch').click();
    await expect(page.locator('.watch-root')).toContainText('kingfisher');
    await expect(page.locator('app-watch-bluesky-reply textarea')).toBeVisible();
    await page.goBack();
    await card(page, 'Morning field notes').locator('a.post-time').click();
    await expect(card(page, 'What a beautiful morning')).toBeVisible();
  });
  test('From a restricted film, read its thread and like it without opening a reply composer', async ({
    page,
    garden,
  }) => {
    garden.clip.viewer.replyDisabled = true;
    await page.goto(
      '/watch?' +
        new URLSearchParams({ post: 'bsky:' + uri, server: home, youtube: 'RIGOIVIPWAE' }),
    );
    await expect(page.locator('app-party-conversation')).toContainText(
      'The author limits who can reply',
    );
    await expect(page.locator('app-watch-bluesky-reply')).toHaveCount(0);
    await page.locator('.watch-root a.post-time').click();
    await expect(page).toHaveURL(/statuses\//);
    const post = card(page, 'River birds on film');
    await expect(button(post, 'The author limits who can reply to this post')).toBeDisabled();
    await expect(page.locator('app-bsky-reply')).toHaveCount(0);
    await button(post, 'Favourite').click();
    await expect
      .poll(() =>
        garden.writes.filter((w) => w.path.endsWith('.createRecord')).map((w) => w.body.collection),
      )
      .toEqual(['app.bsky.feed.like']);
    await expect(button(post, 'Undo favourite')).toBeVisible();
  });
  test('Reply to a shared Bluesky film on a tablet, then like it as the linked reader', async ({
    page,
    garden,
  }) => {
    await page.setViewportSize({ width: 820, height: 1080 });
    await page.goto(
      '/watch?' +
        new URLSearchParams({ post: 'bsky:' + uri, server: home, youtube: 'RIGOIVIPWAE' }),
    );
    const chat = page.locator('app-watch-bluesky-reply');
    const description = page
      .locator('.watch-root')
      .getByText(/The last scene shows a kingfisher/)
      .last();
    await expect(description).toBeVisible();
    await expect
      .poll(() =>
        description.evaluate((node) => {
          const range = document.createRange();
          range.selectNodeContents(node);
          const bottom = range.getBoundingClientRect().bottom;
          for (
            let parent = node;
            parent && parent !== document.body;
            parent = parent.parentElement
          ) {
            if (
              getComputedStyle(parent).overflowY !== 'visible' &&
              bottom > parent.getBoundingClientRect().bottom + 1
            )
              return false;
            if (parent.classList.contains('watch-root')) break;
          }
          return true;
        }),
      )
      .toBe(true);
    await expect(chat).toContainText('@reader.bsky.test');
    await chat.locator('textarea').fill('Wonderful kingfisher');
    await button(chat, 'Send').click();
    await expect(page.locator('app-party-conversation')).toContainText('Wonderful kingfisher');
    await expect(chat.locator('textarea')).toHaveValue('');
    await button(page.locator('app-watch-video-panel'), 'Like').click();
    await expect(button(page.locator('app-watch-video-panel'), 'Liked')).toBeVisible();
    await expect
      .poll(() => garden.writes.filter((w) => w.path.endsWith('.createRecord')))
      .toMatchObject([
        {
          host: 'fixture.bsky.test',
          auth: 'DPoP fixture-reader.bsky.test',
          body: {
            collection: 'app.bsky.feed.post',
            record: {
              text: 'Wonderful kingfisher',
              reply: { parent: { uri, cid: 'clip-cid' }, root: { uri, cid: 'clip-cid' } },
            },
          },
        },
        {
          host: 'fixture.bsky.test',
          auth: 'DPoP fixture-reader.bsky.test',
          body: { collection: 'app.bsky.feed.like', record: { subject: { uri, cid: 'clip-cid' } } },
        },
      ]);
    expect(garden.writes.filter((w) => w.path.startsWith('/api/v1/statuses'))).toEqual([]);
  });
});

test('Follow shared Misskey conversations from two communities and return to the first', async ({
  page,
  garden,
}) => {
  for (const host of ['east.test', 'west.test']) {
    await page.goto('/statuses/mk:n1@' + host);
    await expect(card(page, 'From ' + host)).toBeVisible();
    await expect(card(page, 'A local reply from ' + host)).toBeVisible();
    await expect(page.locator('app-misskey-compose')).toHaveCount(0);
  }
  await page.goBack();
  await expect(card(page, 'From east.test')).toBeVisible();
  const requests = garden.writes.filter((w) => w.path.startsWith('/api/notes/'));
  expect(requests.map((w) => w.host)).toEqual(expect.arrayContaining(['east.test', 'west.test']));
  expect(requests.every((w) => !w.auth && !w.body.i)).toBe(true);
});

test('Make a playlist from two Home recordings, reopen it and move between tracks', async ({
  page,
  garden,
}) => {
  for (const name of ['Dawn chorus', 'Evening crickets']) {
    await page.goto('/home');
    await button(card(page, name), 'Save single').click();
    await expect(
      page.locator('app-singles-page li[mbItemRow]').filter({ hasText: name }),
    ).toBeVisible();
  }
  const list = page.locator('app-singles-page');
  await list.getByRole('button', { name: /Add Dawn chorus to a playlist/ }).click();
  await button(page, 'New playlist with this single').click();
  const playlist = page.locator('app-playlist-page');
  await playlist
    .locator('section.add li')
    .filter({ hasText: 'Evening crickets' })
    .getByRole('button')
    .click();
  const tracks = playlist.locator('ol[mbItemList] > li');
  await expect(tracks).toHaveCount(2);
  await page.reload();
  await expect(tracks).toHaveCount(2);
  await button(playlist, 'Play').first().click();
  const audio = page.locator('audio[data-radio]');
  await expect(audio).toHaveJSProperty('src', home + '/98.wav');
  await expect(audio).toHaveJSProperty('paused', false);
  await page.locator('app-radio-dock a.now').click();
  await button(page.locator('app-radio-controls'), 'Next track').click();
  await expect(audio).toHaveJSProperty('src', home + '/96.wav');
  await expect(audio).toHaveJSProperty('paused', false);
});

test('Play and pause an attached film in Watch, then return to the post', async ({
  page,
  garden,
}) => {
  await garden.addVideo();
  await page.goto('/home');
  const post = card(page, 'A walk by the water');
  await link(post, 'Open Watch').click();
  const controls = page.locator('app-watch .video-player').first();
  await controls.press('k');
  const video = controls.locator('video');
  await expect.poll(() => video.evaluate((node) => node.currentTime)).toBeGreaterThan(0);
  await controls.press('k');
  await expect(video).toHaveJSProperty('paused', true);
  await expect(video).toHaveJSProperty('ended', false);
  await page.goBack();
  await expect(post).toBeVisible();
});
test('Keep an external single and open it in Listen without adding it to continuous playback', async ({
  page,
  garden,
}) => {
  garden.posts[0].content =
    '<p>Evening waltz <a href="https://open.spotify.com/track/abc123">Spotify</a></p>';
  await page.goto('/home');
  const song = card(page, 'Evening waltz');
  await button(song, 'Save single').click();
  const saved = page.locator('app-singles-page li[mbItemRow]').filter({ hasText: 'Spotify' });
  await expect(saved).toContainText('Plays on its own page');
  await expect(saved.getByRole('button', { name: /to a playlist/ })).toHaveCount(0);
  await saved.getByRole('button', { name: /^Play / }).click();
  await expect(page).toHaveURL(/listen\?/);
  await expect(page.locator('audio[data-radio]')).toHaveCount(0);
});
