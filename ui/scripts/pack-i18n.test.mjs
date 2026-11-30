import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { packDictionaries } from './pack-i18n.mjs';

test('stable content URLs, language isolation, minification and deployed bytes', () => {
  const source = mkdtempSync(join(tmpdir(), 'mawkingbird-i18n-'));
  const output = join(source, 'hashed');
  const manifest = join(source, 'manifest.ts');
  writeFileSync(join(source, 'en.json'), '{ "hello": "Hello" }');
  writeFileSync(join(source, 'zh-Hant.json'), '{"hello":"你好"}');
  const first = packDictionaries(source, output, manifest);
  const second = packDictionaries(source, output, manifest);
  assert.deepEqual(first, second);
  assert.match(first['zh-Hant'], /^i18n\/hashed\/zh-Hant\.[a-f0-9]{64}\.json$/);
  assert.equal(readFileSync(join(output, first.en.split('/').at(-1)), 'utf8'), '{"hello":"Hello"}');
  writeFileSync(join(source, 'en.json'), '{"hello":"Welcome"}');
  const third = packDictionaries(source, output, manifest);
  assert.notEqual(first.en, third.en);
  assert.equal(first['zh-Hant'], third['zh-Hant']);
  assert.ok(readFileSync(manifest, 'utf8').includes(third.en));
});

test('all supported production npm builds generate and select the manifest', () => {
  const ui = resolve(import.meta.dirname, '..');
  const scripts = JSON.parse(readFileSync(join(ui, 'package.json'), 'utf8')).scripts;
  for (const hook of ['prebuild', 'prebuild:mockingbird', 'prebuild:seo']) {
    assert.ok(scripts[hook].startsWith('node scripts/pack-i18n.mjs &&'));
  }
  for (const hook of ['prestart', 'pretest:api:live']) {
    assert.equal(scripts[hook], 'node scripts/pack-i18n.mjs');
  }
  const integration = readFileSync(join(ui, 'scripts/run-integration.sh'), 'utf8');
  assert.match(integration, /node scripts\/pack-i18n\.mjs/);
  assert.ok(integration.indexOf('node scripts/pack-i18n.mjs') < integration.indexOf('uv run'));
  const configs = JSON.parse(readFileSync(join(ui, 'angular.json'), 'utf8')).projects.ui.architect
    .build.configurations;
  for (const name of ['production', 'mockingbird']) {
    assert.ok(
      configs[name].fileReplacements.some((r) =>
        r.with.endsWith('dictionary-manifest.generated.ts'),
      ),
    );
  }
});
