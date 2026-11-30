import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MbContentLink } from '../../design-system/metadata/metadata';
import { LanguageVersions } from '../focused-apps/language-versions';
import { OpenApp } from '../focused-apps/open-app';
import {
  ENGLISH_TOOLS,
  FOCUSED_TOOL_GROUPS,
  FocusedTool,
  FocusedToolGroup,
} from '../focused-tools';
import { AppOnlyLinkRel } from '../public-page-urls';
import { CommunitiesLink } from '../../feeds/feed-builder/communities-link';
import { languageDirection } from '../../i18n/page-language';
import type { ToolsIndexLanguage } from '../seo';
import TOOLS_INDEXES from './tools-index-metadata.json';

/**
 * /tools: every focused tool page, grouped, from the same registry that routes
 * and prerenders them, so a new tool appears here without touching this page.
 * Public and prerendered, like /features; it links to each tool's public URL.
 */
@Component({
  selector: 'app-tools-index',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndex {
  protected readonly groups = FOCUSED_TOOL_GROUPS.map((group) => ({
    ...group,
    tools: ENGLISH_TOOLS.filter((tool: FocusedTool) => tool.group === group.id),
  })).filter((group) => group.tools.length);
}

/**
 * One language's pages, grouped like /tools, under that language's headings.
 * The route resolves them (`toolsResolver`), so their words load with the
 * index rather than with the app.
 */
function groupsIn(titles: Record<FocusedToolGroup, string>) {
  const tools: FocusedTool[] = inject(ActivatedRoute).snapshot.data['tools'] ?? [];
  return FOCUSED_TOOL_GROUPS.map((group) => ({
    ...group,
    title: titles[group.id],
    tools: tools.filter((tool) => tool.group === group.id),
  })).filter((group) => group.tools.length);
}

@Component({
  selector: 'app-localized-tools-index',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.localized.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class LocalizedToolsIndex extends ToolsIndex {
  protected readonly lang = inject(ActivatedRoute).snapshot.data['lang'] as ToolsIndexLanguage;
  protected readonly direction = languageDirection(this.lang ?? 'en');
  private readonly metadata = TOOLS_INDEXES[this.lang];
  protected readonly copy = this.metadata && 'groups' in this.metadata ? this.metadata : undefined;
  protected override readonly groups = this.copy ? groupsIn(this.copy.groups) : [];
}

/**
 * /de/: the German pages, grouped like /tools, in German. Every German entry
 * in focused-tools.json appears here and nowhere else in an index.
 */
@Component({
  selector: 'app-tools-index-de',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.de.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndexDe extends ToolsIndex {
  protected override readonly groups = groupsIn({
    start: 'Auf Mastodon starten',
    languages: 'Deine Sprachen',
    search: 'Suche',
    people: 'Deine Leute finden',
    post: 'Posten',
    account: 'Dein Konto pflegen',
  });
}

/** /ja/: the Japanese pages, the same way. */
@Component({
  selector: 'app-tools-index-ja',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.ja.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndexJa extends ToolsIndex {
  protected override readonly groups = groupsIn({
    start: 'Mastodon をはじめる',
    languages: '言語の設定',
    search: '検索',
    people: '知り合いを見つける',
    post: '投稿',
    account: 'アカウントの整理',
  });
}

/** /fr/: the French pages, the same way. */
@Component({
  selector: 'app-tools-index-fr',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.fr.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndexFr extends ToolsIndex {
  protected override readonly groups = groupsIn({
    start: 'Débuter sur Mastodon',
    languages: 'Tes langues',
    search: 'Recherche',
    people: 'Retrouver tes contacts',
    post: 'Publier',
    account: 'Entretenir ton compte',
  });
}

/** /es/: the Spanish pages, the same way. */
@Component({
  selector: 'app-tools-index-es',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.es.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndexEs extends ToolsIndex {
  protected override readonly groups = groupsIn({
    start: 'Empezar en Mastodon',
    languages: 'Tus idiomas',
    search: 'Búsqueda',
    people: 'Encontrar a tu gente',
    post: 'Publicar',
    account: 'Cuidar tu cuenta',
  });
}

/** /zh-hant/: the Traditional Chinese pages, the same way. */
@Component({
  selector: 'app-tools-index-zh-hant',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.zh-hant.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndexZhHant extends ToolsIndex {
  protected override readonly groups = groupsIn({
    start: '開始使用 Mastodon',
    languages: '您的語言',
    search: '搜尋',
    people: '找到您認識的人',
    post: '發嘟',
    account: '整理您的帳號',
  });
}

/** /ko/: the Korean pages, the same way. */
@Component({
  selector: 'app-tools-index-ko',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.ko.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndexKo extends ToolsIndex {
  protected override readonly groups = groupsIn({
    start: 'Mastodon 시작하기',
    languages: '언어 설정',
    search: '검색',
    people: '아는 사람 찾기',
    post: '게시하기',
    account: '계정 정리',
  });
}

/** /pt/: the Portuguese (Brazil) pages, the same way. */
@Component({
  selector: 'app-tools-index-pt',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.pt.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndexPt extends ToolsIndex {
  protected override readonly groups = groupsIn({
    start: 'Comece no Mastodon',
    languages: 'Seus idiomas',
    search: 'Busca',
    people: 'Encontre sua turma',
    post: 'Publicar',
    account: 'Cuide da sua conta',
  });
}

/** /it/: the Italian pages, the same way. */
@Component({
  selector: 'app-tools-index-it',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.it.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndexIt extends ToolsIndex {
  protected override readonly groups = groupsIn({
    start: 'Inizia su Mastodon',
    languages: 'Le tue lingue',
    search: 'Ricerca',
    people: 'Ritrova la tua gente',
    post: 'Pubblicare',
    account: 'Cura il tuo account',
  });
}

/** /pl/: the Polish pages, the same way. */
@Component({
  selector: 'app-tools-index-pl',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.pl.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndexPl extends ToolsIndex {
  protected override readonly groups = groupsIn({
    start: 'Zacznij na Mastodonie',
    languages: 'Twoje języki',
    search: 'Wyszukiwanie',
    people: 'Znajdź swoich ludzi',
    post: 'Publikowanie',
    account: 'Zadbaj o swoje konto',
  });
}

/** /uk/: the Ukrainian pages, the same way. */
@Component({
  selector: 'app-tools-index-uk',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.uk.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndexUk extends ToolsIndex {
  protected override readonly groups = groupsIn({
    start: 'Почніть у Mastodon',
    languages: 'Ваші мови',
    search: 'Пошук',
    people: 'Знайдіть своїх людей',
    post: 'Публікації',
    account: 'Догляд за обліковим записом',
  });
}

/** Hindi public page; embedded tools use the route language. */
@Component({
  selector: 'app-tools-index-hi',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.hi.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndexHi extends ToolsIndex {
  protected override readonly groups = groupsIn({
    start: 'Mastodon पर शुरुआत',
    languages: 'आपकी भाषाएँ',
    search: 'खोज',
    people: 'अपने लोगों को खोजें',
    post: 'पोस्ट करें',
    account: 'अपने अकाउंट की देखभाल',
  });
}

/** Dutch public page; embedded tools use the route language. */
@Component({
  selector: 'app-tools-index-nl',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.nl.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndexNl extends ToolsIndex {
  protected override readonly groups = groupsIn({
    start: 'Beginnen met Mastodon',
    languages: 'Je talen',
    search: 'Zoeken',
    people: 'Vind je mensen',
    post: 'Berichten plaatsen',
    account: 'Je account onderhouden',
  });
}

/** Indonesian public page; embedded tools use the route language. */
@Component({
  selector: 'app-tools-index-id',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.id.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndexId extends ToolsIndex {
  protected override readonly groups = groupsIn({
    start: 'Mulai di Mastodon',
    languages: 'Bahasamu',
    search: 'Pencarian',
    people: 'Temukan temanmu',
    post: 'Memposting',
    account: 'Kelola akunmu',
  });
}

/** Russian public page; embedded tools use the route language. */
@Component({
  selector: 'app-tools-index-ru',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.ru.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndexRu extends ToolsIndex {
  protected override readonly groups = groupsIn({
    start: 'Начни с Mastodon',
    languages: 'Твои языки',
    search: 'Поиск',
    people: 'Найди своих',
    post: 'Публикации',
    account: 'Порядок в учётной записи',
  });
}

/** Swedish public page; embedded tools use the route language. */
@Component({
  selector: 'app-tools-index-sv',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.sv.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndexSv extends ToolsIndex {
  protected override readonly groups = groupsIn({
    start: 'Kom igång med Mastodon',
    languages: 'Dina språk',
    search: 'Sök',
    people: 'Hitta dina vänner',
    post: 'Publicera',
    account: 'Ta hand om ditt konto',
  });
}

/** Vietnamese public page; embedded tools use the route language. */
@Component({
  selector: 'app-tools-index-vi',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.vi.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndexVi extends ToolsIndex {
  protected override readonly groups = groupsIn({
    start: 'Bắt đầu với Mastodon',
    languages: 'Ngôn ngữ của bạn',
    search: 'Tìm kiếm',
    people: 'Tìm bạn bè',
    post: 'Đăng bài',
    account: 'Quản lý tài khoản',
  });
}

/** Turkish public page; embedded tools use the route language. */
@Component({
  selector: 'app-tools-index-tr',
  imports: [RouterLink, AppOnlyLinkRel, MbContentLink, LanguageVersions, OpenApp, CommunitiesLink],
  templateUrl: './tools-index.tr.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../focused-apps/focused-page.css', './tools-index.css'],
})
export class ToolsIndexTr extends ToolsIndex {
  protected override readonly groups = groupsIn({
    start: "Mastodon'a başla",
    languages: 'Dillerin',
    search: 'Ara',
    people: 'Arkadaşlarını bul',
    post: 'Paylaş',
    account: 'Hesabını düzenle',
  });
}
