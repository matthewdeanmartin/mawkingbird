/**
 * Keep the interface translatable as the app keeps changing.
 *
 * The epic this serves (sprint/ui-i18n-0-overview.md) exists under an unusual
 * constraint: one maintainer, no translation budget, and a target of 50-60
 * languages. That only works if **a new feature cannot quietly become
 * untranslatable**, and if adding a language stays a JSON file rather than a
 * project. This script is what enforces the first half.
 *
 * The rules distinguish source validation, protected areas and overall coverage:
 *
 *   1. **Hardcoded user-visible text** in a migrated directory. FATAL.
 *   2. **A key used but missing from `en.json`, or an orphan in it.** FATAL —
 *      this is what stops a typo shipping as `footer.privcy` in production.
 *   2b. **Missing translations in Lite, Core, Radio or Twitter Import.** FATAL.
 *   3. **Overall non-English coverage.** REPORTED, NEVER FATAL.
 *
 * Rule 3 is deliberate and load-bearing. If a feature could not merge until all
 * 60 locales had its strings, every feature would block on translation and the
 * gate would be bypassed within a month. Outside the required areas, new
 * strings can ship with per-key English fallback (Transloco
 * `useFallbackTranslation`).
 *
 * ## The MIGRATED allowlist
 *
 * Rule 1 applies only inside directories listed in {@link MIGRATED}. The app is
 * being retrofitted a sprint at a time, so an unmigrated template is not a
 * failure — it is simply not in scope yet. The array is a ratchet: it only ever
 * grows, and in ui-i18n-5 it inverts into an EXEMPT list so that everything is
 * checked by default and a *new* directory is covered automatically.
 *
 * It lives here rather than in a vitest spec because the Angular test build has
 * no Node types and no filesystem access — the same reason
 * `check-storage-registry.mjs` and `check-terminology.mjs` are scripts.
 *
 * Run: `npm run check:i18n`
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { placeholdersMatch } from './i18n-optional-terminology.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const APP_DIR = join(ROOT, 'src', 'app');
const I18N_DIR = join(ROOT, 'public', 'i18n');
const CONTEXT_PATH = join(ROOT, 'i18n-context', 'en.context.json');

/**
 * Directories (relative to `src/app`) whose templates must not hardcode text.
 *
 * Grows one sprint at a time. See the header for why this is an allowlist today
 * and becomes a denylist in ui-i18n-5.
 */
const MIGRATED = [
  'shell/app-footer',
  'i18n/locale-picker',
  'accounts/sign-in/account-picker',
  'settings/anonymous',
  'settings/development',
  'settings/follows',
  'settings/appearance',
  'settings/invites',
  'settings/accounts',
  'settings/notifications',
  'settings/deletion',
  'settings/spotlight',
  'settings/account',
  'settings/storage',
  'settings/profile',
  'settings/server',
  'settings/privacy',
  'settings/content',
  'settings/filters',
  'settings/account-list',
  'settings/feature-flags',
  'settings/bulk-actions',
  'accounts/bulk-actions-dialog',
  'accounts/bulk-progress',
  'settings/rss',
  'settings/config',
  'settings/i18n',
  'settings/writing',
  'settings/blue',
  'settings/import-export',
  'settings/mawkingbird-plus',
  'settings/connections/gist',
  'settings/connections',
  'settings/connections/cors-proxy',
  'settings/connections/link-shortener',
  'settings/connections/mastodon',
  'settings/connections/mataroa',
  'settings/connections/github',
  'settings/connections/raindrop',
  'settings/connections/bluesky',
  'settings/connections/dropbox',
  'feeds/lists',
  'publishing/conversations',
  'publishing/write',
  'publishing/write/board',
  'publishing/compose',
  'publishing/compose/tag-helper-dialog',
  'publishing/compose/translate-dialog',
  'accounts/profile/media',
  'settings/connections/doctor',
  'settings/connections/hugo',
  'public-pages/plans',
  'accounts/sign-in/login',
  'accounts/invites',
  'feeds/home',
  'settings/connections/twitter',
  'settings/connections/blogger',
  'settings/connections/openrouter',
  'settings',
  'posts/status-card',
  'reading/rss',
  'feeds/algo',
  'feeds/notifications',
  'feeds/feed-analytics',
  'shell',
  'publishing/drafts',
  'publishing/pastes',
  'publishing/links',
  'posts/share-dialog',
  'discovery/search',
  'observability',
  'accounts/profile',
  'connections/shortener/proxy-consent-dialog',
  'observability/storage-diagnostics',
  'discovery/collection',
  'observability/fault-injection',
  'connections/twitter/twitter-consent-dialog',
  'reading/bookmarks',
  'shell/fail-whale',
  'feeds/lists/list-dialog',
  'accounts/sign-in/login-bluesky',
  'discovery/offsite-directories',
  'feeds/tag',
  'accounts/account-analytics',
  'accounts/interaction-decay-panel',
  'accounts/audience-composition-panel',
  'accounts/engaged-audience-panel',
  'accounts/discovery-panel',
  'accounts/top-boosters-panel',
  'accounts/new-people-panel',
  'discovery/find-friends',
  'discovery/explore',
  'discovery/directory',
  'publishing/posse',
  'shell/leave-dialog',
  'public-pages/docs',
  'feeds/list-timeline',
  'feeds/tag-bundle',
  'discovery/search-server-discovery',
  'feeds/client-list',
  'feeds/server-feed',
  'accounts/sign-in/welcome-back',
  'discovery/server-discovery',
  'admin/reports',
  'shell/bug-report-dialog',
  'feeds/feed-members',
  'admin/accounts',
  'discovery/starter-collection',
  'accounts/first-run',
  'feeds/bluesky-feed',
  'accounts/people-browser',
  'accounts/sign-in/login-chooser',
  'discovery/server-picker',
  'admin/admin-shell',
  'admin/announcements',
  'admin/canonical-blocks',
  'admin/trends',
  'posts/bookmark-provider-dialog',
  'public-pages/server-announcements',
  'moderation/report-dialog',
  'admin/domains',
  'discovery/endorsed-list',
  'feeds/feed-doctor',
  'admin/ip-blocks',
  'posts/history-dialog',
  'public-pages/server-rules',
  'public-pages/server-privacy',
  'public-pages/server-moderated',
  'feeds/just-my-server-card',
  'public-pages/terms',
  'admin/domain-allows',
  'admin/email-blocks',
  'feeds/feed-language-picker',
  'posts/lightbox',
  'accounts/sign-in/bluesky-oauth-callback',
  'discovery/bundled-starter-kits',
  'reading/favourites',
  'publishing/message',
  'feeds/public-timeline',
  'posts/account-list-dialog',
  'admin/metrics',
  'discovery/announcements',
  'accounts/sign-in/unreachable-server-dialog',
  'accounts/analytics',
  'pages/bundled-collections',
  'feeds/lists/bulk-add-dialog',
  'shell/confirm-dialog',
  'public-pages/about',
  'public-pages/credits',
  'public-pages/funding',
];

/**
 * Lines exempted from the hardcoded-text rule.
 *
 * Kept deliberately short, in the same spirit as `check-terminology.mjs`'s
 * ALLOWED: an entry belongs here only when the text is genuinely not interface
 * language — a brand name, a symbol, or a string the user never reads.
 */
const ALLOWED = [
  {
    file: 'shell/shell.html',
    contains: 'mawkingbird.com',
    why: 'The product domain is a brand and navigation target, not interface prose.',
  },
  {
    file: 'reading/rss/add-feed-dialog/add-feed-dialog.html',
    contains: 'placeholder="https://example.com"',
    why: 'An example URL showing the accepted input format, not interface prose.',
  },
  {
    file: 'i18n/locale-picker/locale-picker.ts',
    contains: 'option.name',
    why: 'Language endonyms are deliberately never translated — see locale.ts.',
  },
  {
    file: 'settings/account-list/settings-account-list.html',
    contains: 'placeholder="example.social"',
    why: 'An example domain, not a word. Translating it would suggest a different server exists.',
  },
  {
    file: 'settings/account-list/settings-account-list.html',
    contains: '<code>&#64;someone&#64;example.social</code>',
    why: 'A literal handle shown as a code sample; it is syntax, not prose.',
  },
  {
    file: 'settings/import-export/settings-import-export.html',
    contains: 'placeholder="@Gargron@mastodon.social',
    why: 'Example handles and URLs showing the accepted input format, not prose.',
  },
  {
    file: 'settings/import-export/settings-import-export.html',
    contains: 'placeholder="#photography',
    why: 'Example hashtags showing the accepted input format, not prose.',
  },
  {
    file: 'feeds/home/home.html',
    contains: '<strong>Mawkingbird</strong>',
    why: "The app's own brand name, shown as the author of the pinned anonymous sample post.",
  },
  {
    file: 'feeds/home/home.html',
    contains: '&#64;mawkingbird',
    why: 'A literal handle on the pinned sample post, not prose.',
  },
  {
    file: 'accounts/profile/profile.html',
    contains: '<strong>Mawkingbird</strong>',
    why: "The app's brand name is the author of the pinned anonymous login prompt.",
  },
  {
    file: 'accounts/profile/profile.html',
    contains: '&#64;mawkingbird',
    why: 'A literal product handle on the pinned anonymous login prompt, not prose.',
  },
  {
    file: 'settings/connections/blogger/connection-blogger.html',
    contains: 'placeholder="000000000000-xxxxxxxx.apps.googleusercontent.com"',
    why: 'The shape of a Google client id, shown so one can be recognised. Not prose.',
  },
  {
    file: 'settings/connections/twitter/connection-twitter.html',
    contains: 'placeholder="@NASA"',
    why: 'An example handle showing the accepted input format, not a word.',
  },
  {
    file: 'settings/connections/twitter/connection-twitter.html',
    contains: 'placeholder="@mistersql"',
    why: 'An example handle showing the accepted input format, not a word.',
  },
  {
    file: 'settings/connections/twitter/connection-twitter.html',
    contains: 'placeholder="&#64;AnthropicAI',
    why: 'Example handles and a profile URL showing the accepted paste format.',
  },
  {
    file: 'observability/fault-injection/fault-injection.html',
    contains: 'placeholder="/api/v1/statuses"',
    why: 'An example API path showing the accepted match format, not prose.',
  },
  {
    file: 'observability/fault-injection/fault-injection.html',
    contains: 'placeholder="^/api/v1/statuses/\\d+$"',
    why: 'An example regex showing the accepted match format, not prose.',
  },
  {
    file: 'accounts/account-analytics/account-analytics.html',
    contains: '[class.down]="trend',
    why: 'A trend-arrow ternary (▲/▼/+/%) rendering symbols and digits, not words. The line regex mistakes the "trend" variable name for a text node.',
  },
  {
    file: 'accounts/account-analytics/account-analytics.html',
    contains: "0 ? '▲' : trend",
    why: 'Same trend-arrow ternary (▲/▼/+/%) wrapped onto the next line — symbols and digits, not words.',
  },
  {
    file: 'feeds/lists/bulk-add-dialog/bulk-add-dialog.html',
    contains: 'placeholder="&#64;alice, &#64;bob@example.social',
    why: 'Example handles showing accepted paste syntax, not interface prose.',
  },
];

/** Read a locale dictionary, flattened to dotted keys. */
function loadLocale(code) {
  const path = join(I18N_DIR, `${code}.json`);
  try {
    return flatten(JSON.parse(readFileSync(path, 'utf8')));
  } catch (error) {
    if (error.code === 'ENOENT') {
      return null;
    }
    throw new Error(`${code}.json is not valid JSON: ${error.message}`);
  }
}

/** `{a: {b: 'x'}}` -> `{'a.b': 'x'}`. Keys may already contain dots. */
function flatten(object, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(object)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      flatten(value, path, out);
    } else {
      out[path] = value;
    }
  }
  return out;
}

/** Every source file under `src/app`, as absolute paths. */
function sources(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules') {
      continue;
    }
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      sources(full, out);
    } else if (/\.(html|ts)$/.test(entry) && !entry.endsWith('.spec.ts')) {
      out.push(full);
    }
  }
  return out;
}

const rel = (file) => relative(APP_DIR, file).replace(/\\/g, '/');
const isMigrated = (file) => MIGRATED.some((dir) => rel(file).startsWith(`${dir}/`));

/**
 * Translation keys referenced by a file.
 *
 * Matches the pipe (`'a.b' | transloco`), the service (`translate('a.b')`), the
 * signal helper (`translateSignal('a.b')`), and a bare `key: 'a.b'` property.
 *
 * The last one exists for **indirect keys**: a component holding a list of
 * options (`{days: 365, key: 'settings.anonymous.age.years1'}`) renders them as
 * `{{ option.key | transloco }}`, so the key never appears next to the word
 * `transloco` anywhere. Without this pattern every such key looks like an
 * orphan, and the fix would be to weaken the orphan rule — which is the rule
 * that catches renamed and mistyped keys. Better to recognise the idiom.
 *
 * Declaring a key (`// i18n a.b: English`) also counts as using it, since the
 * declaration is deliberate authorship rather than a leftover.
 */
function keysUsed(text) {
  const found = new Set();
  const patterns = [
    /'([a-zA-Z][\w.]*)'\s*\|\s*transloco/g,
    /translate(?:Signal|Object)?\(\s*'([a-zA-Z][\w.]*)'/g,
    /key:\s*'([a-zA-Z][\w.]*\.[\w.]+)'/g,
    /(?:<!--|\/\/)\s*i18n\s+([\w.]+)\s*:/g,
  ];
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      found.add(match[1]);
    }
  }
  return found;
}

/**
 * User-visible text hardcoded in a template.
 *
 * Deliberately *not* matched, for the same reasons `check-terminology.mjs`
 * skips them: bound expressions, CSS classes, route paths, and anything inside
 * an interpolation. What is matched is the text a reader actually sees.
 */
function hardcoded(line, isTemplate) {
  // A static aria-label / title / placeholder with real words in it.
  const staticAttr = /(?<!\[)(?:aria-label|title|placeholder)="([^"{}]*[A-Za-z]{2,}[^"{}]*)"/;
  const attrMatch = staticAttr.exec(line);
  if (attrMatch && /[A-Za-z]{3,}/.test(attrMatch[1])) {
    return attrMatch[1].trim();
  }
  // Text inside <code> is a sample, not prose: hashtag literals (`#TODO`),
  // storage keys, handles, URLs. Translating any of them would break the thing
  // being demonstrated.
  if (/<code>/.test(line)) {
    return null;
  }
  // A text node between tags: `>Some words<`, with no binding or control flow.
  //
  // Only meaningful in markup. In TypeScript the same shape is just comparison
  // operators — `page() > 0 && page() < lastPage()` reads as a text node to this
  // regex — so inline-template components rely on the attribute rule above and
  // on `i18n` declarations instead.
  if (!isTemplate) {
    return null;
  }
  const textNode = />([^<>{}@]*[A-Za-z]{3,}[^<>{}@]*)</;
  const textMatch = textNode.exec(line);
  if (textMatch) {
    const text = textMatch[1].trim();
    // Single symbols, entities and lone short tokens are not sentences.
    if (text && /[A-Za-z]{3,}/.test(text) && !/^&[a-z]+;$/.test(text)) {
      return text;
    }
  }
  return null;
}

/** The translator's brief; absent entries are fine (see i18n-context/README.md). */
let context = {};
try {
  context = JSON.parse(readFileSync(CONTEXT_PATH, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') {
    throw new Error(`en.context.json is not valid JSON: ${error.message}`);
  }
}

/**
 * Line indices inside an `@if (terminologyAvailable())` block.
 *
 * Brace-counted rather than matched: the block contains nested control flow, so
 * stopping at the first `}` would leave most of it unguarded.
 */
function guardedLines(text) {
  const lines = text.split('\n');
  const inside = new Set();
  let depth = 0;
  let open = false;
  lines.forEach((line, index) => {
    if (!open && line.includes('@if (terminologyAvailable())')) {
      open = true;
      depth = 0;
    }
    if (!open) {
      return;
    }
    inside.add(index);
    depth += (line.match(/\{/g) ?? []).length;
    depth -= (line.match(/\}/g) ?? []).length;
    if (depth <= 0 && line.includes('}')) {
      open = false;
    }
  });
  return inside;
}

const problems = [];
const usedKeys = new Set();

for (const file of sources(APP_DIR)) {
  const text = readFileSync(file, 'utf8');
  for (const key of keysUsed(text)) {
    usedKeys.add(key);
  }
  if (!isMigrated(file)) {
    continue;
  }
  // Blocks guarded by `@if (terminologyAvailable())` render only under English
  // by decree (sprint/ui-i18n-0-overview.md): the post/tweet/florp vocabulary is
  // an English-only feature, so its picker is hidden rather than translated.
  // Requiring keys there would mean translating options that exist to be English
  // jokes, for readers who are never shown them.
  const guarded = guardedLines(text);
  text.split('\n').forEach((line, index) => {
    if (guarded.has(index)) {
      return;
    }
    const offender = hardcoded(line, file.endsWith('.html'));
    if (!offender) {
      return;
    }
    const exempt = ALLOWED.some(
      (entry) => entry.file === rel(file) && line.includes(entry.contains),
    );
    if (!exempt) {
      problems.push(`${rel(file)}:${index + 1}  hardcoded text: "${offender}"`);
    }
  });
}

// ---- Rule 2: keys and en.json must agree ----

const en = loadLocale('en');
if (!en) {
  console.error(`\nMissing ${join('public', 'i18n', 'en.json')} — the source dictionary.\n`);
  process.exit(1);
}

for (const key of [...usedKeys].sort()) {
  if (!(key in en)) {
    problems.push(`en.json is missing key "${key}" (used in a template or source)`);
  }
}
for (const key of Object.keys(en).sort()) {
  if (!usedKeys.has(key)) {
    problems.push(`en.json has orphan key "${key}" (nothing uses it)`);
  }
}

// ---- Rule 4: a translation must not corrupt what it translates ----
//
// This is the only review available for a language nobody on the project reads.
// A wrong *word* is invisible and survivable; a dropped `{{name}}` renders a
// blank where a username should be, in every locale that has it, forever. So
// structural damage is fatal and linguistic judgement is advisory.

/** `{{name}}` placeholders in a string, sorted. */
function placeholders(text) {
  return [...String(text).matchAll(/\{\{\s*([\w.]+)\s*\}\}/g)].map((m) => m[1]).sort();
}

/** Inline markup tag names in a string, sorted. */
function markup(text) {
  return [...String(text).matchAll(/<\/?([a-zA-Z][\w-]*)/g)].map((m) => m[1].toLowerCase()).sort();
}

const localeCodes = readdirSync(I18N_DIR)
  .filter((name) => name.endsWith('.json') && name !== 'en.json')
  .map((name) => name.replace(/\.json$/, ''))
  .sort();

const advisories = [];

for (const code of localeCodes) {
  const dict = loadLocale(code);
  if (!dict) {
    continue;
  }
  for (const [key, value] of Object.entries(dict)) {
    if (!(key in en)) {
      problems.push(`${code}.json has orphan key "${key}" (not in en.json)`);
      continue;
    }
    const wanted = placeholders(en[key]).join(', ');
    const got = placeholders(value).join(', ');
    if (!placeholdersMatch(key, en[key], value)) {
      problems.push(
        `${code}.json "${key}" placeholder mismatch: en has [${wanted}], ${code} has [${got}]`,
      );
    }
    const wantedTags = markup(en[key]).join(', ');
    const gotTags = markup(value).join(', ');
    if (wantedTags !== gotTags) {
      problems.push(
        `${code}.json "${key}" markup mismatch: en has [${wantedTags}], ${code} has [${gotTags}]`,
      );
    }
    if (String(value).trim() === String(en[key]).trim()) {
      advisories.push(`${code} "${key}" is identical to English`);
    }
    const max = context[key]?.max;
    if (typeof max === 'number' && String(value).length > max) {
      advisories.push(`${code} "${key}" is ${String(value).length} chars, over its ${max} budget`);
    }
  }
}

// ---- Rule 2b: require complete coverage of the protected UI in each locale ----
const CORE_PREFIXES = [
  'shell.',
  'pages.home.',
  'pages.conversations.',
  'pages.profile.',
  'pages.notifications.',
  'pages.search.',
  'pages.write.',
  'pages.login',
  'settings.profile.',
  'firstRun.',
  'loginChooser.',
  'addAccount.',
  'compose.',
];
const RADIO_PREFIXES = [
  'radio.',
  'findSingles.',
  'playlist.',
  'playlists.',
  'singles.',
  'studio.',
  'trackResult.',
  'podcastKits.',
  'listen.',
  'share.',
  'settings.radio.',
];
const TWITTER_IMPORT_PREFIXES = ['unbird.', 'twitterImport.', 'settings.importExport.twitter.'];
const LITE_PREFIXES = ['lite.', 'offlineBanner.', 'shell.connection.', 'outbox.', 'connection.'];
const LITE_KEYS = [
  // The Lite nav and headings reuse the full app's short names.
  'shell.nav.home',
  'shell.nav.inbox',
  'shell.nav.chat',
  'shell.nav.search',
  'shell.nav.videos',
  'shell.menu.write',
  'listDialog.lists',
  'pages.bookmarks.tab.bookmarks',
  'shell.modeNav.mode.radio',
  // Offline and low-bandwidth strings shown inside Lite or one tap from it.
  'statusCard.showHeldImages',
  'statusCard.playMedia',
  'settings.writing.offline',
  'settings.writing.offline.hint',
  'compose.savedToOutbox',
  'pages.drafts.outbox',
  'pages.observability.connection',
  'pages.observability.connectionTitle',
  'settings.blue.dataSaver',
  'settings.blue.dataSaver.auto',
  'settings.blue.dataSaver.always',
  'settings.blue.dataSaver.never',
  'settings.blue.lite.hint',
  'settings.blue.lite.open',
];
const liteKeys = Object.keys(en).filter(
  (key) => LITE_KEYS.includes(key) || LITE_PREFIXES.some((prefix) => key.startsWith(prefix)),
);
const liteKeySet = new Set(liteKeys);
const requiredPrefixAreas = [
  { name: 'Core screens', prefixes: CORE_PREFIXES },
  { name: 'Radio', prefixes: RADIO_PREFIXES },
  { name: 'Twitter Import', prefixes: TWITTER_IMPORT_PREFIXES },
].map(({ name, prefixes }) => ({
  name,
  keys: Object.keys(en).filter(
    (key) =>
      !liteKeySet.has(key) &&
      context[key]?.translate !== false &&
      prefixes.some((prefix) => key.startsWith(prefix)),
  ),
  gaps: [],
}));

const requiredAreas = [{ name: 'Lite', keys: liteKeys, gaps: [] }, ...requiredPrefixAreas];
const hasTranslation = (dictionary, key) =>
  typeof dictionary[key] === 'string' && dictionary[key].trim().length > 0;

const localeRegistry = readFileSync(join(APP_DIR, 'i18n', 'locale.ts'), 'utf8');
for (const list of ['PRODUCTION_LOCALES', 'IN_PROGRESS_LOCALES']) {
  const declaration = localeRegistry.match(
    new RegExp(`export const ${list} = \\[([\\s\\S]*?)\\] as const`),
  );
  if (!declaration) throw new Error(`Cannot read ${list} in i18n/locale.ts`);
  for (const [, code] of declaration[1].matchAll(/'([^']+)'/g)) {
    if (code !== 'en' && !localeCodes.includes(code)) {
      problems.push(`Missing dictionary: ${code}.json`);
    }
  }
}

for (const code of localeCodes) {
  const dict = loadLocale(code) ?? {};
  for (const { name, keys, gaps } of requiredAreas) {
    const missing = keys.filter((key) => !hasTranslation(dict, key));
    if (!missing.length) continue;
    gaps.push(`${code} ${missing.length}`);
    problems.push(
      `${code}.json is missing ${missing.length} required ${name} key(s): ` +
        missing.slice(0, 8).join(', ') +
        (missing.length > 8 ? ', …' : ''),
    );
  }
}
for (const { name, keys, gaps } of requiredAreas) {
  const status = gaps.length ? `missing ${gaps.join(', ')}` : 'complete';
  console.log(`${name} coverage (${keys.length} keys): ${status}`);
}

if (problems.length > 0) {
  console.error('\ni18n problems:\n');
  for (const problem of problems) {
    console.error(`  - ${problem}`);
  }
  console.error(
    '\nMove user-visible text into a `// i18n <key>: <English>` declaration and\n' +
      "reference it by key: {{ 'area.thing' | transloco }}. Run `npm run i18n:extract`\n" +
      'to regenerate en.json. A placeholder or tag lost in translation renders a blank\n' +
      'where real content belongs; see the translate-ui skill (.claude/skills/translate-ui).\n' +
      'If a string genuinely is not interface language, add a justified entry to\n' +
      'ALLOWED in scripts/check-i18n.mjs.\n',
  );
  process.exit(1);
}

// ---- Rule 3: coverage and advisories, reported and never fatal ----

// Keys marked `"translate": false` in the context file are never offered for
// translation (see scripts/i18n-todo.mjs), so counting them against coverage
// would permanently cap every locale below 100% for work nobody should do.
const doNotTranslate = new Set(
  Object.entries(context)
    .filter(([, note]) => note && note.translate === false)
    .map(([key]) => key),
);
const translatable = Object.keys(en).filter((key) => !doNotTranslate.has(key));
const total = translatable.length;

console.log(
  `i18n OK — ${Object.keys(en).length} keys, ${MIGRATED.length} migrated ` +
    `director${MIGRATED.length === 1 ? 'y' : 'ies'}.`,
);

if (localeCodes.length > 0) {
  const coverage = localeCodes.map((code) => {
    const dict = loadLocale(code) ?? {};
    const done = translatable.filter((key) => hasTranslation(dict, key)).length;
    return `${code} ${Math.round((done / total) * 100)}%`;
  });
  // Never fatal: an incomplete locale falls back to English key by key, which is
  // what lets a feature ship before its translations do. See the header.
  console.log(`Coverage: ${coverage.join('  ')}`);
}

// Advisories are counted, not listed: most are deliberate (brand names stay in
// English) and the list runs to hundreds. VERBOSE=1 lists them all.
if (advisories.length > 0) {
  if (process.env.VERBOSE) {
    console.log(`\nAdvisory (not failures):`);
    for (const advisory of advisories) {
      console.log(`  - ${advisory}`);
    }
  } else {
    const identical = advisories.filter((advisory) => advisory.endsWith('identical to English'));
    console.log(
      `Advisory (not failures): ${identical.length} identical to English, ` +
        `${advisories.length - identical.length} over budget. VERBOSE=1 lists them.`,
    );
  }
}
