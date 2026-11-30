import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MbButton } from '../../design-system/button/button';
import { MbContentLink } from '../../design-system/metadata/metadata';
import { provideRouteLanguage } from '../../i18n/page-language';
import { MediaDownloadWorkbench } from './media-download-workbench';
import { DOWNLOAD_IMAGES_COPY } from './download-mastodon-images.copy';
import { LanguageVersions } from '../../public-pages/focused-apps/language-versions';
import { OpenApp } from '../../public-pages/focused-apps/open-app';
import { toolTemplateCopy } from '../../public-pages/focused-apps/tool-template-copy';
import { AppOnlyLinkRel } from '../../public-pages/public-page-urls';

/**
 * "Download images from Mastodon" as a focused mini-app: an account's pictures
 * on one wall, and all of them in a zip.
 *
 * Works signed out, like the handle generator: everything it reads is public,
 * and the visitors it is for arrived from a search, not with a session. Signing
 * in is offered, not required. The workbench is deferred, so the prerender
 * holds only the copy and makes no requests.
 *
 * One component for every language version: the route's `lang` picks the copy
 * and pins the tool's translations to that language (see page-language.ts).
 */
@Component({
  selector: 'app-download-mastodon-images',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    MediaDownloadWorkbench,
  ],
  templateUrl: './download-mastodon-images.html',
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [provideRouteLanguage()],
})
export class DownloadMastodonImages {
  private readonly data = inject(ActivatedRoute).snapshot.data;
  private readonly tool = toolTemplateCopy();
  /** Set on the signed-in route, where the shell supplies header and account menu. */
  protected readonly inShell = this.data['inShell'] === true;
  private readonly legacyLang: keyof typeof DOWNLOAD_IMAGES_COPY =
    this.data['lang'] in DOWNLOAD_IMAGES_COPY ? this.data['lang'] : 'en';
  protected readonly lang = this.tool.localized ? this.tool.lang : this.legacyLang;
  protected readonly direction = this.tool.direction;
  protected readonly copy = this.tool.localized
    ? localizedDownloadCopy(this.tool.next ?? DOWNLOAD_IMAGES_COPY.en.path, this.tool.text)
    : DOWNLOAD_IMAGES_COPY[this.legacyLang];
  protected readonly returnHere = { next: this.copy.path };
}

function localizedDownloadCopy(path: string, text: (source: string) => string) {
  const { openApp, eyebrow, heading, intro, loading, steps, signIn, questionsTitle, questions } =
    DOWNLOAD_IMAGES_COPY.en;
  return {
    path,
    openApp: text(openApp),
    eyebrow: text(eyebrow),
    heading: text(heading),
    intro: text(intro),
    loading: text(loading),
    steps: steps.map(({ title, body }) => ({ title: text(title), body: text(body) })),
    signIn: text(signIn),
    questionsTitle: text(questionsTitle),
    questions: questions.map(({ q, a }) => ({ q: text(q), a: text(a) })),
  };
}
