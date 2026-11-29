import { describe, expect, it } from 'vitest';
import { analyzeStatusLanguage } from '../../language/status-language';
import { languageDetails } from './language-details';

function rows(
  html: string,
  declared: string | null = null,
  known = ['en'],
  last: { source: string; target: string } | null = null,
) {
  const analysis = analyzeStatusLanguage(html);
  const assessment = {
    ...analysis,
    userKnowsLanguage:
      analysis.candidatesComplete &&
      analysis.candidates.length > 0 &&
      analysis.candidates.every((c) => known.includes(c)),
  };
  return new Map(
    languageDetails(declared, assessment, known, 'en', 'en', (key) => key, last).map((row) => [
      row.label,
      row,
    ]),
  );
}

describe('post language details', () => {
  it('shows a foreign-script exclusion without claiming a definite language', () => {
    const result = rows('<p>Москва Киев Минск</p>', 'en');
    expect(result.get('detectedLanguage')?.value).toBe('undetermined');
    expect(result.get('knownLanguageMatch')?.value).toBe('no');
    expect(result.get('tagContradicted')?.value).toBe('yes');
    expect(result.get('translationSource')?.value).toBe('autoSource');
    expect(result.get('detectionFlags')?.value).toContain('flag.sharedScript');
  });
  it('keeps weak evidence distinct from evidence against known languages', () => {
    const result = rows('<p>🙂</p>');
    expect(result.get('knownLanguageMatch')?.value).toBe('undetermined');
    expect(result.get('translationSource')?.value).toBe('chooseSource');
    expect(result.get('tagContradicted')?.value).toBe('languageUnknown');
    expect(result.get('detectionFlags')?.value).toContain('flag.noText');
  });
  it('uses detection over a contradictory claim and marks an already-known target', () => {
    const result = rows('<p>This is the book that we read with our friends.</p>', 'de');
    expect(result.get('detectedLanguage')?.value).toBe('English (en)');
    expect(result.get('knownLanguageMatch')?.value).toBe('yes');
    expect(result.get('translationSource')?.value).toBe('sameSource');
  });
  it('keeps a recorded translation pair separate from the current default decision', () => {
    const result = rows('<p>🙂</p>', 'de', ['en'], { source: 'nl', target: 'fr' });
    expect(result.get('translationSource')?.params).toEqual({ language: 'German (de)' });
    expect(result.get('translationTarget')?.value).toBe('English (en)');
    expect(result.get('lastTranslationSource')?.value).toBe('Dutch (nl)');
    expect(result.get('lastTranslationTarget')?.value).toBe('French (fr)');
    expect(rows('<p>🙂</p>').has('lastTranslationSource')).toBe(false);
  });
});
