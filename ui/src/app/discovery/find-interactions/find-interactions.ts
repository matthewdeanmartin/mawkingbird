import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MbButton } from '../../design-system/button/button';
import { MbContentLink } from '../../design-system/metadata/metadata';
import { LanguageVersions } from '../../public-pages/focused-apps/language-versions';
import { languageDirection, provideRouteLanguage } from '../../i18n/page-language';
import { OpenApp } from '../../public-pages/focused-apps/open-app';
import type { FocusedTool, ToolLandingCopy } from '../../public-pages/focused-tools';
import { AppOnlyLinkRel } from '../../public-pages/public-page-urls';
import { InteractionsWorkbench } from './interactions-workbench';

const ENGLISH_COPY: ToolLandingCopy = {
  openApp: 'Open the app',
  intro:
    'Type two Mastodon handles, or two Bluesky handles, and see every reply and mention between them, newest first. Sign in to search beyond the recent public posts.',
  loading: 'Loading…',
  steps: [
    ['Enter two accounts', 'Both on Mastodon (and other fediverse servers), or both on Bluesky.'],
    [
      'Recent posts and search results are checked',
      "Recent posts come from each account's server or Bluesky's public feeds. Signing in adds post search.",
    ],
    [
      'See what passed between them',
      'Replies and mentions both ways, as ordinary posts you can open and share.',
    ],
  ],
  questionsTitle: 'Questions',
  questions: [
    [
      "Why can't Mastodon just search for this?",
      "Each Mastodon server only searches posts it has indexed. When you sign in, this page searches your server with from: and to: in both directions. It also reads recent posts from both accounts' own servers and says how far back that scan looked.",
    ],
    [
      'Why is Bluesky better with an account?',
      "Bluesky's post search needs a signed-in account. Without one, this page reads both accounts' recent posts instead, which finds recent exchanges but not old ones.",
    ],
    [
      'Can I compare a Mastodon account with a Bluesky one?',
      'Not directly: people on different networks cannot reply to each other without a bridge, so there is nothing to find. Use the same network for both.',
    ],
    [
      'Are private posts included?',
      "No. Only public posts are read, the same ones anyone can see on the accounts' profiles.",
    ],
  ],
  eyebrow: 'Conversation finder',
  signInMastodon: 'Sign in with Mastodon',
  signInBluesky: 'Sign in with Bluesky to search further back',
};

/**
 * "Find interactions" as a focused mini-app: every reply and mention between
 * two Mastodon or two Bluesky accounts. Works signed out; signing in adds
 * "Me and…" and, for Bluesky, post search. The workbench is deferred, so the
 * prerender holds only the copy and makes no requests.
 */
@Component({
  selector: 'app-find-interactions',
  imports: [
    RouterLink,
    AppOnlyLinkRel,
    MbButton,
    MbContentLink,
    LanguageVersions,
    OpenApp,
    InteractionsWorkbench,
  ],
  providers: [provideRouteLanguage()],
  templateUrl: './find-interactions.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: '../../public-pages/focused-apps/focused-page.css',
})
export class FindInteractions {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute).snapshot;
  private readonly landing = this.route.data['toolLanding'] as FocusedTool | undefined;
  protected readonly lang = this.landing?.lang ?? 'en';
  protected readonly direction = languageDirection(this.lang);
  protected readonly heading =
    this.landing?.prerenderCheck.heading ?? 'Find interactions between two accounts';
  protected readonly copy = this.landing?.pageCopy ?? ENGLISH_COPY;
  /** Set on the signed-in route, where the shell supplies header and account menu. */
  protected readonly inShell = this.route.data['inShell'] === true;

  /** Back here after sign-in, with the two handles the visitor already typed. */
  protected get returnHere(): { next: string } {
    return { next: this.router.url.split('#')[0] || '/find-interactions' };
  }
}
