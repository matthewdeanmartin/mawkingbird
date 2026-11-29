import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MbContentLink } from '../../design-system/metadata/metadata';
import { LanguageVersions } from '../../public-pages/focused-apps/language-versions';
import { languageDirection, provideRouteLanguage } from '../../i18n/page-language';
import { OpenApp } from '../../public-pages/focused-apps/open-app';
import { TRANSLATED_PATHS, type TranslatedLanguage } from '../../public-pages/focused-tools';
import type { FocusedTool, ToolLandingCopy } from '../../public-pages/focused-tools';
import { AppOnlyLinkRel } from '../../public-pages/public-page-urls';
import { UnbirdArchiveTools } from '../../unbird/unbird-archive-tools';
import { UnbirdMore } from '../../unbird/unbird-more';

const ENGLISH_COPY: ToolLandingCopy = {
  openApp: 'Open the app',
  intro:
    'Got the .zip and not sure what to do with it? Open it here, no unzipping: search your tweets and likes, see your Twitter years in numbers, and keep it as a website. The full archive is not uploaded. If you use Find your people, handle searches go to your Mastodon server after sign-in.',
  loading: 'Loading the archive tools…',
  steps: [
    [
      'Search your tweets',
      'Every tweet, thread and like, searchable by word, phrase, year or type. Find the one you half remember.',
    ],
    [
      'See your numbers',
      'Your years on Twitter, your most-liked posts, who you talked to most and when you posted. For you only, not a share card.',
    ],
    [
      'Keep it as a website',
      'Download a small website of your own posts, a page per year with an RSS feed, to put on any host or keep in a folder.',
    ],
  ],
  questionsTitle: 'Questions',
  questions: [
    [
      'Is my archive uploaded anywhere?',
      'No. Your browser opens the .zip and reads only the files these tools need: your follows, tweets, likes and profile. Direct messages, email, phone number and logs are never opened.',
    ],
    ['Where are my people now?', 'Many moved to Mastodon.'],
  ],
  eyebrow: 'Twitter archive',
  importLink: 'Find your Twitter people on Mastodon',
  importLinkAfter: 'with the same archive.',
};

/**
 * Twitter archive tools as a public page: the door for people who have the
 * archive .zip and no plan for it yet (spec/sprint/unbird-2026-11.md).
 *
 * The tools are deferred, so prerendering holds only the copy and touches no
 * storage. From here the natural next step is finding people on Mastodon.
 */
@Component({
  selector: 'app-twitter-archive-tools',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    UnbirdArchiveTools,
    UnbirdMore,
  ],
  providers: [provideRouteLanguage()],
  templateUrl: './twitter-archive-tools.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
})
export class TwitterArchiveTools {
  private readonly route = inject(ActivatedRoute).snapshot;
  private readonly landing = this.route.data['toolLanding'] as FocusedTool | undefined;
  protected readonly lang = this.landing?.lang ?? 'en';
  protected readonly direction = languageDirection(this.lang);
  protected readonly heading = this.landing?.prerenderCheck.heading ?? 'Twitter archive tools';
  protected readonly copy = this.landing?.pageCopy ?? ENGLISH_COPY;
  /** Set on the signed-in route, where the shell supplies header and account menu. */
  protected readonly inShell = this.route.data['inShell'] === true;
  private readonly translatedImport =
    TRANSLATED_PATHS[this.lang as TranslatedLanguage]?.['twitter-import'];
  protected readonly importPath = '/' + (this.translatedImport ?? 'twitter-to-mastodon');
  protected readonly importLanguage = this.translatedImport ? this.lang : 'en';
}
