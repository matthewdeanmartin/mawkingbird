import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MbButton } from '../../design-system/button/button';
import { MbContentLink } from '../../design-system/metadata/metadata';
import { GitHubFriendsWorkbench } from './github-friends-workbench';
import { provideRouteLanguage } from '../../i18n/page-language';
import { LanguageVersions } from '../../public-pages/focused-apps/language-versions';
import { OpenApp } from '../../public-pages/focused-apps/open-app';
import { toolTemplateCopy } from '../../public-pages/focused-apps/tool-template-copy';
import { AppOnlyLinkRel } from '../../public-pages/public-page-urls';

/**
 * GitHub friends → Mastodon as a focused mini-app.
 *
 * Signed out, a public page that explains the three steps; signed in with
 * Mastodon, the shell's trimmed nav around the GitHub connector and finder.
 * The workbench is deferred and only exists signed in.
 */
@Component({
  selector: 'app-github-to-mastodon',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
})
export class GithubToMastodon {
  protected readonly tool = toolTemplateCopy();
  /** Set on the signed-in route, where the shell supplies header and account menu. */
  protected readonly inShell = inject(ActivatedRoute).snapshot.data['inShell'] === true;
  protected readonly returnHere = { next: this.tool.next ?? '/github-to-mastodon' };
}

/**
 * The German page (focused-tools.json `lang: "de"`): the same tool and logic,
 * German words, and everything translated inside it pinned to German (see
 * page-language.ts).
 */
@Component({
  selector: 'app-github-to-mastodon-de',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.de.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class GithubToMastodonDe extends GithubToMastodon {
  protected override readonly returnHere = { next: '/de/github-freunde-auf-mastodon' };
}

/**
 * The Japanese page (focused-tools.json `lang: "ja"`): the same tool and
 * logic, Japanese words, and everything translated inside it pinned to
 * Japanese (see page-language.ts).
 */
@Component({
  selector: 'app-github-to-mastodon-ja',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.ja.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class GithubToMastodonJa extends GithubToMastodon {
  protected override readonly returnHere = { next: '/ja/github-to-mastodon' };
}

/**
 * The French page (focused-tools.json `lang: "fr"`): the same tool and
 * logic, French words, and everything translated inside it pinned to
 * French (see page-language.ts).
 */
@Component({
  selector: 'app-github-to-mastodon-fr',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.fr.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class GithubToMastodonFr extends GithubToMastodon {
  protected override readonly returnHere = { next: '/fr/amis-github-sur-mastodon' };
}

/**
 * The Spanish page (focused-tools.json `lang: "es"`): the same tool and
 * logic, Spanish words, and everything translated inside it pinned to
 * Spanish (see page-language.ts).
 */
@Component({
  selector: 'app-github-to-mastodon-es',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.es.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class GithubToMastodonEs extends GithubToMastodon {
  protected override readonly returnHere = { next: '/es/amigos-de-github-en-mastodon' };
}

/**
 * The Traditional Chinese page (focused-tools.json `lang: "zh-Hant"`): the same tool and
 * logic, Traditional Chinese words, and everything translated inside it pinned to
 * Traditional Chinese (see page-language.ts).
 */
@Component({
  selector: 'app-github-to-mastodon-zh-hant',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.zh-hant.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class GithubToMastodonZhHant extends GithubToMastodon {
  protected override readonly returnHere = { next: '/zh-hant/github-to-mastodon' };
}

/**
 * The Korean page (focused-tools.json `lang: "ko"`): the same tool and
 * logic, Korean words, and everything translated inside it pinned to
 * Korean (see page-language.ts).
 */
@Component({
  selector: 'app-github-to-mastodon-ko',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.ko.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class GithubToMastodonKo extends GithubToMastodon {
  protected override readonly returnHere = { next: '/ko/github-to-mastodon' };
}

/**
 * The Portuguese (Brazil) page (focused-tools.json `lang: "pt"`): the same tool and
 * logic, Portuguese (Brazil) words, and everything translated inside it pinned to
 * Portuguese (Brazil) (see page-language.ts).
 */
@Component({
  selector: 'app-github-to-mastodon-pt',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.pt.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class GithubToMastodonPt extends GithubToMastodon {
  protected override readonly returnHere = { next: '/pt/amigos-do-github-no-mastodon' };
}

/**
 * The Italian page (focused-tools.json `lang: "it"`): the same tool and
 * logic, Italian words, and everything translated inside it pinned to
 * Italian (see page-language.ts).
 */
@Component({
  selector: 'app-github-to-mastodon-it',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.it.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class GithubToMastodonIt extends GithubToMastodon {
  protected override readonly returnHere = { next: '/it/amici-di-github-su-mastodon' };
}

/**
 * The Polish page (focused-tools.json `lang: "pl"`): the same tool and
 * logic, Polish words, and everything translated inside it pinned to
 * Polish (see page-language.ts).
 */
@Component({
  selector: 'app-github-to-mastodon-pl',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.pl.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class GithubToMastodonPl extends GithubToMastodon {
  protected override readonly returnHere = { next: '/pl/znajomi-z-githuba-na-mastodonie' };
}

/** Ukrainian public page, with embedded tools pinned to the route language. */
@Component({
  selector: 'app-github-to-mastodon-uk',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.uk.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class GithubToMastodonUk extends GithubToMastodon {
  protected override readonly returnHere = { next: '/uk/github-to-mastodon' };
}

/** Hindi public page; embedded tools use the route language. */
@Component({
  selector: 'app-github-to-mastodon-hi',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.hi.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class GithubToMastodonHi extends GithubToMastodon {
  protected override readonly returnHere = { next: '/hi/github-to-mastodon' };
}

/** Dutch public page; embedded tools use the route language. */
@Component({
  selector: 'app-github-to-mastodon-nl',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.nl.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class GithubToMastodonNl extends GithubToMastodon {
  protected override readonly returnHere = { next: '/nl/github-vrienden-op-mastodon' };
}

/** Indonesian public page; embedded tools use the route language. */
@Component({
  selector: 'app-github-to-mastodon-id',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.id.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class GithubToMastodonId extends GithubToMastodon {
  protected override readonly returnHere = { next: '/id/teman-github-di-mastodon' };
}

/** Russian public page; embedded tools use the route language. */
@Component({
  selector: 'app-github-to-mastodon-ru',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.ru.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class GithubToMastodonRu extends GithubToMastodon {
  protected override readonly returnHere = { next: '/ru/github-to-mastodon' };
}

/** Swedish public page; embedded tools use the route language. */
@Component({
  selector: 'app-github-to-mastodon-sv',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.sv.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class GithubToMastodonSv extends GithubToMastodon {
  protected override readonly returnHere = { next: '/sv/github-vanner-pa-mastodon' };
}

/** Vietnamese public page; embedded tools use the route language. */
@Component({
  selector: 'app-github-to-mastodon-vi',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.vi.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class GithubToMastodonVi extends GithubToMastodon {
  protected override readonly returnHere = { next: '/vi/github-to-mastodon' };
}

/** Turkish public page; embedded tools use the route language. */
@Component({
  selector: 'app-github-to-mastodon-tr',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    GitHubFriendsWorkbench,
  ],
  templateUrl: './github-to-mastodon.tr.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class GithubToMastodonTr extends GithubToMastodon {
  protected override readonly returnHere = { next: '/tr/github-arkadaslarini-mastodonda-bul' };
}
