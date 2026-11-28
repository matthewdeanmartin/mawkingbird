import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { canonical, digest, flatten } from './i18n-compact.mjs';

const ui = fileURLToPath(new URL('../', import.meta.url));
const defaultCatalogs = join(ui, 'public/i18n');
const read = (path) => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
const version = 1;
const localePattern = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;

const help = `
Review catalog translations in two rounds, without modifying catalogs.

  node scripts/i18n-quality-sample.mjs screen --out FILE
      [--size 12] [--seed SEED] [--locale LOCALE ...] [--catalogs DIR]
      [--handoff FILE] [--prefix KEY_PREFIX] [--context FILE]
  node scripts/i18n-quality-sample.mjs confirm --in FILE --out FILE
      [--size 36] [--top 3] [--locale LOCALE ...] [--catalogs DIR] [--context FILE]
  node scripts/i18n-quality-sample.mjs review --in FILE --locale LOCALE
  node scripts/i18n-quality-sample.mjs report --in FILE [--threshold 20]

Edit reviewer and verdict in each packet before advancing. Use "ok" or "error"
and leave an explanatory note for each error. Missing translations are counted
from the catalog and are excluded from the translation-error rate.
`;

function options(command, args) {
  const names = {
    screen: ['out', 'size', 'seed', 'locale', 'catalogs', 'handoff', 'prefix', 'context'],
    confirm: ['in', 'out', 'size', 'top', 'locale', 'catalogs', 'context'],
    review: ['in', 'locale'],
    report: ['in', 'threshold'],
  }[command];
  return parseArgs({
    args,
    options: Object.fromEntries(
      names.map((name) => [name, { type: 'string', multiple: name === 'locale' }]),
    ),
  }).values;
}

function required(values, name) {
  if (!values[name]?.trim()) throw new Error(`--${name} is required`);
  return values[name];
}

function integer(value, fallback, name, min = 1, max = 500) {
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(n) || n < min || n > max) {
    throw new Error(`--${name} must be an integer from ${min} to ${max}`);
  }
  return n;
}

function catalog(directory, locale) {
  return flatten(read(join(directory, `${locale}.json`)));
}

function localesIn(directory) {
  return readdirSync(directory)
    .filter((file) => file.endsWith('.json'))
    .map((file) => file.slice(0, -5))
    .filter((locale) => locale !== 'en' && localePattern.test(locale))
    .sort();
}

function selectLocales(requested, available) {
  const locales = [...new Set(requested ?? available)].sort();
  if (!locales.length) throw new Error('No locales selected');
  for (const locale of locales) {
    if (!available.includes(locale)) throw new Error(`Unknown locale: ${locale}`);
  }
  return locales;
}

function scopeKeys(english, handoff, prefix) {
  const keys = handoff ? [...handoff.changed, ...handoff.added] : Object.keys(english);
  for (const key of keys) {
    if (typeof english[key] !== 'string' || !english[key].trim()) {
      throw new Error(`Scoped key has no English text: ${key}`);
    }
  }
  const result = [...new Set(keys)]
    .filter((key) => !prefix || key === prefix || key.startsWith(`${prefix}.`))
    .sort();
  if (!result.length) throw new Error('No English strings match the scope');
  return result;
}

function sample(keys, size, seed, round, locale = '') {
  // Hash order gives a deterministic random permutation without relying on catalog order.
  return keys
    .map((key) => [digest(JSON.stringify([version, seed, round, locale, key])), key])
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .slice(0, size)
    .map(([, key]) => key);
}

function localized(dict, key) {
  const value = dict[key];
  return typeof value === 'string' && value.trim() ? value : null;
}

function snapshot(keys, dict) {
  return digest(JSON.stringify(keys.map((key) => [key, localized(dict, key)])));
}

function makeReview(locale, dict, keys, population) {
  return {
    locale,
    reviewer: '',
    population,
    entries: keys.map((key) => {
      const translation = localized(dict, key);
      return { key, translation, verdict: translation === null ? 'missing' : null, note: '' };
    }),
  };
}

function contextFor(path, keys) {
  if (!path) return {};
  const context = read(path);
  return Object.fromEntries(keys.filter((key) => context[key]).map((key) => [key, context[key]]));
}

function packetBody({ hash, ...body }) {
  return {
    ...body,
    reviews: body.reviews.map(({ reviewer, entries, ...review }) => ({
      ...review,
      entries: entries.map(({ key, translation }) => ({ key, translation })),
    })),
  };
}

function save(path, packet) {
  mkdirSync(dirname(resolve(path)), { recursive: true });
  const hash = digest(canonical(packetBody(packet)));
  writeFileSync(path, JSON.stringify({ ...packet, hash }, null, 2) + '\n', { flag: 'wx' });
}

function readPacket(path, phase) {
  const packet = read(path);
  if (
    packet.version !== version ||
    !['screen', 'confirm'].includes(packet.phase) ||
    (phase && packet.phase !== phase)
  ) {
    throw new Error(`Expected a version ${version} ${phase ?? 'audit'} packet`);
  }
  if (packet.hash !== digest(canonical(packetBody(packet)))) {
    throw new Error('Packet changed outside editable review fields');
  }
  return packet;
}

function review(args) {
  const packet = readPacket(required(args, 'in'));
  if (args.locale?.length !== 1) throw new Error('Pass exactly one --locale');
  const item = packet.reviews.find(({ locale }) => locale === args.locale[0]);
  if (!item) throw new Error(`Locale not in packet: ${args.locale[0]}`);
  const rows = item.entries.filter(({ translation }) => translation !== null);
  console.log(
    JSON.stringify(
      rows.map((entry) => ({
        ...entry,
        english: packet.source[entry.key],
        context: packet.context[entry.key] ?? null,
      })),
      null,
      2,
    ),
  );
}

function summarize(review) {
  let errors = 0;
  let reviewed = 0;
  for (const { key, translation, verdict, note } of review.entries) {
    if (translation === null) {
      if (verdict !== 'missing') throw new Error(`${review.locale} ${key}: keep missing verdict`);
      continue;
    }
    if (!['ok', 'error'].includes(verdict)) {
      throw new Error(`${review.locale} ${key}: give an ok or error verdict`);
    }
    if (verdict === 'error' && (typeof note !== 'string' || !note.trim())) {
      throw new Error(`${review.locale} ${key}: explain the error in note`);
    }
    reviewed++;
    if (verdict === 'error') errors++;
  }
  if (reviewed && (typeof review.reviewer !== 'string' || !review.reviewer.trim())) {
    throw new Error(`${review.locale}: enter a reviewer label`);
  }
  return {
    locale: review.locale,
    reviewer: review.reviewer,
    translated: review.population,
    reviewed,
    errors,
  };
}

function screen(args) {
  const out = required(args, 'out');
  const directory = resolve(args.catalogs ?? defaultCatalogs);
  const english = catalog(directory, 'en');
  const handoff = args.handoff ? read(args.handoff) : null;
  const keys = scopeKeys(english, handoff, args.prefix);
  const seed = args.seed ?? randomBytes(12).toString('hex');
  const size = integer(args.size, 12, 'size');
  const selected = sample(keys, size, seed, 'screen');
  const shared = new Set(selected);
  const extra = keys.filter((key) => !shared.has(key));
  const contextPath = args.context
    ? resolve(args.context)
    : directory === defaultCatalogs
      ? join(ui, 'i18n-context/en.context.json')
      : null;
  const locales = selectLocales(args.locale, localesIn(directory));
  const snapshots = {};
  const reviews = locales.map((locale) => {
    const dict = catalog(directory, locale);
    snapshots[locale] = snapshot(keys, dict);
    const population = keys.filter((key) => localized(dict, key) !== null).length;
    const target = size - selected.filter((key) => localized(dict, key) !== null).length;
    const topUp = sample(
      extra.filter((key) => localized(dict, key) !== null),
      target,
      seed,
      'screen-top-up',
      locale,
    );
    return makeReview(locale, dict, [...selected, ...topUp], population);
  });
  const reviewedKeys = [
    ...new Set(reviews.flatMap(({ entries }) => entries.map(({ key }) => key))),
  ];
  const context = contextFor(contextPath, keys);
  save(out, {
    version,
    phase: 'screen',
    seed,
    directory,
    keys,
    snapshots,
    contextPath,
    sharedSize: selected.length,
    scope: { handoff: args.handoff ?? null, prefix: args.prefix ?? null },
    englishHash: snapshot(keys, english),
    contextHash: digest(canonical(context)),
    source: Object.fromEntries(reviewedKeys.map((key) => [key, english[key]])),
    context: Object.fromEntries(
      reviewedKeys.filter((key) => context[key]).map((key) => [key, context[key]]),
    ),
    reviews,
  });
  console.log(
    `Screen: ${selected.length} shared keys, up to ${size} translations per locale across ${locales.length} locales (${keys.length} keys in scope).`,
  );
}

function confirm(args) {
  const out = required(args, 'out');
  const first = readPacket(required(args, 'in'), 'screen');
  const directory = resolve(args.catalogs ?? first.directory);
  const english = catalog(directory, 'en');
  if (snapshot(first.keys, english) !== first.englishHash) {
    throw new Error('English changed within the audit scope. Start a new screen.');
  }
  const context = contextFor(args.context ? resolve(args.context) : first.contextPath, first.keys);
  if (digest(canonical(context)) !== first.contextHash) {
    throw new Error('Translation context changed within the audit scope. Start a new screen.');
  }
  const screened = first.reviews.map(summarize);
  const ranking = screened
    .filter((row) => row.reviewed > 0)
    .sort(
      (a, b) =>
        b.errors / b.reviewed - a.errors / a.reviewed ||
        b.reviewed - a.reviewed ||
        a.locale.localeCompare(b.locale),
    );
  const top = integer(args.top, 3, 'top');
  const size = integer(args.size, 36, 'size');
  const selectable = screened
    .filter((row) => row.reviewed < row.translated)
    .map((row) => row.locale);
  const eligible = ranking.filter((row) => selectable.includes(row.locale));
  const candidates = args.locale
    ? selectLocales(args.locale, selectable)
    : eligible.slice(0, top).map((row) => row.locale);
  for (const { locale } of screened) {
    if (snapshot(first.keys, catalog(directory, locale)) !== first.snapshots[locale]) {
      throw new Error(
        `${locale} changed within the audit scope. Start a new screen or use the original catalogs.`,
      );
    }
  }
  const reviews = first.reviews
    .filter(({ locale }) => candidates.includes(locale))
    .map(({ locale, entries }) => {
      const dict = catalog(directory, locale);
      const used = new Set(entries.map(({ key }) => key));
      const remaining = first.keys.filter((key) => !used.has(key) && localized(dict, key) !== null);
      return makeReview(
        locale,
        dict,
        sample(remaining, size, first.seed, 'confirm', locale),
        remaining.length,
      );
    });
  const source = Object.fromEntries(
    reviews.flatMap(({ entries }) => entries.map(({ key }) => [key, english[key]])),
  );
  const bound = eligible[Math.min(top, eligible.length) - 1];
  const ties =
    args.locale || !bound
      ? []
      : eligible
          .slice(top)
          .filter((row) => row.errors * bound.reviewed === bound.errors * row.reviewed)
          .map((row) => row.locale);
  save(out, {
    version,
    phase: 'confirm',
    seed: first.seed,
    scope: first.scope,
    population: first.keys.length,
    screenHash: first.hash,
    screened,
    ranking: ranking.map((row) => row.locale),
    ties,
    source,
    reviews,
    context: Object.fromEntries(
      Object.keys(source)
        .filter((key) => context[key])
        .map((key) => [key, context[key]]),
    ),
  });
  showScreen(
    screened,
    ranking.map((row) => row.locale),
    first.keys.length,
  );
  console.log(`Confirm: ${candidates.join(', ') || 'all translated strings already reviewed'}.`);
  if (ties.length)
    console.log(`Also tied at the cutoff: ${ties.join(', ')}. Use --locale to include them.`);
}

// Invert two hypergeometric tails to get a 95% interval for the finite remainder.
function errorBounds(population, draws, errors) {
  if (draws === population) return [errors, errors];
  const factorial = [0];
  for (let i = 1; i <= population; i++) factorial.push(factorial[i - 1] + Math.log(i));
  const choose = (n, k) =>
    k < 0 || k > n ? -Infinity : factorial[n] - factorial[k] - factorial[n - k];
  const denominator = choose(population, draws);
  function tail(successes, from, through) {
    let total = 0;
    for (let i = from; i <= through; i++) {
      total += Math.exp(
        choose(successes, i) + choose(population - successes, draws - i) - denominator,
      );
    }
    return total;
  }
  function firstTrue(lo, hi, predicate) {
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (predicate(mid)) hi = mid;
      else lo = mid + 1;
    }
    return lo;
  }
  const max = population - draws + errors;
  const lower = firstTrue(errors, max, (k) => tail(k, errors, draws) >= 0.025);
  const upper = firstTrue(errors, max + 1, (k) => tail(k, 0, errors) < 0.025) - 1;
  return [lower, upper];
}

function percent(x, n) {
  if (!n) return 'n/a';
  const value = (100 * x) / n;
  if (value > 0 && value < 0.1) return '<0.1%';
  return `${value.toFixed(1)}%`;
}
const ratio = (row) => `${row.errors}/${row.reviewed} (${percent(row.errors, row.reviewed)})`;

function showScreen(rows, ranking, population) {
  const byLocale = new Map(rows.map((row) => [row.locale, row]));
  const ordered = ranking.map((locale) => byLocale.get(locale));
  console.table(
    [...ordered, ...rows.filter((row) => !ranking.includes(row.locale))].map((row) => {
      const rank = ordered.findIndex(
        (other) => other.errors * row.reviewed === row.errors * other.reviewed,
      );
      return {
        locale: row.locale,
        rank: row.reviewed ? rank + 1 : 'no translations',
        errors: ratio(row),
        missing: `${population - row.translated}/${population}`,
      };
    }),
  );
}

function report(args) {
  const packet = readPacket(required(args, 'in'), 'confirm');
  const threshold = integer(args.threshold, 20, 'threshold', 0, 100);
  const confirmed = packet.reviews.map(summarize);
  const byLocale = new Map(confirmed.map((row) => [row.locale, row]));
  const estimates = packet.screened
    .flatMap((screened) => {
      const fresh = byLocale.get(screened.locale);
      if (!fresh && (!screened.translated || screened.reviewed !== screened.translated)) return [];
      const [lo, hi] = fresh ? errorBounds(fresh.translated, fresh.reviewed, fresh.errors) : [0, 0];
      const total =
        screened.errors + (fresh ? (fresh.errors / fresh.reviewed) * fresh.translated : 0);
      const lower = (screened.errors + lo) / screened.translated;
      const upper = (screened.errors + hi) / screened.translated;
      return [
        {
          locale: screened.locale,
          screen: ratio(screened),
          fresh: fresh ? ratio(fresh) : 'census',
          estimate: percent(total, screened.translated),
          interval: `${percent(lower, 1)}–${percent(upper, 1)}`,
          action:
            lower * 100 > threshold
              ? 'above threshold'
              : upper * 100 <= threshold
                ? 'at or below threshold'
                : 'uncertain',
          rate: total / screened.translated,
        },
      ];
    })
    .sort((a, b) => b.rate - a.rate);
  showScreen(packet.screened, packet.ranking, packet.population);
  console.table(estimates.map(({ rate, ...row }) => row));
  if (packet.ties.length) console.log(`Screen cutoff also tied: ${packet.ties.join(', ')}.`);
  console.log(`Intervals are 95% per locale. Threshold: ${threshold}% of translated strings.`);
  console.log('Estimates cover the audited snapshot. Screen-only ranks are provisional.');
}

try {
  const [command, ...args] = process.argv.slice(2);
  if (!command || ['--help', '-h'].includes(command) || args.includes('--help')) {
    console.log(help.trim());
  } else {
    const commands = { screen, confirm, review, report };
    if (!Object.hasOwn(commands, command)) {
      throw new Error('Expected screen, confirm, review, or report. See --help.');
    }
    commands[command](options(command, args));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
