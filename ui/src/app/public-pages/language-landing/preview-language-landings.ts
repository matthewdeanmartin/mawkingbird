import { TRANSLATED_PATHS } from '../focused-tools';
import type { LanguageLandingCopy } from './language-landing.copy';
import copy from './preview-language-landings.json';

type PreviewLanguage = keyof typeof copy;

/** The two landing pages share controls and the locale's checklist labels. */
export const previewLanguageLandings = Object.fromEntries(
  (Object.keys(copy) as PreviewLanguage[]).flatMap((lang) => {
    const { local, english, reading, posting, translation, checklist, ...shared } = copy[lang];
    const checklistConfig: typeof checklist & { interface?: { label: string; hint: string } } =
      checklist;
    const { known, posting: postingLabel, hideForeign, learning, interface: interfaceOption, ...checklistCopy } =
      checklistConfig;
    const paths = TRANSLATED_PATHS[lang];
    const common = { ...shared, lang, target: lang, learning: 'en' as const };
    const learningItem = {
      setting: 'learning' as const,
      label: learning,
      hint: translation.body,
    };
    const localPage: LanguageLandingCopy = {
      ...common,
      path: paths['language-en'],
      ...(lang === 'zh-Hans' ? { content: 'zh' } : {}),
      heading: local.heading,
      intro: local.intro,
      claims: [reading, posting],
      questions: [local.question],
      checklist: {
        ...checklistCopy,
        showNextSteps: false,
        items: [
          ...(interfaceOption
            ? [{ setting: 'interface' as const, ...interfaceOption, checked: true }]
            : []),
          { setting: 'known', label: known, hint: reading.title, checked: true },
          { setting: 'posting', label: postingLabel, hint: posting.body, checked: true },
          { setting: 'hideForeign', label: hideForeign, hint: reading.body, checked: true },
          { ...learningItem, checked: false },
        ],
      },
    };
    const englishPage: LanguageLandingCopy = {
      ...common,
      path: paths['learn-english'],
      heading: english.heading,
      intro: english.intro,
      claims: [translation],
      questions: [english.question],
      checklist: {
        ...checklistCopy,
        showNextSteps: false,
        items: [{ ...learningItem, checked: true }],
      },
    };
    return [
      [localPage.path, localPage],
      [englishPage.path, englishPage],
    ] as const;
  }),
);
