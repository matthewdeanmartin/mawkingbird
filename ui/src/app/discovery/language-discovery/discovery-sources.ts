import { languageEndonym, languageName } from '../../language/language-catalog';

/** Public source locations only; no rejected-account dossiers or account lists.
 * Pilot seeds: mawkingbird_starters/spec/feed-builder/language-coverage-el-hi-th-fil-2026-11-25.md.
 * Sources locate candidates; only recent original posts establish language evidence.
 */
const SEEDS: Record<string, { hosts?: string[]; tags: string[] }> = {
  th: { hosts: ['mstdn.in.th', 'miraiverse.xyz'], tags: ['ไทย', 'หนังสือ', 'เทคโนโลยี'] },
  tl: { hosts: ['sharekola.ng'], tags: ['Tagalog', 'Filipino', 'Pinoy'] },
  bn: { tags: ['বাংলা', 'Bengali', 'Bangla'] },
  ur: { tags: ['اردو', 'Urdu', 'شاعری'] },
  id: { tags: ['Indonesia', 'BahasaIndonesia', 'Bahasa'] },
};

export function discoverySources(language: string): { hosts: string[]; tags: string[] } {
  const seed = SEEDS[language];
  const tag = (value: string) => value.replace(/[^\p{L}\p{N}_]/gu, '');
  return {
    hosts: [...new Set([...(seed?.hosts ?? []), 'mastodon.social'])].slice(0, 3),
    tags: [
      ...new Set(seed?.tags ?? [languageEndonym(language) ?? '', languageName(language, 'en')]),
    ]
      .map(tag)
      .filter(Boolean)
      .slice(0, 3),
  };
}
