const fields = ['filter', 'attention', 'area', 'status'];
const controls = Object.fromEntries(fields.map(name => [name, document.getElementById(name)]));
const params = new URLSearchParams(location.search);
for (const name of fields) {
  if (params.has(name)) controls[name].value = params.get(name);
}

function filterItems(save) {
  const query = controls.filter.value.trim().toLocaleLowerCase();
  const items = [...document.querySelectorAll('.backlog-item')];
  let visible = 0;
  for (const item of items) {
    item.hidden = !item.textContent.toLocaleLowerCase().includes(query) ||
      ['attention', 'area', 'status'].some(name =>
        controls[name].value && item.dataset[name] !== controls[name].value);
    if (!item.hidden) visible++;
  }
  document.getElementById('results').textContent = `${visible} of ${items.length} features`;
  document.getElementById('empty').hidden = visible !== 0;
  if (save) {
    const next = new URLSearchParams();
    for (const name of fields) next.set(name, controls[name].value);
    history.replaceState(null, '', `?${next}${location.hash}`);
  }
}
for (const control of Object.values(controls)) control.addEventListener('input', () => filterItems(true));
filterItems(false);
