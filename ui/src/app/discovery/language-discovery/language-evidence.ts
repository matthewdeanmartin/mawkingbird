import { Account, Relationship, Status } from '../../platform/api/models';
import { analyzeStatusLanguage } from '../../language/status-language';
import { bareLanguageCode } from '../../language/language-catalog';
import { LANG_NAMES, LanguageAnalysis, languageIdentity } from '../../language/language-detect';

export function discoveryLanguage(code: string): string {
  const bare = bareLanguageCode(code);
  return bare === 'fil' ? 'tl' : bare;
}

/** API results are eligible regardless of discoverable/indexable flags (owner decision). */
export function discoveryPerson(account: Account): boolean {
  return (
    !!account.id &&
    !account.bot &&
    !account.group &&
    !account.moved &&
    !(account as Account & { suspended?: boolean }).suspended
  );
}

export function discoveryRelationship(rel: Relationship | undefined): boolean {
  return !!rel && !rel.blocking && !rel.blocked_by && !rel.muting && !rel.domain_blocking;
}

export interface PostingEvidence {
  posts: Status[];
  possible: boolean;
}

/** Low-confidence fallback for languages without lexical rules. The author must
 * tag their prose; its script must agree and no identified language may contradict
 * it. This never produces a confident match, even after repeated observations.
 */
function compatibleScript(text: string, language: string): boolean {
  try {
    const script = new Intl.Locale(language).maximize().script;
    if (!script) return false;
    const matcher = new RegExp(`\\p{Script=${script}}`, 'u');
    const letters = text.match(/\p{L}/gu) ?? [];
    return (
      letters.length >= 12 &&
      letters.filter((letter) => matcher.test(letter)).length / letters.length >= 0.8
    );
  } catch {
    return false;
  }
}

export function discoveryPostConfidence(
  post: Status,
  language: string,
  analysis: LanguageAnalysis = analyzeStatusLanguage(post.content),
): 'confident' | 'possible' | null {
  const identity = languageIdentity(language);
  const prose = analysis.segments.filter(
    (s) => s.kind === 'prose' && (s.text.match(/\p{L}/gu)?.length ?? 0) >= 12,
  );
  if (prose.some((s) => s.language === identity && s.evidence.some((e) => e.kind !== 'script')))
    return 'confident';
  if (languageIdentity(post.language) !== identity) return null;
  if (
    prose.some(
      (s) =>
        s.candidates.some((code) => code === identity) &&
        s.evidence.length > 0 &&
        !analysis.ruledOut.some((code) => code === identity),
    )
  )
    return 'possible';
  if (
    !Object.hasOwn(LANG_NAMES, identity) &&
    prose.some((s) => !s.language && !s.candidatesComplete && compatibleScript(s.text, identity))
  )
    return 'possible';
  return null;
}

/** Only original prose counts; quotations, links, bios and language tags cannot qualify alone. */
export function postingEvidence(
  posts: readonly Status[],
  language: string,
  now = Date.now(),
): PostingEvidence | null {
  const matches: { post: Status; confident: boolean }[] = [];
  const seen = new Set<string>();
  const writing = new Set<string>();
  for (const post of posts) {
    const age = now - Date.parse(post.created_at);
    if (
      post.reblog ||
      post.visibility !== 'public' ||
      !Number.isFinite(age) ||
      age < 0 ||
      age > 90 * 86400000 ||
      post.filtered?.length ||
      seen.has(post.uri || post.id)
    )
      continue;
    seen.add(post.uri || post.id);
    const analysis = analyzeStatusLanguage(post.content);
    const prose = analysis.segments.filter(
      (s) => s.kind === 'prose' && (s.text.match(/\p{L}/gu)?.length ?? 0) >= 12,
    );
    const text = prose
      .map((s) => s.text)
      .join(' ')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
    if (!text || writing.has(text)) continue;
    writing.add(text);
    const confidence = discoveryPostConfidence(post, language, analysis);
    if (confidence) matches.push({ post, confident: confidence === 'confident' });
  }
  matches.sort((a, b) => Date.parse(b.post.created_at) - Date.parse(a.post.created_at));
  const dates = (items: typeof matches) =>
    new Set(items.map(({ post }) => new Date(post.created_at).toISOString().slice(0, 10))).size;
  if (dates(matches) < 2) return null;
  const confident = matches.filter((m) => m.confident);
  const eligible = dates(confident) >= 2 ? confident : matches;
  const first = eligible[0].post;
  const other = eligible.find(
    ({ post }) =>
      new Date(post.created_at).toISOString().slice(0, 10) !==
      new Date(first.created_at).toISOString().slice(0, 10),
  )!.post;
  return { posts: [first, other], possible: dates(confident) < 2 };
}
