import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MbLanguagePicker } from '../../design-system/language-picker/language-picker';
import {
  PageAlternate,
  PageLanguage,
  TOOL_PAGES,
  toolLanguage,
  toolVersions,
} from '../focused-tools';
import { TOOLS_INDEX_ALTERNATES } from '../seo';
import {
  feedBuilderAlternates,
  feedBuilderPageAt,
} from '../../feeds/feed-builder/feed-builder-registry';

/** Each language named in itself, so a reader finds their own. */
const ENDONYMS: Record<PageLanguage, string> = {
  ar: 'العربية',
  bn: 'বাংলা',
  fa: 'فارسی',
  he: 'עברית',
  ur: 'اردو',
  eo: 'Esperanto',
  af: 'Afrikaans',
  yo: 'Yorùbá',
  sw: 'Kiswahili',
  uz: 'Oʻzbekcha',
  kk: 'Қазақша',
  az: 'Azərbaycanca',
  mn: 'Монгол хэл',
  ha: 'Hausa',
  ky: 'Кыргызча',
  km: 'ភាសាខ្មែរ',
  tg: 'Тоҷикӣ',
  am: 'አማርኛ',
  tk: 'Türkmençe',
  bg: 'Български',
  sk: 'Slovenčina',
  ca: 'Català',
  sl: 'Slovenščina',
  ka: 'ქართული',
  is: 'Íslenska',
  cs: 'Čeština',
  da: 'Dansk',
  el: 'Ελληνικά',
  et: 'Eesti',
  fi: 'Suomi',
  fil: 'Filipino',
  nb: 'Norsk bokmål',
  ro: 'Română',
  th: 'ไทย',
  'zh-Hans': '简体中文',
  hu: 'Magyar',
  lt: 'Lietuvių',
  lv: 'Latviešu',
  ms: 'Bahasa Melayu',
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
  fr: 'Français',
  it: 'Italiano',
  ja: '日本語',
  ko: '한국어',
  pl: 'Polski',
  pt: 'Português',
  uk: 'Українська',
  hi: 'हिन्दी',
  nl: 'Nederlands',
  id: 'Bahasa Indonesia',
  ru: 'Русский',
  sv: 'Svenska',
  vi: 'Tiếng Việt',
  tr: 'Türkçe',
  'zh-Hant': '繁體中文',
};

interface Version {
  lang: PageLanguage;
  path: string;
  name: string;
  current: boolean;
}

/**
 * The page's language versions as one compact menu: the button names the
 * current language, the menu lists every version in its own name. Tool pages
 * read their versions from the registry, the tool indexes from
 * TOOLS_INDEX_ALTERNATES, topic pages from the Feed Builder registry. Nothing
 * renders for a page in one language only.
 *
 * The menu's links stay in the document while it is closed (a popover is
 * hidden, not removed), so the prerender carries a crawlable link to every
 * version beside the `hreflang` tags that say the same thing.
 */
@Component({
  selector: 'app-language-versions',
  imports: [MbLanguagePicker],
  template: `@if (versions.length > 1) {
    <mb-language-picker
      [label]="currentName"
      [hideLabel]="true"
      [value]="currentCode"
      [options]="choices"
    />
  }`,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    :host {
      display: contents;
    }
    /* Next to "Open the app", not mid-header. */
    mb-language-picker {
      margin-inline-start: auto;
    }
  `,
})
export class LanguageVersions {
  protected readonly versions = versionsAt(
    (inject(ActivatedRoute).snapshot?.pathFromRoot ?? [])
      .map((route) => route.routeConfig?.path)
      .filter((path): path is string => !!path)
      .join('/'),
  );
  protected readonly choices = this.versions.map((v) => ({
    value: v.lang,
    label: v.name,
    href: '/' + v.path,
  }));
  protected readonly currentCode = this.versions.find((v) => v.current)?.lang ?? '';
  protected readonly currentName = this.versions.find((version) => version.current)?.name ?? '';
}

/** Every version of the page at this path, the current one marked. */
function versionsAt(path: string): Version[] {
  const named = (alternates: PageAlternate[]) =>
    alternates.map(({ lang, path: versionPath }) => ({
      lang,
      path: versionPath,
      name: ENDONYMS[lang],
      current: versionPath === path,
    }));
  if (TOOLS_INDEX_ALTERNATES.some((index) => index.path === path))
    return named(TOOLS_INDEX_ALTERNATES);
  const topicPage = feedBuilderPageAt(path);
  if (topicPage) return named(feedBuilderAlternates(topicPage.topic));
  const tool = TOOL_PAGES.find((entry) => entry.path === path);
  if (!tool) return [];
  return named(
    toolVersions(tool).map((version) => ({ lang: toolLanguage(version), path: version.path })),
  );
}
