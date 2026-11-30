import { inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { languageDirection } from '../../i18n/page-language';
import { ENGLISH_TOOLS, TRANSLATED_PATHS, type FocusedTool } from '../focused-tools';

/** The same copy and localized sign-in target on the public and signed-in routes. */
export function toolTemplateCopy() {
  const data = inject(ActivatedRoute).snapshot?.data;
  const tool = data?.['toolLanding'] as FocusedTool | undefined;
  const lang = tool?.lang ?? 'en';
  const words = tool?.templateCopy;
  return {
    lang,
    direction: words ? languageDirection(lang) : null,
    next: tool ? '/' + tool.path : undefined,
    localized: !!words,
    text: (source: string) => words?.[source] ?? source,
    link: (path: string) => {
      const original = ENGLISH_TOOLS.find((entry) => '/' + entry.path === path);
      const translated =
        original && lang !== 'en' ? TRANSLATED_PATHS[lang][original.id] : undefined;
      return translated ? '/' + translated : path;
    },
  };
}
