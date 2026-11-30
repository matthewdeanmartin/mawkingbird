import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { artifactDir } from './artifacts.mjs';
import { runQuietly } from './quiet-test-output.mjs';

const root = path.resolve(import.meta.dirname, '..');
// Outside the working tree; see artifacts.mjs.
const resultsDirectory = artifactDir('test-results');
const resultsPath = path.join(resultsDirectory, 'full.json');
const ng = path.join(root, 'node_modules', '@angular', 'cli', 'bin', 'ng.js');
const node = process.execPath;
const coverage = process.argv.includes('--coverage');

const testArguments = [
  ng,
  'test',
  '--no-watch',
  // Print runner errors (including unhandled rejections) absent from the JSON report.
  '--reporters=agent',
  '--reporters=json',
  `--output-file=${resultsPath}`,
];
if (coverage) {
  testArguments.push('--coverage');
}

const testStatus = await runQuietly(node, testArguments, { cwd: root });
if (testStatus !== 0) {
  console.error(`Angular test runner exited with status ${testStatus}. See diagnostics above.`);
  process.exit(testStatus);
}

const manifestArguments = [path.join(root, 'scripts', 'check-test-manifest.mjs')];
manifestArguments.push(resultsPath);

const manifestCheck = spawnSync(node, manifestArguments, { cwd: root, stdio: 'inherit' });
if (manifestCheck.error) {
  throw manifestCheck.error;
}
process.exit(manifestCheck.status ?? 1);
