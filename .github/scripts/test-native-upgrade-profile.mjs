import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createServer } from 'node:net';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as delay } from 'node:timers/promises';

if (process.platform !== 'win32' || process.env.RUNNER_ENVIRONMENT !== 'github-hosted') {
  throw new Error('Run this fixture in the disposable Windows installer job.');
}
const [exe, version, archive, mode] = process.argv.slice(2);
const backup = join(dirname(archive), 'archive.before-upgrade-fixture.sqlite3');
const handleId = 'a'.repeat(43);
const handle = 'native-mastodon:' + handleId;
const { chromium } = createRequire(new URL('../../ui/package.json', import.meta.url))('@playwright/test');
const socket = createServer();
await new Promise(resolve => socket.listen(0, '127.0.0.1', resolve));
const port = socket.address().port;
await new Promise(resolve => socket.close(resolve));
// Give this chain its own WebView2 environment, shared across every installer and restart.
const app = spawn(exe, [], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'], env: {
  ...process.env,
  WEBVIEW2_USER_DATA_FOLDER: join(process.env.RUNNER_TEMP, 'mawkingbird-upgrade-webview'),
  WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${port}`,
} });
let stderr = '';
let launchError;
app.on('error', error => { launchError = error; });
app.stderr.on('data', data => { stderr = (stderr + data).slice(-3000); });
let browser;
try {
  const deadline = Date.now() + 45_000;
  let lastError;
  while (!browser && Date.now() < deadline) {
    if (launchError) throw launchError;
    if (app.exitCode !== null || app.signalCode !== null) {
      throw new Error(`Installed ${version} exited before WebView2 attached: ${app.exitCode ?? app.signalCode}. ${stderr}`);
    }
    try {
      const endpoint = await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(2000) });
      const { webSocketDebuggerUrl } = await endpoint.json();
      browser = await chromium.connectOverCDP(webSocketDebuggerUrl, { timeout: 10_000, noDefaults: true });
    } catch (error) {
      lastError = error.cause?.message ?? error.message;
      await delay(300);
    }
  }
  assert.ok(browser, `Installed ${version} PID ${app.pid}: WebView2 attach timed out. Last error: ${lastError}. ${stderr}`);
  const context = browser.contexts()[0];
  const page = context.pages()[0] ?? await context.waitForEvent('page');
  await page.waitForURL('http://tauri.localhost/**');
  await page.waitForFunction(() => document.querySelector('app-root')?.childElementCount > 0);
  const fixture = { id: 'upgrade-fixture', server: 'https://example.invalid',
    account: { id: '42', username: 'fixture', acct: 'fixture', display_name: 'Upgrade Fixture' } };
  const saved = await page.evaluate(({ fixture, version }) => {
    const key = 'mastodon_mock_sessions';
    if (version === '0.1.0') {
      localStorage.setItem(key, JSON.stringify([fixture]));
      localStorage.setItem('mastodon_mock_session_tokens', JSON.stringify({ [fixture.id]: 'native-mastodon:' + 'a'.repeat(43) }));
    }
    return JSON.parse(localStorage.getItem(key) ?? '[]').find(account => account.id === fixture.id);
  }, { fixture, version });
  assert.equal(saved?.account?.id, fixture.account.id, `Lost the saved account on ${version}`);
  console.log(`Installed ${version} booted and read the saved account.`);
  if (version === '0.4.0') {
    const preview = () => page.evaluate(handle =>
      window.__MAWKINGBIRD_ARCHIVE__.preview(handle, '42'), handle);
    if (mode !== '--reopen') {
      assert.equal((await preview()).posts, 1);
      await page.goto('http://tauri.localhost/unbird');
      await page.waitForFunction(async () => (await indexedDB.databases()).some(db => db.name === 'mockingbird_unbird'));
      await page.evaluate(() => new Promise((resolve, reject) => {
        const request = indexedDB.open('mockingbird_unbird');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('archives', 'readwrite');
          tx.objectStore('archives').put({ id: 'fixture', version: 1, readAt: 42,
            owner: { accountId: '42', userName: 'fixture', displayName: 'Archive Fixture' },
            generatedAt: null, profile: null, counts: {}, files: { total: 0, opened: [] },
            hasContacts: false, followingCount: 0, followerCount: 0,
            people: [], tweets: [], likes: [], savedSearches: [] }, 'fixture');
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onabort = () => reject(tx.error);
        };
      }));
      await page.goto('http://tauri.localhost/settings/storage');
      await page.getByRole('combobox', { name: 'Storage account' }).selectOption('mastodon:upgrade-fixture');
      const review = page.getByRole('button', { name: 'Review and clear archive' });
      await review.click();
      await page.getByRole('button', { name: 'Cancel', exact: true }).click();
      assert.equal((await preview()).posts, 1);
      await review.click();
      await page.getByRole('button', { name: 'Clear archive', exact: true }).click();
      await page.getByText(/Cleared .* rows.*Space freed:/).waitFor();
    } else {
      const owner = await page.evaluate(() => new Promise((resolve, reject) => {
        const request = indexedDB.open('mockingbird_unbird');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const read = db.transaction('archives').objectStore('archives').get('fixture');
          read.onerror = () => reject(read.error);
          read.onsuccess = () => { db.close(); resolve(read.result?.owner?.userName); };
        };
      }));
      assert.equal(owner, 'fixture');
    }
    assert.equal((await preview()).posts, 0);
    console.log('Confirmed archive preview, cancellation and measured purge through installed WebView2.');
  }
} finally {
  // Close the native window so WebView2 flushes its existing profile before the upgrade.
  if (app.pid && app.exitCode === null) {
    try {
      execFileSync('powershell.exe', ['-NoProfile', '-Command',
        `$p=Get-Process -Id ${app.pid}; [void]$p.CloseMainWindow(); if (!$p.WaitForExit(15000)) {exit 1}`]);
    } catch (error) {
      if (browser) throw error;
    } finally { if (app.exitCode === null) app.kill(); }
  }
  await browser?.close().catch(() => {});
}
if (version !== '0.1.0') {
  // SQLite support first shipped in 0.2.0.
  assert.ok(existsSync(archive), `Installed ${version} did not open its archive`);
  const db = new DatabaseSync(archive);
  try {
    if (version === '0.2.0') {
      execFileSync('cmdkey.exe', [`/generic:${handleId}.com.mawkingbird.native.mastodon`,
        `/user:${handleId}`, '/pass:' + JSON.stringify({ origin: 'https://example.invalid', token: 'upgrade-fixture' })]);
      db.exec(`BEGIN;
        INSERT INTO archive_identity(id,provider,origin,remote_id) VALUES(42,'mastodon','https://example.invalid','42');
        INSERT INTO archive_identity(id,provider,origin,remote_id) VALUES(43,'mastodon','https://example.invalid','43');
        INSERT INTO archive_actor(id,identity_id,remote_id,acct,display_name) VALUES(42,42,'7','bird','Bird');
        INSERT INTO archive_post(id,identity_id,remote_id,actor_id,created_at,visibility,content)
          VALUES(42,42,'post-1',42,'2026-01-01','private','upgrade fixture');
        INSERT INTO archive_read(identity_id,post_id,read_at) VALUES(42,42,42);
        INSERT INTO archive_actor(id,identity_id,remote_id,acct,display_name) VALUES(43,43,'7','bird','Bird');
        INSERT INTO archive_post(id,identity_id,remote_id,actor_id,created_at,visibility,content)
          VALUES(43,43,'post-1',43,'2026-01-01','private','other fixture');
        COMMIT;`);
      db.prepare('INSERT INTO archive_credential(identity_id,handle) VALUES(42,?)').run(handle);
      db.prepare('VACUUM INTO ?').run(backup);
    }
    const row = db.prepare(`SELECT p.content,r.read_at FROM archive_post p JOIN archive_read r
      ON r.identity_id=p.identity_id AND r.post_id=p.id WHERE p.identity_id=42 AND p.remote_id='post-1'`).get();
    if (version === '0.4.0') {
      assert.equal(row, undefined);
      const snapshot = new DatabaseSync(backup, { readOnly: true });
      try {
        assert.equal(snapshot.prepare('SELECT content FROM archive_post WHERE identity_id=42').get().content, 'upgrade fixture');
      } finally { snapshot.close(); }
    } else {
      assert.equal(row?.content, 'upgrade fixture');
      assert.equal(row?.read_at, 42);
    }
    assert.equal(db.prepare('SELECT content FROM archive_post WHERE identity_id=43').get().content, 'other fixture');
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    console.log(`Archive contents and integrity verified on ${version}.`);
  } finally { db.close(); }
}
