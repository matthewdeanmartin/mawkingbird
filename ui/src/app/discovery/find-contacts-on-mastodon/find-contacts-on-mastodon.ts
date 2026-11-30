import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MbButton } from '../../design-system/button/button';
import { MbContentLink } from '../../design-system/metadata/metadata';
import { ContactsWorkbench } from './contacts-workbench';
import { provideRouteLanguage } from '../../i18n/page-language';
import { LanguageVersions } from '../../public-pages/focused-apps/language-versions';
import { OpenApp } from '../../public-pages/focused-apps/open-app';
import { toolTemplateCopy } from '../../public-pages/focused-apps/tool-template-copy';
import { AppOnlyLinkRel } from '../../public-pages/public-page-urls';

/**
 * "Find my contacts on Mastodon" as a focused mini-app: the contacts finder from
 * Settings → Import/Export, behind a Mastodon sign-in.
 *
 * The finder also works anonymously in Settings, but this page signs in first
 * like the other tools (owner decision, sprint/seo-tools-2026-10-30.md), so a
 * match followed here is a real follow on the visitor's account.
 */
@Component({
  selector: 'app-find-contacts-on-mastodon',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
})
export class FindContactsOnMastodon {
  protected readonly tool = toolTemplateCopy();
  /** Set on the signed-in route, where the shell supplies header and account menu. */
  protected readonly inShell = inject(ActivatedRoute).snapshot.data['inShell'] === true;
  protected readonly returnHere = { next: this.tool.next ?? '/find-contacts-on-mastodon' };
}

/**
 * The German page (focused-tools.json `lang: "de"`): the same tool and logic,
 * German words, and everything translated inside it pinned to German (see
 * page-language.ts).
 */
@Component({
  selector: 'app-find-contacts-on-mastodon-de',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.de.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class FindContactsOnMastodonDe extends FindContactsOnMastodon {
  protected override readonly returnHere = { next: '/de/kontakte-auf-mastodon-finden' };
}

/**
 * The Japanese page (focused-tools.json `lang: "ja"`): the same tool and
 * logic, Japanese words, and everything translated inside it pinned to
 * Japanese (see page-language.ts).
 */
@Component({
  selector: 'app-find-contacts-on-mastodon-ja',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.ja.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class FindContactsOnMastodonJa extends FindContactsOnMastodon {
  protected override readonly returnHere = { next: '/ja/find-contacts-on-mastodon' };
}

/**
 * The French page (focused-tools.json `lang: "fr"`): the same tool and
 * logic, French words, and everything translated inside it pinned to
 * French (see page-language.ts).
 */
@Component({
  selector: 'app-find-contacts-on-mastodon-fr',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.fr.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class FindContactsOnMastodonFr extends FindContactsOnMastodon {
  protected override readonly returnHere = { next: '/fr/trouver-ses-contacts-sur-mastodon' };
}

/**
 * The Spanish page (focused-tools.json `lang: "es"`): the same tool and
 * logic, Spanish words, and everything translated inside it pinned to
 * Spanish (see page-language.ts).
 */
@Component({
  selector: 'app-find-contacts-on-mastodon-es',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.es.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class FindContactsOnMastodonEs extends FindContactsOnMastodon {
  protected override readonly returnHere = { next: '/es/encontrar-tus-contactos-en-mastodon' };
}

/**
 * The Traditional Chinese page (focused-tools.json `lang: "zh-Hant"`): the same tool and
 * logic, Traditional Chinese words, and everything translated inside it pinned to
 * Traditional Chinese (see page-language.ts).
 */
@Component({
  selector: 'app-find-contacts-on-mastodon-zh-hant',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.zh-hant.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class FindContactsOnMastodonZhHant extends FindContactsOnMastodon {
  protected override readonly returnHere = { next: '/zh-hant/find-contacts-on-mastodon' };
}

/**
 * The Korean page (focused-tools.json `lang: "ko"`): the same tool and
 * logic, Korean words, and everything translated inside it pinned to
 * Korean (see page-language.ts).
 */
@Component({
  selector: 'app-find-contacts-on-mastodon-ko',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.ko.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class FindContactsOnMastodonKo extends FindContactsOnMastodon {
  protected override readonly returnHere = { next: '/ko/find-contacts-on-mastodon' };
}

/**
 * The Portuguese (Brazil) page (focused-tools.json `lang: "pt"`): the same tool and
 * logic, Portuguese (Brazil) words, and everything translated inside it pinned to
 * Portuguese (Brazil) (see page-language.ts).
 */
@Component({
  selector: 'app-find-contacts-on-mastodon-pt',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.pt.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class FindContactsOnMastodonPt extends FindContactsOnMastodon {
  protected override readonly returnHere = { next: '/pt/encontrar-contatos-no-mastodon' };
}

/**
 * The Italian page (focused-tools.json `lang: "it"`): the same tool and
 * logic, Italian words, and everything translated inside it pinned to
 * Italian (see page-language.ts).
 */
@Component({
  selector: 'app-find-contacts-on-mastodon-it',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.it.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class FindContactsOnMastodonIt extends FindContactsOnMastodon {
  protected override readonly returnHere = { next: '/it/trovare-i-contatti-su-mastodon' };
}

/**
 * The Polish page (focused-tools.json `lang: "pl"`): the same tool and
 * logic, Polish words, and everything translated inside it pinned to
 * Polish (see page-language.ts).
 */
@Component({
  selector: 'app-find-contacts-on-mastodon-pl',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.pl.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class FindContactsOnMastodonPl extends FindContactsOnMastodon {
  protected override readonly returnHere = { next: '/pl/znajdz-kontakty-na-mastodonie' };
}

/** Ukrainian public page, with embedded tools pinned to the route language. */
@Component({
  selector: 'app-find-contacts-on-mastodon-uk',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.uk.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class FindContactsOnMastodonUk extends FindContactsOnMastodon {
  protected override readonly returnHere = { next: '/uk/find-contacts-on-mastodon' };
}

/** Hindi public page; embedded tools use the route language. */
@Component({
  selector: 'app-find-contacts-on-mastodon-hi',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.hi.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class FindContactsOnMastodonHi extends FindContactsOnMastodon {
  protected override readonly returnHere = { next: '/hi/find-contacts-on-mastodon' };
}

/** Dutch public page; embedded tools use the route language. */
@Component({
  selector: 'app-find-contacts-on-mastodon-nl',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.nl.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class FindContactsOnMastodonNl extends FindContactsOnMastodon {
  protected override readonly returnHere = { next: '/nl/contacten-vinden-op-mastodon' };
}

/** Indonesian public page; embedded tools use the route language. */
@Component({
  selector: 'app-find-contacts-on-mastodon-id',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.id.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class FindContactsOnMastodonId extends FindContactsOnMastodon {
  protected override readonly returnHere = { next: '/id/cari-kontak-di-mastodon' };
}

/** Russian public page; embedded tools use the route language. */
@Component({
  selector: 'app-find-contacts-on-mastodon-ru',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.ru.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class FindContactsOnMastodonRu extends FindContactsOnMastodon {
  protected override readonly returnHere = { next: '/ru/find-contacts-on-mastodon' };
}

/** Swedish public page; embedded tools use the route language. */
@Component({
  selector: 'app-find-contacts-on-mastodon-sv',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.sv.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class FindContactsOnMastodonSv extends FindContactsOnMastodon {
  protected override readonly returnHere = { next: '/sv/hitta-kontakter-pa-mastodon' };
}

/** Vietnamese public page; embedded tools use the route language. */
@Component({
  selector: 'app-find-contacts-on-mastodon-vi',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.vi.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class FindContactsOnMastodonVi extends FindContactsOnMastodon {
  protected override readonly returnHere = { next: '/vi/find-contacts-on-mastodon' };
}

/** Turkish public page; embedded tools use the route language. */
@Component({
  selector: 'app-find-contacts-on-mastodon-tr',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    ContactsWorkbench,
  ],
  templateUrl: './find-contacts-on-mastodon.tr.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class FindContactsOnMastodonTr extends FindContactsOnMastodon {
  protected override readonly returnHere = { next: '/tr/mastodon-rehber-kisilerini-bul' };
}
