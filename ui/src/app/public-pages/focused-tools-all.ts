import {
  ENGLISH_TOOLS,
  FocusedTool,
  TOOL_PAGES,
  ToolCopy,
  TranslatedLanguage,
  toolLanguage,
} from './focused-tools';
import ms from './tool-translations/ms.json';
import zhHans from './tool-translations/zh-Hans.json';
import ro from './tool-translations/ro.json';
import da from './tool-translations/da.json';
import el from './tool-translations/el.json';
import lv from './tool-translations/lv.json';
import lt from './tool-translations/lt.json';
import et from './tool-translations/et.json';
import hu from './tool-translations/hu.json';
import fi from './tool-translations/fi.json';
import cs from './tool-translations/cs.json';
import nb from './tool-translations/nb.json';
import th from './tool-translations/th.json';
import ar from './tool-translations/ar.json';
import fil from './tool-translations/fil.json';
import bn from './tool-translations/bn.json';
import fa from './tool-translations/fa.json';
import he from './tool-translations/he.json';
import ur from './tool-translations/ur.json';
import eo from './tool-translations/eo.json';
import af from './tool-translations/af.json';
import yo from './tool-translations/yo.json';
import sw from './tool-translations/sw.json';
import uz from './tool-translations/uz.json';
import kk from './tool-translations/kk.json';
import az from './tool-translations/az.json';
import mn from './tool-translations/mn.json';
import ha from './tool-translations/ha.json';
import ky from './tool-translations/ky.json';
import km from './tool-translations/km.json';
import tg from './tool-translations/tg.json';
import am from './tool-translations/am.json';
import tk from './tool-translations/tk.json';
import bg from './tool-translations/bg.json';
import sk from './tool-translations/sk.json';
import ca from './tool-translations/ca.json';
import sl from './tool-translations/sl.json';
import ka from './tool-translations/ka.json';
import is from './tool-translations/is.json';
import de from './tool-translations/de.json';
import es from './tool-translations/es.json';
import fr from './tool-translations/fr.json';
import it from './tool-translations/it.json';
import ja from './tool-translations/ja.json';
import ko from './tool-translations/ko.json';
import pl from './tool-translations/pl.json';
import pt from './tool-translations/pt.json';
import uk from './tool-translations/uk.json';
import hi from './tool-translations/hi.json';
import nl from './tool-translations/nl.json';
import id from './tool-translations/id.json';
import ru from './tool-translations/ru.json';
import sv from './tool-translations/sv.json';
import vi from './tool-translations/vi.json';
import tr from './tool-translations/tr.json';
import zhHant from './tool-translations/zh-Hant.json';

/**
 * Every tool page with its words, at once: for the server's prerender table
 * and the specs, never the browser bundle (it would carry every language).
 * The browser loads one language's words at a time (`tool-copy.ts`).
 */
export const TOOL_COPY: Record<TranslatedLanguage, Record<string, ToolCopy>> = {
  ms,
  'zh-Hans': zhHans,
  ro,
  da,
  el,
  lv,
  lt,
  et,
  hu,
  fi,
  cs,
  nb,
  th,
  ar,
  fil,
  bn,
  fa,
  he,
  ur,
  eo,
  af,
  yo,
  sw,
  uz,
  kk,
  az,
  mn,
  ha,
  ky,
  km,
  tg,
  am,
  tk,
  bg,
  sk,
  ca,
  sl,
  ka,
  is,
  de,
  es,
  fr,
  it,
  ja,
  ko,
  pl,
  pt,
  uk,
  hi,
  nl,
  id,
  ru,
  sv,
  vi,
  tr,
  'zh-Hant': zhHant,
};

export const FOCUSED_TOOLS: readonly FocusedTool[] = TOOL_PAGES.map((page) => {
  const lang = toolLanguage(page);
  const original = ENGLISH_TOOLS.find((tool) => tool.id === (page.translationOf ?? page.id))!;
  if (lang === 'en') return original;
  const copy = TOOL_COPY[lang][original.id];
  return {
    ...page,
    ...(copy.pageCopy ? { pageCopy: copy.pageCopy } : {}),
    ...(copy.templateCopy ? { templateCopy: copy.templateCopy } : {}),
    title: copy.title,
    description: copy.description,
    prerenderCheck: { ...copy.prerenderCheck, tool: original.prerenderCheck.tool },
  };
});
