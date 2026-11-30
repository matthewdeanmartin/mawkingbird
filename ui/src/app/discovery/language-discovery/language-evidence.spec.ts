import { describe, expect, it } from 'vitest';
import { Account, Relationship, Status } from '../../platform/api/models';
import {
  discoveryLanguage,
  discoveryPerson,
  discoveryRelationship,
  postingEvidence,
} from './language-evidence';
import corpus from '../../../lib/language-detection/corpus.json';
import { searchLanguages } from '../../language/language-catalog';

const now = Date.parse('2026-11-29T12:00:00Z');
const english = [
  'This is the book that we read with our friends.',
  'These are the things which we have been reading about this week.',
];
function post(id: string, content: string, extra: Partial<Status> = {}): Status {
  return {
    id,
    uri: `https://example.test/posts/${id}`,
    content: `<p>${content}</p>`,
    spoiler_text: '',
    created_at: `2026-11-${id === '1' ? '28' : '27'}T12:00:00Z`,
    visibility: 'public',
    language: 'en',
    ...extra,
  } as Status;
}
const pair = () => english.map((text, index) => post(String(index + 1), text));

describe('language discovery evidence', () => {
  it('accepts two different original posts on different dates', () => {
    expect(postingEvidence(pair(), 'en', now)?.possible).toBe(false);
  });
  it('keeps pseudonyms and API-returned discovery opt-outs eligible', () => {
    expect(
      discoveryPerson({
        id: '1',
        display_name: 'Quiet Owl',
        discoverable: false,
        indexable: false,
        noindex: true,
      } as Account),
    ).toBe(true);
  });
  it('excludes bots, groups, migrations and suspended accounts', () => {
    for (const fields of [
      { bot: true },
      { group: true },
      { moved: { id: '2' } },
      { suspended: true },
    ])
      expect(discoveryPerson({ id: '1', ...fields } as Account)).toBe(false);
  });
  it('requires successful relationship checks and honors both block directions, mutes and domain blocks', () => {
    expect(discoveryRelationship(undefined)).toBe(false);
    expect(discoveryRelationship({ id: '1' } as Relationship)).toBe(true);
    for (const field of ['blocking', 'blocked_by', 'muting', 'domain_blocking'])
      expect(
        discoveryRelationship({
          id: '1',
          following: false,
          followed_by: false,
          requested: false,
          blocking: false,
          muting: false,
          [field]: true,
        }),
      ).toBe(false);
  });
  it('rejects English mentions of Bengali, even with an incorrect language tag', () => {
    expect(
      postingEvidence(
        pair().map((p) => ({
          ...p,
          language: 'bn',
          content: p.content + '<p>I am learning Bengali.</p>',
        })),
        'bn',
        now,
      ),
    ).toBeNull();
  });
  it('ignores quotes, links, hashtags, content warnings and boosts as writing evidence', () => {
    for (const content of [
      `<blockquote>${english[0]}</blockquote>`,
      `<a href="https://example.test">${english[0]}</a>`,
      '#Bengali',
    ]) {
      expect(
        postingEvidence(
          pair().map((p) => ({ ...p, content, spoiler_text: english[1] })),
          'en',
          now,
        ),
      ).toBeNull();
    }
    expect(
      postingEvidence(
        pair().map((p) => ({ ...p, reblog: p })),
        'en',
        now,
      ),
    ).toBeNull();
  });
  it('rejects stale, future, private, filtered, duplicate and same-date evidence', () => {
    for (const extra of [
      { created_at: '2025-01-01' },
      { created_at: '2027-01-01' },
      { created_at: 'invalid' },
      { visibility: 'private' },
      { filtered: [{}] },
    ])
      expect(
        postingEvidence(pair().map((p) => ({ ...p, ...extra })) as Status[], 'en', now),
      ).toBeNull();
    expect(postingEvidence([pair()[0], pair()[0]], 'en', now)).toBeNull();
    expect(
      postingEvidence(
        pair().map((p) => ({ ...p, created_at: '2026-11-28' })),
        'en',
        now,
      ),
    ).toBeNull();
    expect(
      postingEvidence(
        pair().map((p) => ({ ...p, content: pair()[0].content })),
        'en',
        now,
      ),
    ).toBeNull();
  });
  it('accepts mixed-language accounts without a majority quota', () => {
    const german = corpus.find((entry) => entry.lang === 'de')!.text;
    const posts = [
      ...pair(),
      ...Array.from({ length: 10 }, (_, index) => post(String(index + 3), german)),
    ];
    expect(postingEvidence(posts, 'en', now)?.posts).toHaveLength(2);
  });
  it('normalizes Filipino and regional aliases without defaulting unknown languages to English', () => {
    expect(searchLanguages('Filipino', 'en')[0].code).toBe('tl');
    expect(searchLanguages('fil', 'en')[0].code).toBe('tl');
    expect(discoveryLanguage('fil-PH')).toBe('tl');
    expect(discoveryLanguage('pt-BR')).toBe('pt');
    expect(postingEvidence(pair(), 'zz', now)).toBeNull();
  });
  it('recognizes the pilot languages with honest uncertainty for script-only evidence', () => {
    for (const language of ['bn', 'id', 'ur', 'tl', 'th']) {
      const sample = corpus.find((entry) => entry.lang === language)!;
      expect(sample, language).toBeDefined();
      const evidence = postingEvidence(
        [
          post('1', sample.text, { language }),
          post('2', sample.text + ' ' + sample.text, { language }),
        ],
        language,
        now,
      );
      expect(evidence?.posts.length, language).toBe(2);
    }
  });
  it('keeps unfamiliar-language candidates possible, with corroborated tags and no contradictory English', () => {
    const afar = [
      'Qafar af yabnaah sinni afat egla kee baritto abna.',
      'Qafar af kee baritto sinni egla yabnaah abna.',
    ].map((text, index) => post(String(index + 1), text, { language: 'aa' }));
    expect(postingEvidence(afar, 'aa', now)?.possible).toBe(true);
    expect(
      postingEvidence(
        afar.map((p) => ({ ...p, language: null })),
        'aa',
        now,
      ),
    ).toBeNull();
    expect(
      postingEvidence(
        pair().map((p) => ({ ...p, language: 'aa' })),
        'aa',
        now,
      ),
    ).toBeNull();
    expect(
      postingEvidence(
        afar.map((p) => ({ ...p, language: 'bo' })),
        'bo',
        now,
      ),
    ).toBeNull();
  });
});
