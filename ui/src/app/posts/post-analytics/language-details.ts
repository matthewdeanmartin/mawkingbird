import { excludesLanguages, LanguageReason } from '../../language/language-detect';
import { ReaderLanguageAssessment } from '../../language/trend-language-filter';
import { languageName } from '../../language/language-catalog';
import { resolveSource } from '../../translation/source-language';
import { PostDetail } from './post-details';

// i18n postAnalytics.details.detectedLanguage: Detected language
// i18n postAnalytics.details.possibleLanguages: Possible languages
// i18n postAnalytics.details.detectionFlags: Detection flags
// i18n postAnalytics.details.scriptClues: Script clues
// i18n postAnalytics.details.knownLanguageMatch: Known-language match
// i18n postAnalytics.details.tagContradicted: Claimed language ruled out
// i18n postAnalytics.details.translationSource: Default translation source
// i18n postAnalytics.details.translationTarget: Translation target
// i18n postAnalytics.details.lastTranslationSource: Last translation source
// i18n postAnalytics.details.lastTranslationTarget: Last translation target
// i18n postAnalytics.details.undetermined: Undetermined
// i18n postAnalytics.details.autoSource: Automatic detection (und)
// i18n postAnalytics.details.chooseSource: Source selection needed
// i18n postAnalytics.details.sameSource: Already in the target language
// i18n postAnalytics.details.sourceTag: {{language}} · claimed
// i18n postAnalytics.details.sourceDetected: {{language}} · detected
// i18n postAnalytics.details.flag.noText: No language-bearing text
// i18n postAnalytics.details.flag.insufficientClues: Insufficient clues
// i18n postAnalytics.details.flag.conflictingClues: Conflicting clues
// i18n postAnalytics.details.flag.sharedScript: Shared script
// i18n postAnalytics.details.flag.unsupportedScript: Unsupported script
// i18n postAnalytics.details.flag.mixedLanguages: Mixed languages
// i18n postAnalytics.details.flag.truncated: Text truncated
// i18n postAnalytics.details.flag.script: Script clues
// i18n postAnalytics.details.flag.word: Word clues
// i18n postAnalytics.details.flag.spelling: Spelling clues
// i18n postAnalytics.details.flag.complete: Complete candidate set

const FLAG_KEYS = {
  'no-text': 'postAnalytics.details.flag.noText',
  'insufficient-clues': 'postAnalytics.details.flag.insufficientClues',
  'conflicting-clues': 'postAnalytics.details.flag.conflictingClues',
  'shared-script': 'postAnalytics.details.flag.sharedScript',
  'unsupported-script': 'postAnalytics.details.flag.unsupportedScript',
  'mixed-languages': 'postAnalytics.details.flag.mixedLanguages',
  truncated: 'postAnalytics.details.flag.truncated',
  script: 'postAnalytics.details.flag.script',
  word: 'postAnalytics.details.flag.word',
  spelling: 'postAnalytics.details.flag.spelling',
  complete: 'postAnalytics.details.flag.complete',
};

/** Presentation only: consume the same assessment and source resolver as the feed/router. */
export function languageDetails(
  declared: string | null | undefined,
  assessment: ReaderLanguageAssessment,
  known: readonly string[],
  target: string,
  locale: string,
  translate: (key: string) => string,
  last: { source: string; target: string } | null,
): PostDetail[] {
  const name = (code: string) => `${languageName(code, locale)} (${code})`;
  const flags: (LanguageReason | 'script' | 'word' | 'spelling' | 'complete')[] = [
    ...assessment.reasons,
    ...new Set(assessment.evidence.map((e) => e.kind)),
    ...(assessment.candidatesComplete ? ['complete' as const] : []),
  ];
  const decision = resolveSource(declared, assessment, target);
  const rows: PostDetail[] = [
    assessment.language
      ? { label: 'detectedLanguage', value: name(assessment.language), literal: true }
      : { label: 'detectedLanguage', value: 'undetermined' },
    assessment.candidates.length
      ? {
          label: 'possibleLanguages',
          value: assessment.candidates.map(name).join(', '),
          literal: true,
        }
      : { label: 'possibleLanguages', value: 'none' },
    flags.length
      ? {
          label: 'detectionFlags',
          value: [...new Set(flags)].map((f) => translate(FLAG_KEYS[f])).join(', '),
          literal: true,
        }
      : { label: 'detectionFlags', value: 'none' },
    {
      label: 'knownLanguageMatch',
      value: assessment.userKnowsLanguage
        ? 'yes'
        : excludesLanguages(assessment, known)
          ? 'no'
          : 'undetermined',
    },
    {
      label: 'tagContradicted',
      value:
        declared && declared !== 'und'
          ? excludesLanguages(assessment, [declared])
            ? 'yes'
            : 'no'
          : 'languageUnknown',
    },
    decision.kind === 'source'
      ? {
          label: 'translationSource',
          value: decision.fromTag ? 'sourceTag' : 'sourceDetected',
          params: { language: name(decision.source) },
        }
      : {
          label: 'translationSource',
          value:
            decision.kind === 'auto'
              ? 'autoSource'
              : decision.kind === 'same'
                ? 'sameSource'
                : 'chooseSource',
        },
    { label: 'translationTarget', value: name(target), literal: true },
  ];
  const scripts = [
    ...new Set(assessment.evidence.filter((e) => e.kind === 'script').map((e) => e.value)),
  ];
  if (scripts.length)
    rows.splice(3, 0, { label: 'scriptClues', value: scripts.join(', '), literal: true });
  if (last)
    rows.push(
      last.source === 'und'
        ? { label: 'lastTranslationSource', value: 'autoSource' }
        : { label: 'lastTranslationSource', value: name(last.source), literal: true },
      { label: 'lastTranslationTarget', value: name(last.target), literal: true },
    );
  return rows;
}
