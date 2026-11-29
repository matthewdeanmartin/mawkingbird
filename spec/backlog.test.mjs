import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('./backlog.js', import.meta.url), 'utf8');
function setup(search = '') {
  const controls = Object.fromEntries(['filter', 'attention', 'area', 'status', 'results', 'empty'].map(
    name => [name, { value: name === 'attention' ? 'Needs your decision' : '',
      addEventListener(_, listener) { this.input = listener; } }],
  ));
  const items = [
    { textContent: 'Misskey attachments', dataset: { area: 'Networks', status: 'Unfinished', attention: 'Release concern' } },
    { textContent: 'Park synchronized rooms', dataset: { area: 'Media', status: 'Suggested retirement', attention: 'Needs your decision' } },
  ];
  const history = { replaceState(_state, _unused, value) { this.url = value; } };
  vm.runInNewContext(source, { URLSearchParams, location: { search, hash: '' }, history,
    document: { getElementById: id => controls[id], querySelectorAll: () => items } });
  return { controls, items, history };
}

test('opens with decisions and combines search, area and status filters', () => {
  const { controls, items, history } = setup();
  assert.deepEqual(items.map(i => i.hidden), [true, false]);
  controls.attention.value = '';
  controls.filter.value = 'MISSKEY';
  controls.area.value = 'Networks';
  controls.status.value = 'Unfinished';
  controls.filter.input();
  assert.deepEqual(items.map(i => i.hidden), [false, true]);
  assert.match(history.url, /area=Networks/);
  controls.area.value = 'Media';
  controls.area.input();
  assert.equal(controls.empty.hidden, false);
  assert.equal(controls.results.textContent, '0 of 2 features');
});

test('restores a bookmarked release-concern view', () => {
  const { items } = setup('?attention=Release+concern&filter=attachments');
  assert.deepEqual(items.map(i => i.hidden), [false, true]);
});
