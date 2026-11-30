import type { ResolveFn } from '@angular/router';
import {
  ENGLISH_TOOLS,
  FocusedTool,
  PageLanguage,
  TOOL_PAGES,
  ToolCopy,
  ToolPage,
  TranslatedLanguage,
  toolLanguage,
} from './focused-tools';

/**
 * Each translation's words, loaded with the first page that needs them rather
 * than with the app (see focused-tools.ts). One line per language.
 */
const COPY: Record<TranslatedLanguage, () => Promise<Record<string, ToolCopy>>> = {
  ms: () => import('./tool-translations/ms.json').then((m) => m.default),
  'zh-Hans': () => import('./tool-translations/zh-Hans.json').then((m) => m.default),
  ro: () => import('./tool-translations/ro.json').then((m) => m.default),
  da: () => import('./tool-translations/da.json').then((m) => m.default),
  el: () => import('./tool-translations/el.json').then((m) => m.default),
  lv: () => import('./tool-translations/lv.json').then((m) => m.default),
  lt: () => import('./tool-translations/lt.json').then((m) => m.default),
  et: () => import('./tool-translations/et.json').then((m) => m.default),
  hu: () => import('./tool-translations/hu.json').then((m) => m.default),
  fi: () => import('./tool-translations/fi.json').then((m) => m.default),
  cs: () => import('./tool-translations/cs.json').then((m) => m.default),
  nb: () => import('./tool-translations/nb.json').then((m) => m.default),
  th: () => import('./tool-translations/th.json').then((m) => m.default),
  ar: () => import('./tool-translations/ar.json').then((m) => m.default),
  fil: () => import('./tool-translations/fil.json').then((m) => m.default),
  bn: () => import('./tool-translations/bn.json').then((m) => m.default),
  fa: () => import('./tool-translations/fa.json').then((m) => m.default),
  he: () => import('./tool-translations/he.json').then((m) => m.default),
  ur: () => import('./tool-translations/ur.json').then((m) => m.default),
  eo: () => import('./tool-translations/eo.json').then((m) => m.default),
  af: () => import('./tool-translations/af.json').then((m) => m.default),
  yo: () => import('./tool-translations/yo.json').then((m) => m.default),
  sw: () => import('./tool-translations/sw.json').then((m) => m.default),
  uz: () => import('./tool-translations/uz.json').then((m) => m.default),
  kk: () => import('./tool-translations/kk.json').then((m) => m.default),
  az: () => import('./tool-translations/az.json').then((m) => m.default),
  mn: () => import('./tool-translations/mn.json').then((m) => m.default),
  ha: () => import('./tool-translations/ha.json').then((m) => m.default),
  ky: () => import('./tool-translations/ky.json').then((m) => m.default),
  km: () => import('./tool-translations/km.json').then((m) => m.default),
  tg: () => import('./tool-translations/tg.json').then((m) => m.default),
  am: () => import('./tool-translations/am.json').then((m) => m.default),
  tk: () => import('./tool-translations/tk.json').then((m) => m.default),
  bg: () => import('./tool-translations/bg.json').then((m) => m.default),
  sk: () => import('./tool-translations/sk.json').then((m) => m.default),
  ca: () => import('./tool-translations/ca.json').then((m) => m.default),
  sl: () => import('./tool-translations/sl.json').then((m) => m.default),
  ka: () => import('./tool-translations/ka.json').then((m) => m.default),
  is: () => import('./tool-translations/is.json').then((m) => m.default),
  de: () => import('./tool-translations/de.json').then((m) => m.default),
  es: () => import('./tool-translations/es.json').then((m) => m.default),
  fr: () => import('./tool-translations/fr.json').then((m) => m.default),
  it: () => import('./tool-translations/it.json').then((m) => m.default),
  ja: () => import('./tool-translations/ja.json').then((m) => m.default),
  ko: () => import('./tool-translations/ko.json').then((m) => m.default),
  pl: () => import('./tool-translations/pl.json').then((m) => m.default),
  pt: () => import('./tool-translations/pt.json').then((m) => m.default),
  uk: () => import('./tool-translations/uk.json').then((m) => m.default),
  hi: () => import('./tool-translations/hi.json').then((m) => m.default),
  nl: () => import('./tool-translations/nl.json').then((m) => m.default),
  id: () => import('./tool-translations/id.json').then((m) => m.default),
  ru: () => import('./tool-translations/ru.json').then((m) => m.default),
  sv: () => import('./tool-translations/sv.json').then((m) => m.default),
  vi: () => import('./tool-translations/vi.json').then((m) => m.default),
  tr: () => import('./tool-translations/tr.json').then((m) => m.default),
  'zh-Hant': () => import('./tool-translations/zh-Hant.json').then((m) => m.default),
};

/** A tool page with its words: the English entry, or the translation's. */
export async function withCopy(page: ToolPage): Promise<FocusedTool> {
  const lang = toolLanguage(page);
  const original = ENGLISH_TOOLS.find((tool) => tool.id === (page.translationOf ?? page.id));
  if (!original) throw new Error(`No English tool for ${page.id}`);
  if (lang === 'en') return original;
  const copy = (await COPY[lang]())[original.id];
  return {
    ...page,
    ...(copy.pageCopy ? { pageCopy: copy.pageCopy } : {}),
    ...(copy.templateCopy ? { templateCopy: copy.templateCopy } : {}),
    title: copy.title,
    description: copy.description,
    prerenderCheck: { ...copy.prerenderCheck, tool: original.prerenderCheck.tool },
  };
}

/** Every tool page in one language, with its words: what a language's index lists. */
export function toolsIn(lang: PageLanguage): Promise<FocusedTool[]> {
  return Promise.all(
    TOOL_PAGES.filter((page) => toolLanguage(page) === lang).map((page) => withCopy(page)),
  );
}

/** A translated tool route's title, resolved when the route is visited. */
export function toolTitle(page: ToolPage): ResolveFn<string> {
  return () => withCopy(page).then((tool) => tool.title);
}

/** A translated tool route's meta description, resolved likewise. */
export function toolDescription(page: ToolPage): ResolveFn<string> {
  return () => withCopy(page).then((tool) => tool.description);
}

/** Keeps localized landing content in the same lazy import as the metadata. */
export function toolLanding(tool: ToolPage): ResolveFn<FocusedTool> {
  return () => withCopy(tool);
}

/** A language index route's tools, resolved likewise. */
export function toolsResolver(lang: PageLanguage): ResolveFn<FocusedTool[]> {
  return () => toolsIn(lang);
}
