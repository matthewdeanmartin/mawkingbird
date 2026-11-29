"""Explicit, reviewable backlog metadata; Markdown headings are not status evidence."""
from collections import Counter
import html
import json
from pathlib import Path

STATUSES = ('Basically done', 'Needs live testing', 'Unfinished', 'Evolved',
            'Parked', 'Suggested retirement', 'Retired', 'Reference', 'Needs review')
ATTENTION = ('Needs your decision', 'Release concern', 'Later')


def load_catalogue(spec):
    data = json.loads((spec / 'backlog.json').read_text(encoding='utf-8'))
    if data.get('version') != 1:
        raise ValueError('Unsupported backlog schema')
    ids = set()
    for item in data['items']:
        if item['id'] in ids or not item['id'].replace('-', '').isalnum():
            raise ValueError(f'Invalid or duplicate backlog id: {item["id"]}')
        ids.add(item['id'])
        if item['status'] not in STATUSES or item['attention'] not in ATTENTION:
            raise ValueError(f'Invalid category: {item["id"]}')
        for field in ('title', 'area', 'summary', 'remaining', 'reviewed', 'verification'):
            if not item.get(field):
                raise ValueError(f'Missing {field}: {item["id"]}')
        for name in item['documents']:
            path = (spec / name).resolve()
            if not path.is_relative_to(spec.resolve()) or not path.is_file():
                raise ValueError(f'Missing or unsafe document: {name}')
    return data['items']


def render_backlog(items, documents, link):
    """link takes a path relative to spec and returns its rendered URL."""
    esc = html.escape
    counts = Counter(item['status'] for item in items)
    content = ('<h1>Ready to leave alone?</h1>'
               '<p>Web and Native, with useful features preserved. Review release concerns, '
               'settle old ambitions, and keep the evidence.</p>'
               '<nav class="library-nav"><a href="documents.html">All documents</a>'
               '<a href="test-plans.html">Permanent test plans</a></nav>'
               '<p>Assessments are source reviews, not fresh live-test passes. '
               '“Suggested retirement” awaits your decision.</p>'
               '<details><summary>Status totals</summary><p>' +
               ' · '.join(f'{esc(status)}: {count}' for status, count in counts.items()) +
               '</p></details><div class="filters">'
               '<label>Find a feature<input id="filter" type="search" '
               'placeholder="Search features, findings or documents"></label>')
    options = [('attention', 'Show', ATTENTION),
               ('area', 'App area', sorted({i['area'] for i in items})),
               ('status', 'Status', STATUSES)]
    for name, label, values in options:
        content += f'<label>{label}<select id="{name}"><option value="">All</option>'
        for value in values:
            selected = ' selected' if name == 'attention' and value == ATTENTION[0] else ''
            content += f'<option{selected}>{esc(value)}</option>'
        content += '</select></label>'
    content += ('</div><p id="results" role="status" aria-live="polite"></p>'
                '<div class="backlog-items">')
    for item in items:
        content += (f'<article class="backlog-item" id="{esc(item["id"])}" '
                    f'data-attention="{esc(item["attention"])}" '
                    f'data-area="{esc(item["area"])}" data-status="{esc(item["status"])}">'
                    f'<p class="item-meta">{esc(item["area"])} · {esc(item["status"])}'
                    f' · {esc(item["attention"])}</p><h2>{esc(item["title"])}</h2>'
                    f'<p>{esc(item["summary"])}</p><p><strong>What remains:</strong> '
                    f'{esc(item["remaining"])}</p><details><summary>Evidence and documents</summary>'
                    f'<p>Reviewed {esc(item["reviewed"])}. {esc(item["verification"])}</p><ul>')
        for name in item['documents'] + item['evidence']:
            content += f'<li><a href="{esc(link(name))}">{esc(name)}</a></li>'
        content += '</ul></details></article>'
    covered = {name for item in items for name in item['documents']}
    unreviewed = sorted(set(documents) - covered)
    content += '</div><p id="empty" hidden>No features match these filters.</p>'
    if unreviewed:
        content += ('<section><h2>Documents awaiting classification</h2>'
                    '<p>New documents stay visible here until reviewed.</p><ul>')
        for name in unreviewed:
            content += f'<li><a href="{esc(link(name))}">{esc(name)}</a></li>'
        content += '</ul></section>'
    content += '<script src="backlog.js"></script>'
    return content
