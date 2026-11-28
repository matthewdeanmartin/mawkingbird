import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const script = fileURLToPath(new URL('./i18n-quality-sample.mjs', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const write = (path, data) => writeFileSync(path, JSON.stringify(data), 'utf8');

function fixture(t, { size = 20, deCount = size } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'i18n-quality-'));
  t.after(() =>
    import('node:fs/promises').then(({ rm }) => rm(dir, { recursive: true, force: true })),
  );
  const entries = (count, prefix) =>
    Object.fromEntries(Array.from({ length: count }, (_, i) => [`row${i}`, `${prefix} ${i}`]));
  write(join(dir, 'en.json'), {
    search: entries(size, 'English'),
    searchExtra: { other: 'Other' },
  });
  write(join(dir, 'de.json'), { search: entries(deCount, 'Deutsch') });
  write(join(dir, 'fr.json'), { search: entries(size, 'Français') });
  return dir;
}

function screen(dir, output, sampleSize = '6') {
  const result = run(
    'screen',
    '--catalogs',
    dir,
    '--prefix',
    'search',
    '--seed',
    'test-draw',
    '--size',
    sampleSize,
    '--out',
    output,
  );
  assert.equal(result.status, 0, result.stderr);
  return read(output);
}

function grade(packet, isError) {
  for (const review of packet.reviews) {
    review.reviewer = 'fixture';
    for (const entry of review.entries) {
      if (entry.verdict === 'missing') continue;
      entry.verdict = isError(review.locale, entry.key) ? 'error' : 'ok';
      entry.note = entry.verdict === 'error' ? 'Wrong description' : '';
    }
  }
}

test('shares a reproducible first draw and confirms the top locale on fresh keys', (t) => {
  const dir = fixture(t);
  const first = join(dir, 'first.json');
  const second = join(dir, 'second.json');
  const packet = screen(dir, first);
  const repeat = screen(dir, join(dir, 'repeat.json'));
  assert.deepEqual(repeat.source, packet.source);
  assert.equal(packet.keys.length, 20);
  for (const item of packet.reviews) {
    assert.deepEqual(
      item.entries.map(({ key }) => key),
      Object.keys(packet.source),
    );
  }
  const view = run('review', '--in', first, '--locale', 'fr');
  assert.equal(view.status, 0, view.stderr);
  assert.equal(JSON.parse(view.stdout).length, 6);
  grade(packet, (locale) => locale === 'fr');
  write(first, packet);
  const selected = run('confirm', '--in', first, '--out', second, '--top', '1', '--size', '14');
  assert.equal(selected.status, 0, selected.stderr);
  const heldOut = read(second);
  assert.deepEqual(
    heldOut.reviews.map(({ locale }) => locale),
    ['fr'],
  );
  assert.equal(heldOut.reviews[0].entries.length, 14);
  for (const key of Object.keys(heldOut.source))
    assert.equal(Object.hasOwn(packet.source, key), false);
  grade(heldOut, () => false);
  write(second, heldOut);
  const report = run('report', '--in', second, '--threshold', '30');
  assert.equal(report.status, 0, report.stderr);
  assert.match(report.stdout, /30\.0%–30\.0%/);
  assert.match(report.stdout, /at or below threshold/);
});

test('handles missing entries and refuses incomplete edits and source drift', (t) => {
  const dir = fixture(t, { deCount: 1 });
  const first = join(dir, 'first.json');
  const second = join(dir, 'second.json');
  const packet = screen(dir, first);
  assert.ok(packet.reviews[0].entries.some(({ verdict }) => verdict === 'missing'));
  const advance = () => run('confirm', '--in', first, '--out', second);
  assert.match(advance().stderr, /give an ok or error verdict/);
  grade(packet, () => false);
  packet.reviews[1].entries[0].translation = 'modified text';
  write(first, packet);
  assert.match(advance().stderr, /outside editable review fields/);
  const original = screen(dir, join(dir, 'original.json'));
  grade(original, () => false);
  write(first, original);
  const de = read(join(dir, 'de.json'));
  de.search.row0 = 'Changed in scope';
  write(join(dir, 'de.json'), de);
  assert.match(advance().stderr, /de changed within the audit scope/);
});

test('reports an exact finite-population interval for a partial fresh sample', (t) => {
  const dir = fixture(t, { size: 10 });
  const first = join(dir, 'first.json');
  const second = join(dir, 'second.json');
  const packet = screen(dir, first, '2');
  grade(packet, () => false);
  write(first, packet);
  const selected = run('confirm', '--in', first, '--out', second, '--locale', 'de', '--size', '4');
  assert.equal(selected.status, 0, selected.stderr);
  const heldOut = read(second);
  grade(heldOut, () => false);
  write(second, heldOut);
  // Zero in four of eight still fits three errors (5/70 probability),
  // but not four errors (1/70), at the 2.5% tail.
  const report = run('report', '--in', second);
  assert.equal(report.status, 0, report.stderr);
  assert.match(report.stdout, /0\.0%–30\.0%/);
  assert.match(report.stdout, /uncertain/);
});

test('tops up missing screen translations and reports ties at the shortlist cutoff', (t) => {
  const dir = fixture(t, { deCount: 10 });
  const first = join(dir, 'first.json');
  const second = join(dir, 'second.json');
  const packet = screen(dir, first);
  const de = packet.reviews.find(({ locale }) => locale === 'de');
  assert.ok(de.entries.some(({ verdict }) => verdict === 'missing'));
  const present = de.entries.filter(({ translation }) => translation !== null);
  assert.equal(present.length, 6);
  grade(packet, () => false);
  write(first, packet);
  const selected = run('confirm', '--in', first, '--out', second, '--top', '1');
  assert.equal(selected.status, 0, selected.stderr);
  const heldOut = read(second);
  assert.deepEqual(heldOut.ties, ['fr']);
  assert.equal(heldOut.reviews[0].entries.length, 4);
  const used = new Set(de.entries.map(({ key }) => key));
  assert.ok(heldOut.reviews[0].entries.every(({ key }) => !used.has(key)));
});
