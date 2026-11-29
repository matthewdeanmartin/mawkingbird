import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { digest, mastodonPolicy } from './native-mastodon-policy.mjs';

// Keep this outside the bundle. Review dynamic destinations at the call site.
const root = resolve(import.meta.dirname, '..');
const host = resolve(process.env.NATIVE_HOST_ROOT ?? resolve(root, '../native'), 'src-tauri');
const read = (path) => readFileSync(path, 'utf8');
const operations = new Map();
const readHost = (name) => read(resolve(host, 'src', name + '.rs'));
const commands = new Set(JSON.parse(read(resolve(host, 'capabilities/main.json'))).permissions);
const handlers = new Set(
  [
    ...readHost('lib')
      .split('generate_handler![')[1]
      .split(']')[0]
      .matchAll(/^\s*(?:\w+::)*(\w+)\s*,?\s*$/gm),
  ].map((match) => match[1]),
);
const manifest = read(resolve(host, 'build.rs'));
const exceptions = JSON.parse(read(resolve(root, 'scripts/native-transport-gaps.json')));
const missingCommands = new Set();
const misskey = readHost('misskey')
  .split('fn allowed(endpoint: &str) -> bool {')[1]
  .split('fn payload(')[0];
const bluesky = readHost('bluesky').split('fn operation(')[1].split('async fn request(')[0];

function record(key, file) {
  if (!operations.has(key)) operations.set(key, new Set());
  operations.get(key).add(file);
}

function visitFile(file) {
  const source = read(resolve(root, file));
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const short = (node) => node.getText(tree).replace(/\s+/g, ' ').trim();
  const makesRequests = /\b(?:fetch|catalogueFetch)\s*\(|\bHttpClient\b|externalFetch\(|\/xrpc\//.test(source);
  function visit(node) {
    if (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)) {
      const value = ts.isTemplateExpression(node) ? short(node).slice(1, -1) : node.text;
      if (makesRequests || file.includes('/connections/')) {
        const origin = /^https?:\/\/([\w.-]+)(?=[:/?#]|$)/i.exec(value);
        if (origin) record('Host reference ' + origin[1].toLowerCase(), file);
        if (/^(?:image|audio|video|application)\/[a-z0-9.+*-]+$/i.test(value))
          record('Media type ' + value, file);
        if (
          /^(?:atproto-|x-|content-type$|idempotency-key$|authorization$|accept-language$)/i.test(
            value,
          ) &&
          /^[\w-]+$/.test(value)
        )
          record('Header ' + value.toLowerCase(), file);
        if (
          ts.isPropertyAssignment(node.parent) &&
          node.parent.name === node &&
          value.toLowerCase() === 'atproto-proxy'
        )
          record('Service proxy ' + short(node.parent.initializer), file);
      }
      if (/\/misskey-(api|types)\.ts$/.test(file)) {
        const endpoint = value.match(/\/api\/([a-z-]+(?:\/[a-z-]+)+)$/)?.[1] ?? value;
        if (
          /^[a-z-]+(?:\/[a-z-]+)+$/.test(endpoint) ||
          ['i', 'meta', 'emojis'].includes(endpoint)
        ) {
          record(
            'Misskey POST ' +
              endpoint +
              (misskey.includes('"' + endpoint + '"') ? ' [listed]' : ' [review]'),
            file,
          );
        }
      }
      const nsid = value.match(
        /^(?:.*\/xrpc\/)?((?:app\.bsky|chat\.bsky|com\.atproto|tools\.ozone)\.\w+\.\w+)$/,
      )?.[1];
      if (nsid)
        record(
          'AT identifier ' +
            nsid +
            (bluesky.includes('"' + nsid + '"') ? ' [operation listed]' : ' [record or review]'),
          file,
        );
    }
    if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
      const arg = node.arguments?.[0];
      if (arg) {
        const receiver = node.expression.getText(tree);
        const method = receiver.split('.').at(-1);
        if (
          /^(get|publicGet|chatGet|request|chatPost)$/.test(method) &&
          file.includes('/connections/bluesky/')
        ) {
          const identifiers =
            short(arg).match(/(?:app\.bsky|chat\.bsky|com\.atproto|tools\.ozone)\.\w+\.\w+/g) ?? [];
          for (const id of identifiers)
            record(
              'XRPC ' + (['request', 'chatPost'].includes(method) ? 'POST' : 'GET') + ' ' + id,
              file,
            );
        }
        if (
          ['invoke', 'invokeSocial', 'connectorInvoke'].includes(method) &&
          ts.isStringLiteral(arg)
        ) {
          const command = arg.text;
          if (
            !commands.has('allow-' + command.replaceAll('_', '-')) ||
            !handlers.has(command) ||
            !manifest.includes('"' + command + '"')
          )
            missingCommands.add(command);
          record('IPC ' + command, file);
        }
        if (
          /^(get|put|patch|delete|post|head|request)$/i.test(method) &&
          (/\bhttp(?:Client)?\./i.test(receiver) || short(arg).includes('/api/'))
        ) {
          record('HTTP ' + method.toUpperCase() + ' ' + short(arg), file);
        }
        if (
          ['fetch', 'catalogueFetch', 'window.fetch', 'globalThis.fetch', 'WebSocket', 'EventSource'].includes(
            receiver,
          )
        ) {
          record(
            method +
              ' ' +
              short(arg) +
              (node.arguments[1] && method === 'fetch'
                ? ' ' + (short(node.arguments[1]).match(/method:\s*([^,}]+)/)?.[1] ?? 'options')
                : ''),
            file,
          );
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
}

for (const file of globSync('src/**/*.ts', { cwd: root })) {
  if (!/\.(spec|generated|d)\.ts$/.test(file) && !file.includes('__tests__'))
    visitFile(file.replaceAll('\\', '/'));
}
const keys = [...operations.keys()].sort();
const policy = mastodonPolicy(host);
if (process.argv.includes('--policy-input')) {
  console.log(JSON.stringify({ policy, policyDigest: digest(policy), operations: keys }));
} else if (process.argv.includes('--sources')) {
  for (const key of keys) console.log(key + '\t' + [...operations.get(key)].sort().join(', '));
} else {
  const reviewed = JSON.parse(read(resolve(root, 'scripts/native-transport-inventory.json')));
  const expected = new Set(reviewed.operations);
  const changes = [
    ...keys
      .filter((k) => !expected.has(k))
      .map((k) => '+ ' + k + ' in ' + [...operations.get(k)].join(', ')),
    ...reviewed.operations.filter((k) => !operations.has(k)).map((k) => '- ' + k),
  ];
  if (digest(policy) !== reviewed.policyDigest)
    changes.push('Mastodon host policy changed. Regenerate and review the inventory.');
  for (const cmd of missingCommands) {
    if (!handlers.has(cmd) || !Object.hasOwn(exceptions.missingCommand, cmd))
      changes.push('Missing Native permission or handler: ' + cmd);
  }
  if (changes.length) {
    console.error(changes.join('\n'));
    process.exitCode = 1;
  } else console.log('Native transport inventory matches ' + keys.length + ' client entries.');
}
