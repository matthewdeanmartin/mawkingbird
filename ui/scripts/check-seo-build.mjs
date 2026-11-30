import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { languageFolder, loadFocusedTools, toolIndexLanguages } from './focused-tools-registry.mjs';

const root = path.resolve(import.meta.dirname, '../dist-mockingbird/browser');
const focusedTools = await loadFocusedTools();
const discoveryLanguages = JSON.parse(
  await readFile(
    path.resolve(import.meta.dirname, '../src/app/language/language-names.json'),
    'utf8',
  ),
);
const discoveryPages = [
  'build-your-own-starter-kit',
  ...Object.keys(discoveryLanguages).map((code) => `build-your-own-starter-kit/${code}`),
];
// Each translated language's index, at /<lang>/.
const LANGUAGE_INDEXES = await toolIndexLanguages();
// The language whose index lives at this folder, if any.
const indexLanguage = (page) => LANGUAGE_INDEXES.find((lang) => languageFolder(lang) === page);
const pages = [
  '',
  'features',
  'for/readers',
  'for/bluesky',
  'for/twitter-exodus',
  'for/instagram',
  'for/creators',
  'for/power-users',
  'compare',
  'compare/elk',
  'compare/phanpy',
  'compare/ivory',
  'compare/mastodon-vs-bluesky',
  'compare/openvibe',
  'compare/ice-cubes',
  'compare/tusky',
  'compare/mastodon-app',
  'about',
  'create-mastodon-account',
  'create-bluesky-account',
  'funding',
  'legal',
  // prepare-seo-index appends discovery after the base sitemap, before tools.
  ...discoveryPages,
  'tools',
  ...LANGUAGE_INDEXES.map(languageFolder),
  ...focusedTools.map((tool) => tool.path),
];
// Focused mini-app entry pages (src/app/public-pages/focused-tools.json): the heading and a
// phrase from the signed-out copy. Their tools are deferred and signed-in only,
// so none may prerender.
const tools = new Map(focusedTools.map((tool) => [tool.path, tool.prerenderCheck]));
const toolEntries = new Map(focusedTools.map((tool) => [tool.path, tool]));
const languageOf = (tool) => tool.lang ?? 'en';
// Every language version of a tool as "hreflang href" pairs, plus English as
// x-default; empty for a tool in one language only.
// /tools/ and every language's index are one page in several languages.
const INDEX_ALTERNATES = [
  'en https://mawkingbird.com/tools/',
  ...LANGUAGE_INDEXES.map((lang) => `${lang} https://mawkingbird.com/${languageFolder(lang)}/`),
  'x-default https://mawkingbird.com/tools/',
].sort();
const expectedAlternates = (tool) => {
  const originalId = tool.translationOf ?? tool.id;
  const versions = focusedTools.filter(
    (entry) => entry.id === originalId || entry.translationOf === originalId,
  );
  if (versions.length < 2) return [];
  const english = versions.find((entry) => languageOf(entry) === 'en');
  return [
    ...versions.map((entry) => `${languageOf(entry)} https://mawkingbird.com/${entry.path}/`),
    `x-default https://mawkingbird.com/${english.path}/`,
  ].sort();
};
const toolSelectors = focusedTools.map((tool) => tool.prerenderCheck.tool);
// Feed Builder topic pages and their hub (src/app/feeds/feed-builder/).
const feedPaths = JSON.parse(
  await readFile(
    path.resolve(import.meta.dirname, '../src/app/feeds/feed-builder/feed-builder-paths.json'),
    'utf8',
  ),
);
const feedPages = Object.entries(feedPaths).flatMap(([topic, langs]) =>
  Object.entries(langs).map(([lang, pagePath]) => ({ topic, lang, path: pagePath })),
);
const feedPageAt = (page) => feedPages.find((entry) => entry.path === page);
const feedAlternates = (entry) => {
  const versions = feedPages.filter((other) => other.topic === entry.topic);
  if (versions.length < 2) return [];
  const english = versions.find((other) => other.lang === 'en');
  return [
    ...versions.map((other) => `${other.lang} https://mawkingbird.com/${other.path}/`),
    ...(english ? [`x-default https://mawkingbird.com/${english.path}/`] : []),
  ].sort();
};
// One communities hub per language with topic pages (feed-builder-hubs.json).
const feedHubs = Object.entries(
  JSON.parse(
    await readFile(
      path.resolve(import.meta.dirname, '../src/app/feeds/feed-builder/feed-builder-hubs.json'),
      'utf8',
    ),
  ),
).map(([lang, hub]) => ({ lang, path: hub.path }));
assert.deepEqual(
  feedHubs.map((hub) => hub.lang).sort(),
  [...new Set(feedPages.map((entry) => entry.lang))].sort(),
  'every language with a topic page has a communities hub, and no hub is empty',
);
const hubFor = (lang) => feedHubs.find((hub) => hub.lang === lang);
const hubAt = (page) => feedHubs.find((hub) => hub.path === page);
const HUB_ALTERNATES = [
  ...feedHubs.map((hub) => `${hub.lang} https://mawkingbird.com/${hub.path}/`),
  `x-default https://mawkingbird.com/${hubFor('en').path}/`,
].sort();
const breadcrumbOf = (block) =>
  block.breadcrumb?.itemListElement?.map((crumb) =>
    crumb.item.replace('https://mawkingbird.com', ''),
  );
pages.push(...feedHubs.map((hub) => hub.path), ...feedPages.map((entry) => entry.path));
// YouTubers on Mastodon (src/app/public-pages/youtubers/): a hub per language
// with kits and a page per kit and language, from the generated paths file.
const ytDir = path.resolve(import.meta.dirname, '../src/app/public-pages/youtubers');
const ytHubsRaw = JSON.parse(await readFile(path.join(ytDir, 'youtuber-hubs.json'), 'utf8'));
const ytPaths = JSON.parse(
  await readFile(path.join(ytDir, 'youtuber-paths.generated.json'), 'utf8').catch(
    () => '{"languages":{},"kits":{}}',
  ),
);
const ytHubs = Object.keys(ytPaths.languages)
  .filter((lang) => ytHubsRaw[lang])
  .map((lang) => ({ lang, path: ytHubsRaw[lang].path }));
const ytKits = Object.entries(ytPaths.kits).flatMap(([category, langs]) =>
  Object.entries(langs)
    .filter(([lang]) => ytHubsRaw[lang])
    .map(([lang, kitPath]) => ({ category, lang, path: kitPath })),
);
const ytHubAt = (page) => ytHubs.find((hub) => hub.path === page);
const ytKitAt = (page) => ytKits.find((kit) => kit.path === page);
const ytAlternates = (versions) => {
  if (versions.length < 2) return [];
  const english = versions.find((entry) => entry.lang === 'en');
  return [
    ...versions.map((entry) => `${entry.lang} https://mawkingbird.com/${entry.path}/`),
    ...(english ? [`x-default https://mawkingbird.com/${english.path}/`] : []),
  ].sort();
};
const ytData = new Map();
const ytPacks = async (lang) => {
  if (!ytData.has(lang))
    ytData.set(
      lang,
      JSON.parse(await readFile(path.join(ytDir, 'data', `${lang}.json`), 'utf8')).packs,
    );
  return ytData.get(lang);
};
pages.push(...ytHubs.map((hub) => hub.path), ...ytKits.map((kit) => kit.path));
// Podcasts on Mastodon (src/app/public-pages/podcasts/): a hub per language and a
// page per topic and language.
const podcastDir = path.resolve(import.meta.dirname, '../src/app/public-pages/podcasts');
const podcastHubs = Object.entries(
  JSON.parse(await readFile(path.join(podcastDir, 'podcast-hubs.json'), 'utf8')),
)
  .filter(([lang]) => lang !== '$comment')
  .map(([lang, hub]) => ({ lang, path: hub.path }));
const podcastKits = (
  await Promise.all(
    podcastHubs.map(async ({ lang }) =>
      JSON.parse(await readFile(path.join(podcastDir, 'data', `${lang}.json`), 'utf8')).packs.map(
        (kit) => ({ ...kit, lang }),
      ),
    ),
  )
).flat();
const podcastHubAt = (page) => podcastHubs.find((hub) => hub.path === page);
const podcastKitAt = (page) => podcastKits.find((kit) => kit.path === page);
/** A podcast page's editions, itself included. */
const podcastEditions = (page) =>
  podcastHubAt(page)
    ? podcastHubs
    : podcastKits.filter((kit) => kit.category === podcastKitAt(page).category);
// The sitemap's own order: each topic's editions together.
const podcastPaths = Object.values(
  JSON.parse(await readFile(path.join(podcastDir, 'podcast-paths.generated.json'), 'utf8')).kits,
).flatMap((editions) => Object.values(editions));
assert.deepEqual(
  [...podcastPaths].sort(),
  podcastKits.map((kit) => kit.path).sort(),
  'podcast paths and kits agree',
);
pages.push(...podcastHubs.map((hub) => hub.path), ...podcastPaths);
const articles = new Map([
  ['about', /Why I asked a bot to create this/],
  ['funding', /Nothing below is a revenue model/],
  ['legal', /Credits & Privacy/],
]);
const titles = new Map();
const cards = new Set();
const descriptions = new Map();
// /blog/ no longer redirects to /legal/: it is Blog mode, an app route.
await assert.rejects(readFile(path.join(root, 'blog', 'index.html'), 'utf8'));
const publicPaths = new Set(pages.filter(Boolean));
for (const page of pages) {
  const html = await readFile(path.join(root, page, 'index.html'), 'utf8');
  const doc = new JSDOM(html).window.document;
  assert.equal(
    doc.querySelector('base')?.getAttribute('href'),
    '/',
    'SEO publishing uses root base href',
  );
  if (discoveryPages.includes(page)) {
    const code = page.split('/')[1];
    const heading = code
      ? `Find people posting in ${discoveryLanguages[code]}`
      : 'Build your own starter kit';
    assert.equal(doc.querySelectorAll('h1').length, 1, `${page} has one heading`);
    assert.ok(
      doc.querySelector('h1').textContent.includes(heading),
      `${page} names the selected language`,
    );
    assert.ok(doc.body.textContent.includes('choose who to follow'), `${page} explains the tool`);
    assert.equal(
      doc.querySelector('app-account-result-card'),
      null,
      `${page} exposes no account results`,
    );
    for (const language of Object.keys(discoveryLanguages))
      assert.ok(
        doc.querySelector(`a[href="/build-your-own-starter-kit/${language}/"]`),
        `${page} links ${language}`,
      );
    if (code)
      assert.ok(
        doc.querySelector('a[href^="/login?"]')?.getAttribute('href')?.includes(code),
        `${page} preserves language at login`,
      );
  } else if (hubAt(page)) {
    // English lists every topic page; a language's hub lists its own pages and
    // the English hub. All hubs are alternates of one another.
    const hub = hubAt(page);
    assert.equal(doc.querySelectorAll('h1').length, 1, `${page} has rendered content`);
    assert.equal(doc.documentElement.lang, hub.lang, `${page} <html lang>`);
    const listed =
      hub.lang === 'en' ? feedPages : feedPages.filter((entry) => entry.lang === hub.lang);
    for (const entry of listed)
      assert.ok(doc.querySelector(`a[href="/${entry.path}/"]`), `${page} links to ${entry.path}`);
    if (hub.lang !== 'en')
      assert.ok(
        doc.querySelector(`a[href="/${hubFor('en').path}/"]`),
        `${page} links the English hub`,
      );
    assert.deepEqual(
      [...doc.querySelectorAll('link[rel="alternate"][hreflang]')]
        .map((link) => `${link.getAttribute('hreflang')} ${link.getAttribute('href')}`)
        .sort(),
      feedHubs.length > 1 ? HUB_ALTERNATES : [],
      `${page} hreflang alternates`,
    );
  } else if (feedPageAt(page)) {
    // A topic page: its language, its lists, its versions, and nothing live.
    const entry = feedPageAt(page);
    assert.equal(doc.documentElement.lang, entry.lang, `${page} <html lang>`);
    assert.equal(doc.querySelectorAll('h1').length, 1, `${page} has one heading`);
    const data = JSON.parse(
      await readFile(
        path.resolve(
          import.meta.dirname,
          `../src/app/feeds/feed-builder/data/${entry.topic}.${entry.lang}.json`,
        ),
        'utf8',
      ),
    );
    assert.equal(
      doc.querySelectorAll('.people li').length,
      data.people.length,
      `${page} lists every approved account`,
    );
    // Regional kits can be accounts-only. Check the exact approved tags rather
    // than imposing an unrelated publishing quota on every language.
    const linkedTags = new Set(
      [...doc.querySelectorAll('a[href^="/tags/"]')].map((link) =>
        decodeURIComponent(link.getAttribute('href').slice('/tags/'.length)),
      ),
    );
    assert.deepEqual(
      [...linkedTags].sort(),
      data.tags.map((tag) => tag.name).sort(),
      `${page} links every approved hashtag`,
    );
    assert.equal(doc.querySelector('.activity'), null, `${page} prerenders no live tag activity`);
    assert.ok(
      doc.querySelector(`a[href="/${hubFor(entry.lang).path}/"]`),
      `${page} links to its language's communities hub`,
    );
    assert.ok(
      doc.querySelector('a[href="/accounts/@mawkingbird@mastodon.social"]'),
      `${page} says where to ask for help or removal`,
    );
    assert.deepEqual(
      [...doc.querySelectorAll('link[rel="alternate"][hreflang]')]
        .map((link) => `${link.getAttribute('hreflang')} ${link.getAttribute('href')}`)
        .sort(),
      feedAlternates(entry),
      `${page} hreflang alternates`,
    );
    for (const version of feedPages.filter(
      (other) => other.topic === entry.topic && other.path !== entry.path,
    ))
      assert.ok(
        doc.querySelector(`a[hreflang="${version.lang}"][href="/${version.path}/"]`),
        `${page} links its ${version.lang} version`,
      );
  } else if (ytHubAt(page)) {
    // A YouTuber hub: its language, its kits, its sister hubs.
    const hub = ytHubAt(page);
    assert.equal(doc.documentElement.lang, hub.lang, `${page} <html lang>`);
    assert.equal(doc.querySelectorAll('h1').length, 1, `${page} has one heading`);
    for (const kit of ytKits.filter((entry) => entry.lang === hub.lang))
      assert.ok(doc.querySelector(`a[href="/${kit.path}/"]`), `${page} links to ${kit.path}`);
    assert.ok(
      doc.querySelector('a[href^="/videos/starters"][rel~="nofollow"]'),
      `${page} opens the app (nofollow)`,
    );
    assert.deepEqual(
      [...doc.querySelectorAll('link[rel="alternate"][hreflang]')]
        .map((link) => `${link.getAttribute('hreflang')} ${link.getAttribute('href')}`)
        .sort(),
      ytAlternates(ytHubs),
      `${page} hreflang alternates`,
    );
  } else if (ytKitAt(page)) {
    // A YouTuber kit: its language, every creator, its hub, its versions.
    const kit = ytKitAt(page);
    const pack = (await ytPacks(kit.lang)).find((entry) => entry.category === kit.category);
    assert.equal(doc.documentElement.lang, kit.lang, `${page} <html lang>`);
    assert.equal(doc.querySelectorAll('h1').length, 1, `${page} has one heading`);
    assert.equal(
      doc.querySelectorAll('.creators > li').length,
      pack.members.length,
      `${page} lists every creator`,
    );
    const hub = ytHubs.find((entry) => entry.lang === kit.lang);
    assert.ok(doc.querySelector(`a[href="/${hub.path}/"]`), `${page} links its hub`);
    assert.ok(
      doc.querySelector(`a[href^="/videos/starters"][rel~="nofollow"]`),
      `${page} opens the kit in the app (nofollow)`,
    );
    for (const link of doc.querySelectorAll('a[href^="https://www.youtube.com/"]'))
      assert.match(
        link.getAttribute('rel') ?? '',
        /\bnofollow\b/,
        `${page} YouTube links nofollow`,
      );
    assert.ok(
      doc.querySelector('a[href="/accounts/@mawkingbird@mastodon.social"]'),
      `${page} says where to ask for help or removal`,
    );
    const versions = ytKits.filter((entry) => entry.category === kit.category);
    assert.deepEqual(
      [...doc.querySelectorAll('link[rel="alternate"][hreflang]')]
        .map((link) => `${link.getAttribute('hreflang')} ${link.getAttribute('href')}`)
        .sort(),
      ytAlternates(versions),
      `${page} hreflang alternates`,
    );
    for (const version of versions.filter((entry) => entry.path !== kit.path))
      assert.ok(
        doc.querySelector(`a[hreflang="${version.lang}"][href="/${version.path}/"]`),
        `${page} links its ${version.lang} version`,
      );
  } else if (podcastHubAt(page) || podcastKitAt(page)) {
    // A podcast hub or topic: its language, its rows, its editions, no post text.
    const kit = podcastKitAt(page);
    const { lang } = kit ?? podcastHubAt(page);
    const hub = podcastHubs.find((entry) => entry.lang === lang);
    assert.equal(doc.documentElement.lang, lang, `${page} <html lang>`);
    assert.equal(doc.querySelectorAll('h1').length, 1, `${page} has one heading`);
    assert.ok(
      doc.querySelector('a[href^="/singles/starter-kits"][rel~="nofollow"]'),
      `${page} opens the app (nofollow)`,
    );
    assert.ok(
      doc.querySelector('a[href="/accounts/@mawkingbird@mastodon.social"]'),
      `${page} says where to ask for help or removal`,
    );
    if (kit) {
      assert.equal(
        doc.querySelectorAll('.creators > li').length,
        kit.members.length,
        `${page} lists every show`,
      );
      assert.ok(doc.querySelector(`a[href="/${hub.path}/"]`), `${page} links its hub`);
      assert.ok(
        doc.querySelector(`a[href*="kit=${kit.category}"][rel~="nofollow"]`),
        `${page} opens the kit in the app (nofollow)`,
      );
      for (const show of kit.members.filter((member) => member.showUrl))
        assert.ok(
          [...doc.querySelectorAll('a[rel~="nofollow"]')].some(
            (link) => link.getAttribute('href') === show.showUrl,
          ),
          `${page} show website is nofollow: ${show.showUrl}`,
        );
    } else {
      for (const own of podcastKits.filter((entry) => entry.lang === lang))
        assert.ok(doc.querySelector(`a[href="/${own.path}/"]`), `${page} links to ${own.path}`);
    }
    const others = podcastEditions(page);
    assert.deepEqual(
      [...doc.querySelectorAll('link[rel="alternate"][hreflang]')]
        .map((link) => `${link.getAttribute('hreflang')} ${link.getAttribute('href')}`)
        .sort(),
      ytAlternates(others),
      `${page} hreflang alternates`,
    );
    for (const other of others.filter((entry) => entry.path !== page))
      assert.ok(
        doc.querySelector(`a[hreflang="${other.lang}"][href="/${other.path}/"]`),
        `${page} links its ${other.lang} version`,
      );
  } else if (page === 'tools') {
    // The index links every English tool page, from the same registry; the
    // translations get their own language's index.
    assert.equal(doc.querySelectorAll('h1').length, 1, 'tools has rendered content');
    for (const tool of focusedTools.filter((entry) => languageOf(entry) === 'en'))
      assert.ok(doc.querySelector(`a[href="/${tool.path}/"]`), `tools links to ${tool.path}`);
    assert.ok(
      doc.querySelector(`a[href="/${hubFor('en').path}/"]`),
      'tools links the communities hub',
    );
  } else if (indexLanguage(page)) {
    // A language's index links every page in that language, and no other.
    const lang = indexLanguage(page);
    assert.equal(doc.querySelectorAll('h1').length, 1, `${page} has rendered content`);
    assert.equal(doc.documentElement.lang, lang, `${page} <html lang>`);
    for (const tool of focusedTools.filter((entry) => languageOf(entry) === lang))
      assert.ok(doc.querySelector(`a[href="/${tool.path}/"]`), `${page} links to ${tool.path}`);
    if (hubFor(lang))
      assert.ok(
        doc.querySelector(`a[href="/${hubFor(lang).path}/"]`),
        `${page} links its language's communities hub`,
      );
    for (const tool of focusedTools.filter((entry) => languageOf(entry) !== lang))
      assert.equal(
        doc.querySelector(`.tool-list a[href="/${tool.path}/"]`),
        null,
        `${page} lists no ${tool.path}`,
      );
  } else if (tools.has(page)) {
    const { heading, copy } = tools.get(page);
    assert.equal(doc.querySelectorAll('h1').length, 1, `${page} has rendered content`);
    assert.ok(doc.querySelector('h1')?.textContent?.includes(heading), `${page} h1: ${heading}`);
    assert.ok(doc.body.textContent.includes(copy), `${page} copy: ${copy}`);
    for (const tool of toolSelectors)
      assert.equal(doc.querySelector(tool), null, `${page} prerenders no ${tool}`);
    // A page written in one language says so, and links its other versions.
    const entry = toolEntries.get(page);
    assert.equal(doc.documentElement.lang, languageOf(entry), `${page} <html lang>`);
    if (['ar', 'fa', 'he', 'ur'].includes(entry.lang))
      assert.equal(doc.documentElement.dir, 'rtl', `${page} <html dir>`);
    assert.deepEqual(
      [...doc.querySelectorAll('link[rel="alternate"][hreflang]')]
        .map((link) => `${link.getAttribute('hreflang')} ${link.getAttribute('href')}`)
        .sort(),
      expectedAlternates(entry),
      `${page} hreflang alternates`,
    );
    // ...and links them visibly, for readers and crawlers alike.
    for (const version of focusedTools.filter(
      (other) =>
        other.id !== entry.id &&
        (other.id === (entry.translationOf ?? entry.id) ||
          other.translationOf === (entry.translationOf ?? entry.id)),
    ))
      assert.ok(
        doc.querySelector(`a[hreflang="${languageOf(version)}"][href="/${version.path}/"]`),
        `${page} links its ${languageOf(version)} version`,
      );
  } else if (articles.has(page)) {
    assert.equal(doc.querySelectorAll('h1').length, 1, `${page} has rendered content`);
    assert.match(doc.querySelector('article')?.textContent ?? '', articles.get(page));
    assert.ok(doc.querySelector('a[href="/help/"]'), `${page} links to the help site`);
    assert.equal(doc.querySelectorAll('script[src]').length, 0, `${page} stays a public document`);
    assert.ok(doc.querySelector(`a[href="/app/${page}"]`), `${page} opens its in-app counterpart`);
    if (page === 'legal') {
      assert.match(
        doc.querySelector('article')?.textContent ?? '',
        /Each Mastodon server sets its own rules/,
      );
    }
  } else if (page) {
    assert.equal(doc.querySelectorAll('h1').length, 1, `${page} has rendered content`);
    assert.ok(doc.querySelectorAll('section').length >= 3);
    if (page === 'features') {
      assert.match(doc.body.textContent, /Core Mastodon features/);
      assert.match(doc.body.textContent, /Readability features/);
      assert.match(doc.body.textContent, /Creators:/);
      assert.match(doc.body.textContent, /Advanced user features/);
    }
    if (page === 'for/instagram')
      assert.match(doc.body.textContent, /does not connect to Instagram/);
    if (page === 'for/twitter-exodus')
      assert.match(doc.body.textContent, /does not automatically transfer/);
    for (const audience of pages.filter((item) => item.startsWith('for/'))) {
      assert.ok(doc.querySelector(`a[href="/${audience}/"]`), `${page} links to ${audience}`);
    }
  } else {
    assert.equal(
      doc.querySelector('app-root')?.innerHTML.trim(),
      '',
      'root must bootstrap the existing app without a prerendered landing page',
    );
    assert.equal(doc.querySelector('app-public-home'), null);
    assert.match(doc.querySelector('noscript')?.textContent ?? '', /Discover Mawkingbird features/);
  }
  // Links between public pages carry the trailing slash GitHub Pages would
  // redirect to; links into the app (no prerendered file, so a 404 to a
  // crawler) are nofollow. See src/app/public-page-urls.ts.
  for (const link of doc.querySelectorAll('a[href^="/"]:not([href^="//"])')) {
    const href = link.getAttribute('href');
    const target = new URL(href, 'https://mawkingbird.com/').pathname;
    // Help and News are static sites built outside the app, with their own files.
    if (target === '/' || target.startsWith('/help/') || target.startsWith('/news/')) continue;
    const bare = target.replace(/^\/|\/$/g, '');
    if (publicPaths.has(bare))
      assert.ok(target.endsWith('/'), `${page || 'root'} links ${href} without its trailing slash`);
    else
      assert.match(
        link.getAttribute('rel') ?? '',
        /\bnofollow\b/,
        `${page || 'root'} follows app link ${href}`,
      );
  }
  for (const account of ['mawkingbird', 'mistersql']) {
    assert.equal(
      doc.querySelector(`a[href="https://mastodon.social/@${account}"]`),
      null,
      'identity metadata must not become visible navigation',
    );
    assert.ok(doc.head.querySelector(`link[rel="me"][href="https://mastodon.social/@${account}"]`));
  }
  const blocks = [...doc.querySelectorAll('script[type="application/ld+json"]')].map((node) =>
    JSON.parse(node.textContent),
  );
  if (page === '' || page === 'features') {
    assert.equal(blocks.length, 1, `${page || 'root'} has one structured-data block`);
    assert.equal(blocks[0]['@type'], 'WebApplication');
    assert.equal(blocks[0].url, 'https://mawkingbird.com/');
  } else if (page.startsWith('follow/')) {
    assert.equal(blocks.length, 1, `${page} has one structured-data block`);
    assert.equal(blocks[0]['@type'], 'CollectionPage');
    assert.equal(
      blocks[0].mainEntity.itemListElement.length,
      doc.querySelectorAll('.people li').length,
    );
    assert.deepEqual(breadcrumbOf(blocks[0]), ['/', '/follow/', `/${page}/`], `${page} breadcrumb`);
  } else if (feedPageAt(page)) {
    assert.equal(blocks.length, 1, `${page} has one structured-data block`);
    assert.equal(blocks[0]['@type'], 'CollectionPage');
    assert.equal(blocks[0].inLanguage, feedPageAt(page).lang);
    assert.deepEqual(
      breadcrumbOf(blocks[0]),
      ['/', `/${hubFor(feedPageAt(page).lang).path}/`, `/${page}/`],
      `${page} breadcrumb`,
    );
    assert.equal(
      blocks[0].mainEntity.itemListElement.length,
      doc.querySelectorAll('.people li').length,
    );
  } else if (podcastHubAt(page) || podcastKitAt(page)) {
    const kit = podcastKitAt(page);
    const { lang } = kit ?? podcastHubAt(page);
    const hub = podcastHubs.find((entry) => entry.lang === lang);
    assert.equal(blocks.length, 1, `${page} has one structured-data block`);
    assert.equal(blocks[0]['@type'], 'CollectionPage');
    assert.equal(blocks[0].inLanguage, lang);
    assert.deepEqual(
      breadcrumbOf(blocks[0]),
      kit ? ['/', `/${hub.path}/`, `/${page}/`] : ['/', `/${page}/`],
      `${page} breadcrumb`,
    );
    assert.equal(
      blocks[0].mainEntity.itemListElement.length,
      kit ? kit.members.length : podcastKits.filter((entry) => entry.lang === lang).length,
      `${page} lists every item`,
    );
  } else if (ytHubAt(page)) {
    const hub = ytHubAt(page);
    assert.equal(blocks.length, 1, `${page} has one structured-data block`);
    assert.equal(blocks[0]['@type'], 'CollectionPage');
    assert.equal(blocks[0].inLanguage, hub.lang);
    assert.deepEqual(breadcrumbOf(blocks[0]), ['/', `/${page}/`], `${page} breadcrumb`);
    assert.equal(
      blocks[0].mainEntity.itemListElement.length,
      ytKits.filter((kit) => kit.lang === hub.lang).length,
      `${page} lists every kit`,
    );
  } else if (ytKitAt(page)) {
    const kit = ytKitAt(page);
    const hub = ytHubs.find((entry) => entry.lang === kit.lang);
    assert.equal(blocks.length, 1, `${page} has one structured-data block`);
    assert.equal(blocks[0]['@type'], 'CollectionPage');
    assert.equal(blocks[0].inLanguage, kit.lang);
    assert.deepEqual(
      breadcrumbOf(blocks[0]),
      ['/', `/${hub.path}/`, `/${page}/`],
      `${page} breadcrumb`,
    );
    assert.equal(
      blocks[0].mainEntity.itemListElement.length,
      doc.querySelectorAll('.creators > li').length,
    );
  } else {
    assert.equal(blocks.length, 0, `${page} has no structured data`);
  }
  const canonical = `https://mawkingbird.com/${page ? page + '/' : ''}`;
  assert.equal(doc.querySelector('link[rel="canonical"]')?.getAttribute('href'), canonical);
  assert.equal(doc.querySelector('meta[property="og:url"]')?.getAttribute('content'), canonical);
  assert.equal(doc.querySelector('meta[name="robots"]')?.getAttribute('content'), 'index, follow');
  assert.ok(
    !titles.has(doc.title),
    `${page || '/'} shares its title with ${titles.get(doc.title) || '/'}: ${doc.title}`,
  );
  titles.set(doc.title, page);
  const description = doc.querySelector('meta[name="description"]')?.getAttribute('content');
  assert.ok(
    !descriptions.has(description),
    `${page || '/'} shares its description with ${descriptions.get(description) || '/'}: ${description}`,
  );
  descriptions.set(description, page);
  if (page)
    assert.equal(
      doc.querySelector('meta[property="og:title"]')?.getAttribute('content'),
      doc.title,
    );
  for (const selector of [
    'meta[name="description"]',
    'meta[property="og:title"]',
    'meta[property="og:image"]',
    'meta[name="twitter:card"]',
  ]) {
    assert.equal(doc.querySelectorAll(selector).length, 1, `one ${selector}`);
  }
  const card = doc.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? '';
  assert.match(card, /^https:\/\/mawkingbird\.com\/og\/[a-z]+\.png$/, `${page || '/'} share card`);
  assert.equal(
    doc.querySelector('meta[name="twitter:image"]')?.getAttribute('content'),
    card,
    `${page || '/'} twitter:image`,
  );
  cards.add(card.replace('https://mawkingbird.com/', ''));
  assert.equal(
    doc.querySelector('meta[name="twitter:card"]')?.getAttribute('content'),
    'summary_large_image',
  );
  assert.ok(html.length < 1_000_000, 'Mastodon verification response is below 1 MB');
}
// Retired /follow/ starter kits (2026-11-26): each old address refreshes at once
// to its replacement and names it canonical (prepare-seo-index.mjs MOVED).
for (const [from, to] of [
  ['follow', 'communities'],
  ['follow/sci-fi', 'science-fiction-on-mastodon'],
]) {
  const moved = await readFile(path.join(root, from, 'index.html'), 'utf8');
  assert.match(moved, new RegExp(`<meta http-equiv="refresh" content="0; url=/${to}/">`), from);
  assert.match(moved, new RegExp(`rel="canonical" href="https://mawkingbird.com/${to}/"`), from);
}
assert.equal(titles.size, pages.length, 'each public page has its own title');
assert.equal(descriptions.size, pages.length, 'each public page has its own description');
// Each page family shows its own card (seoImage in route data).
assert.deepEqual(
  [...cards].sort(),
  ['audience', 'communities', 'default', 'tools'].map((name) => `og/${name}.png`),
);
// Link-preview cards: 1200×630 PNGs, small enough for every unfurler.
for (const card of cards) {
  const image = await readFile(path.join(root, card));
  assert.equal(image.readUInt32BE(16), 1200, `${card} width`);
  assert.equal(image.readUInt32BE(20), 630, `${card} height`);
  assert.ok(image.length < 200_000, `${card} is under 200 KB`);
}
// The hand-drawn bird the public pages show at 360×252, at 3×.
const image = await readFile(path.join(root, 'mockingbird_hand.png'));
assert.equal(image.readUInt32BE(16), 1080);
assert.equal(image.readUInt32BE(20), 757);
assert.ok(image.length < 200_000, 'mockingbird_hand.png is under 200 KB');
const sitemap = new JSDOM(await readFile(path.join(root, 'sitemap.xml'), 'utf8'), {
  contentType: 'text/xml',
}).window.document;
const sitemapLocations = [...sitemap.querySelectorAll('loc')].map((node) => node.textContent);
assert.equal(sitemapLocations.length, pages.length, 'sitemap lists every public page exactly once');
for (const [index, page] of pages.entries()) {
  assert.equal(
    sitemapLocations[index],
    `https://mawkingbird.com/${page ? page + '/' : ''}`,
    `sitemap entry ${index + 1} matches the public page registry`,
  );
}
// The sitemap's alternates match the pages' own.
for (const url of sitemap.querySelectorAll('url')) {
  const page = url
    .querySelector('loc')
    .textContent.replace('https://mawkingbird.com/', '')
    .replace(/\/$/, '');
  const entry = toolEntries.get(page);
  const listed = [...url.getElementsByTagName('xhtml:link')]
    .map((link) => `${link.getAttribute('hreflang')} ${link.getAttribute('href')}`)
    .sort();
  assert.deepEqual(
    listed,
    page === 'tools' || indexLanguage(page)
      ? INDEX_ALTERNATES
      : entry
        ? expectedAlternates(entry)
        : feedPageAt(page)
          ? feedAlternates(feedPageAt(page))
          : hubAt(page) && feedHubs.length > 1
            ? HUB_ALTERNATES
            : podcastHubAt(page) || podcastKitAt(page)
              ? ytAlternates(podcastEditions(page))
              : ytHubAt(page)
                ? ytAlternates(ytHubs)
                : ytKitAt(page)
                  ? ytAlternates(ytKits.filter((kit) => kit.category === ytKitAt(page).category))
                  : [],
    `sitemap alternates for ${page}`,
  );
}
// Dates come from git and are absent from shallow clones; when present, every
// URL has one and it is a plain W3C date.
const lastmods = [...sitemap.querySelectorAll('lastmod')].map((node) => node.textContent);
if (lastmods.length) {
  assert.equal(lastmods.length, pages.length, 'every sitemap URL has a lastmod');
  for (const date of lastmods) assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
}
const robots = await readFile(path.join(root, 'robots.txt'), 'utf8');
assert.match(robots, /Sitemap: https:\/\/mawkingbird.com\/sitemap.xml/);
// The static help site (scripts/build_help.py) publishes its own sitemap.
assert.match(robots, /Sitemap: https:\/\/mawkingbird.com\/help\/sitemap.xml/);
// So does the static news site (news/, built by fediblog).
assert.match(robots, /Sitemap: https:\/\/mawkingbird.com\/news\/sitemap.xml/);
console.log('SEO HTML checks passed: content, canonicals, cards, verification links and sitemap.');
