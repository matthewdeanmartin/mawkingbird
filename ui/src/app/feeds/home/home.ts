import { translatedComputed } from '../../i18n/translated';
import { HOME_PAGING_PROVIDERS } from './home-paging-providers';
// i18n pages.home.sourceFailed: Could not load the selected Home source. Retry or choose another feed in Settings → Home and Algo.
import { HomeSource } from '../home-source';
import { HomeSession } from '../home-session';
import { HomeOrigin, passesHomeOrigin } from '../home-origin';
import { MbButton } from '../../design-system/button/button';
import { statusHashtags, normalizeHashtag } from '../../discovery/hashtag';
import { reconcileStatus, replaceStatus, StatusReplacement } from '../reconcile-status';
import { FeedCtaStore } from '../feed-cta-store';
import { accountScopeSuffix, scopedKey } from '../../platform/session/account-scope';
import { FeedCta } from '../feed-ctas';
import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  OnDestroy,
  OnInit,
  signal,
  untracked,
  viewChild,
  ChangeDetectionStrategy,
} from '@angular/core';
import { compareMastodonIds, ReadMarkers } from './read-markers';
import { SeenInViewport } from './seen-in-viewport';
// i18n pages.home.lastRead: Last read on {{date}}
import { toSignal } from '@angular/core/rxjs-interop';
import {
  ActivatedRoute,
  NavigationSkipped,
  NavigationSkippedCode,
  Router,
  RouterLink,
} from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { firstValueFrom, map, Observable, Subscription } from 'rxjs';
import { Api } from '../../platform/api/api';
import { Auth } from '../../platform/session/auth';
import { Drafts, draftHasContent } from '../../publishing/drafts';
import { ClientPrefs, FEED_MAX_COOLDOWN_MS, HomeWindow } from '../../platform/storage/client-prefs';
import { Status } from '../../platform/api/models';
import { byNewestFirst, statusTime } from '../status-sort';
import { CalmVerdicts } from '../calm-verdicts';
import { BookmarkPresence } from '../../reading/bookmark-presence';
import { FeedLanguageFilter } from '../../language/trend-language-filter';
import { MbNavigation, MbNavLink } from '../../design-system/navigation/navigation';
import { MbToolbar, MbToolbarButton } from '../../design-system/toolbar/toolbar';
import { CommandBar, FeedView } from '../command-bar/command-bar';
import { FeedAnalytics } from '../feed-analytics/feed-analytics';
import { FeedMembers } from '../feed-members/feed-members';
import { FeedLanguagePicker } from '../feed-language-picker/feed-language-picker';
import { FeedSource } from '../feed-sample';
import { Compose } from '../../publishing/compose/compose';
import { StatusCard } from '../../posts/status-card/status-card';
import { StatusVisibility } from '../../moderation/status-visibility';
import { Announcements } from '../../discovery/announcements/announcements';
import { Streaming } from '../../platform/api/streaming';
import { HomeTimelineFeed } from '../home-timeline-feed';
import { HomeDiagnostics } from '../home-diagnostics';
import { FormsModule } from '@angular/forms';
import { FeedAggregator } from '../feed-aggregator';
import { withoutPrivateFollowDuplicates } from '../private-follow-feeds';
import { PrivateFollows } from '../../accounts/private-follows';
import { ProviderRegistry } from '../../connections/provider-registry';
import { Server } from '../../platform/http/server';
import {
  AnonymousFeedCorpus,
  canonicalStatusKey,
} from '../../accounts/anonymous/anonymous-feed-corpus';
import { AnonymousBookmarks } from '../../accounts/anonymous/anonymous-bookmarks';
import { AnonymousMastodonProvider } from '../../accounts/anonymous/anonymous-mastodon-provider';
import { TwitterProvider } from '../../connections/twitter/twitter-provider';
import { BlueskySession } from '../../connections/bluesky/bluesky-session';
import { BlueskyApi } from '../../connections/bluesky/bluesky-api';
import { AnonymousHomeFeedCache } from '../../accounts/anonymous/anonymous-home-feed-cache';
import { AnonymousFollows } from '../../accounts/anonymous/anonymous-follows';
import { AnonymousLists } from '../../accounts/anonymous/anonymous-lists';
import { AnonymousTags } from '../../accounts/anonymous/anonymous-tags';
import { ElizaService } from '../../chat/eliza/eliza.service';
import { isElizaId } from '../../chat/eliza/eliza-identity';
import { LocalPostStore } from '../../chat/eliza/local-post-store';
import { LocalCompose } from '../../chat/eliza/local-compose';
import { PinnedServerFeeds } from '../pinned-server-feeds/pinned-server-feeds';
import { JustMyServer } from '../just-my-server';
import { Terminology } from '../../i18n/terminology';
import { FeatureFlags } from '../../platform/build/feature-flags';
import { ProfileMediaGrid } from '../../accounts/profile/media/profile-media-grid';
import { ProfilePhotoView } from '../../accounts/profile/media/profile-photo-view';
import { buildMediaItems, ProfileMediaItem } from '../../accounts/profile/media/profile-media-item';
import { PreviewCardComponent } from '../../posts/preview-card/preview-card';
import { DiscoveryCard } from '../discovery-card/discovery-card';
import { ReaderToolbar } from '../../reading/reader-toolbar/reader-toolbar';
import { ConfirmDialog } from '../../shell/confirm-dialog/confirm-dialog';
import { BlueskyProvider } from '../../connections/bluesky/bluesky-provider';
import {
  MkHomeTimeline,
  MisskeyProvider,
  misskeyTimelinesFor,
} from '../../connections/misskey/misskey-provider';
import { MisskeyVisitorFollows } from '../../connections/misskey/misskey-visitor-follows';
import { MisskeyStreaming } from '../../connections/misskey/misskey-streaming';
import {
  misskeyIdentity,
  misskeyIdentityCanWrite,
} from '../../connections/misskey/misskey-identity-store';
import { MisskeyCompose } from '../../connections/misskey/misskey-compose';
import { MisskeyAuth } from '../../connections/misskey/misskey-auth';
import { TranslationRouter } from '../../translation/translation-router';
import { stashConnectorReturn } from '../../platform/session/login-destination';
import { TranslationConnectors } from '../../translation/translation-connectors';
import { AiBudget, formatUsd } from '../../translation/ai-budget';
import { MbNotice } from '../../design-system/notice/notice';
import { HomeDefaults, HomeDefault, asHomeDefault } from '../home-defaults';
import { MbField, MbControl } from '../../design-system/field/field';
import { isVideoStatus } from '../../reading/video-player/video-discovery';
import { BreakReminders } from '../../wellness/break-reminders';

// i18n pages.home.defaultView.label: Default Home to…
// i18n pages.home.defaultView.legacy: Home Default
// i18n pages.home.defaultView.all: All Default
// i18n pages.home.defaultView.text: Text Default
// i18n pages.home.myTags.loading: Loading your followed tags…
// i18n pages.home.myTags.failed: Could not load your followed tags.
// i18n pages.home.myTags.retry: Retry
// i18n pages.home.myTags.empty: No loaded posts match your followed tags. Load more posts or turn off My tags.
// i18n pages.home.myTags.none: You are not following any tags yet.
// i18n pages.home.myTags.off: Turn off My tags
// i18n pages.home.defaultView.media: Media Default
// i18n pages.home.defaultView.video: Video Default
// i18n pages.home.defaultView.tags: My tags Default
// i18n pages.home.defaultView.articles: Articles Default
// i18n pages.home.videos.empty: No videos in the posts loaded so far. Load more to look further back.
// i18n pages.home.visualRestriction: Your reading preferences hide images. Videos remain available through their Open Watch or original links.

/** Below this many follows, nudge toward /find-friends (few follows = empty-feeling feed). */
const FOLLOW_NUDGE_THRESHOLD = 5;
const NUDGE_DISMISSED_KEY = 'mockingbird_follow_nudge_dismissed';
/** Per Misskey account: the translate-as-you-scroll offer was answered. */
const MK_TRANSLATE_OFFER_KEY = 'mockingbird_misskey_translate_offer';

function readFlag(base: string): boolean {
  try {
    return localStorage.getItem(scopedKey(base)) === 'true';
  } catch {
    return false;
  }
}

function writeFlag(base: string): void {
  try {
    localStorage.setItem(scopedKey(base), 'true');
  } catch {
    // Unstorable: the offer may come back next visit, which is harmless.
  }
}
/** How many saved bookmarks one press of "Review bookmarks" appends. */
const BOOKMARK_PAGE_SIZE = 20;

/**
 * How many link cards the Articles view pages toward.
 *
 * Ten fills the view on a normal screen without turning a glance at Articles
 * into a long run of timeline requests. It is a target, not a guarantee: a feed
 * whose posts rarely carry links stops at the feed maximum instead.
 */
const ARTICLE_TARGET = 10;

/**
 * The Video view pages toward this many videos, spending at most
 * {@link VIDEO_FILL_PAGES} extra timeline requests per visit to the view.
 * Videos are rare in most timelines, so without paging the view could show
 * nothing at all; without the request cap it could page through a whole
 * feed looking for them.
 */
const VIDEO_TARGET = 20;
const VIDEO_FILL_PAGES = 5;

// i18n pages.home.nudge.title: Your timeline gets better with every follow.
// i18n pages.home.nudge.follow.one: You follow {{count}} account — import a follow list or browse directories to fill your feed.
// i18n pages.home.nudge.follow.other: You follow {{count}} accounts — import a follow list or browse directories to fill your feed.
// i18n pages.home.nudge.cta: Find people
// i18n pages.home.nudge.dismiss: Dismiss
// i18n pages.home.anonPost.ariaLabel: Login or create an account to {{post}} content, reply and more
// i18n pages.home.anonPost.pinned: Pinned
// i18n pages.home.write.button: Write
// i18n pages.home.write.quickPost: Quick Post
// i18n pages.home.filters.ariaLabel: Timeline filters
// i18n pages.home.filters.retweets: Retweets
// i18n pages.home.filters.replies: Replies
// i18n pages.home.filters.windowAriaLabel: How far back to load
// i18n pages.home.filters.window.today: Today
// i18n pages.home.filters.window.week: This week
// i18n pages.home.filters.window.all: Everything
// i18n pages.home.filters.originAriaLabel: Which servers to show
// i18n pages.home.filters.origin.all: All servers
// i18n pages.home.filters.origin.local: This server
// i18n pages.home.filters.origin.remote: Other servers
// i18n pages.home.filters.calm.title: Calm mode: hide {{posts}} that read as inflammatory: heated wording, quote-dunks, and ratioed {{posts}} (detected on this device)
// i18n pages.home.filters.calm.label: Calm
// i18n pages.home.articles.ariaLabel: Articles from the loaded feed
// i18n pages.home.articles.empty: No article links in the posts currently loaded.
// i18n pages.home.loading.preparingServer: Preparing Just My Server…
// i18n pages.home.loading.generic: Loading…
// i18n pages.home.empty.sourcesLead: Follow people or topics to start filling your timeline.
// i18n pages.home.empty.cta: Find people to follow
// i18n pages.home.allHidden.loaded.one: {{count}} post loaded, and your filters are hiding it.
// i18n pages.home.allHidden.loaded.other: {{count}} posts loaded, and your filters are hiding them all.
// i18n pages.home.allHidden.turnCalmOff: Turn Calm off to see {{count}}.
// i18n pages.home.allHidden.showHidden: Show {{count}} hidden by Boosts, Replies or Servers.
// i18n pages.home.allHidden.languagePicker: The language picker at the top of the feed is what is holding them back.
// i18n pages.home.noneVisible.findFriends: Find friends to follow →
// i18n pages.home.feedCap.savedRule: —— some posts you saved for later ——
// i18n pages.home.feedCap.fromBookmarks: From your bookmarks
// i18n pages.home.feedCap.endRule: —— that’s the end of your feed for now ——
// i18n pages.home.feedCap.message: You’ve had enough for now, bub. Take it easy.
// i18n pages.home.feedCap.resetsIn: Resets in ~{{minutes}} min, or on reload.
// i18n pages.home.reviewBookmarks.loading: Loading…
// i18n pages.home.reviewBookmarks.button: Review bookmarks
// i18n pages.home.loadMore.loading: Loading more…
// i18n pages.home.loadMore.button: Load more
// i18n pages.home.windowEnd.everythingFrom: That’s everything from {{window}}. There are older posts.
// i18n pages.home.windowEnd.loadOlder: Load older posts
// i18n pages.home.feedEnd.matchingFilters: That’s everything matching your filters.
// i18n pages.home.feedEnd.showHiddenByFilters: Show {{count}} more already loaded (hidden by Boosts, Replies or Servers).
// i18n pages.home.feedEnd.calmLettingThrough: That’s everything Calm mode is letting through.
// i18n pages.home.feedEnd.showHiddenByCalm: Show {{count}} more already loaded (hidden by Calm).
// i18n pages.home.feedEnd.chosenLanguages: That’s everything in your chosen languages.
// i18n pages.home.feedEnd.moreInAnotherLanguage.one: {{count}} more already loaded is in another language — the language picker is at the top of the feed.
// i18n pages.home.feedEnd.moreInAnotherLanguage.other: {{count}} more already loaded are in another language — the language picker is at the top of the feed.
// i18n pages.home.feedEnd.allCaughtUp: You’re all caught up. Were you expecting more?
// i18n pages.home.feedEnd.checkDoctor: Check the Feed Doctor.
// i18n pages.home.feedEnd.failedSources: Your feed stopped with a source failure ({{sources}}). This is not proof that you are caught up.
// i18n pages.home.feedEnd.retrySources: Retry feed sources
// i18n pages.home.feedEnd.hiddenAtTop: {{count}} loaded posts are hidden by Boosts, Replies or Servers. You can change these filters at the top of the feed.
// i18n pages.home.warnings.anonymousErrors.link: Review followed sources or retry the public API
// i18n pages.home.twitterUnloaded.summary.one: {{count}} followed Twitter account has nothing saved yet, so it is not in this feed.
// i18n pages.home.warnings.blueskyError: Bluesky could not load your feed. Retry the request. If your session has expired or access was revoked, sign in again.
// i18n pages.home.warnings.blueskyError.link: Check Bluesky connection
// i18n pages.home.warnings.blueskySignedOut: Bluesky signed this browser out, so your Bluesky posts can't load. Sign in again to bring them back.
// i18n pages.home.warnings.misskeyError: Misskey could not load this timeline. Retry the request. If access was revoked, sign in again.
// i18n pages.home.warnings.misskeyError.retry: Retry
// i18n pages.home.warnings.misskeyError.signIn: Sign in to Misskey again
// i18n pages.home.misskey.timelinesLabel: Misskey timeline
// i18n pages.home.misskey.translateOffer.title: Translate as you scroll?
// i18n pages.home.misskey.translateOffer.body: Many Misskey posts are in Japanese. Translate posts that are not in your languages automatically as they scroll into view? Your Misskey server's translator is tried first, then the free translators. Change this any time in Settings → Languages.
// i18n pages.home.misskey.translateOffer.yes: Translate as I scroll
// i18n pages.home.misskey.translateOffer.no: No thanks
// i18n pages.home.misskey.approve.title: One more approval to post
// i18n pages.home.misskey.approve.body: Mawkingbird can now post, react and follow on Misskey. Your sign-in from before only allowed reading, so {{server}} needs to approve once more.
// i18n pages.home.misskey.approve.button: Approve on Misskey
// i18n pages.home.misskey.noEngine.title: Nothing can translate yet
// i18n pages.home.misskey.noEngine.body: Automatic translation is on, but {{server}} has no translator. Turn on MyMemory (free, about 5,000 characters a day, sent to translated.net), or press 🌐 Translate on a post to use this browser's own translator, if it has one.
// i18n pages.home.misskey.noEngine.myMemory: Turn on MyMemory
// i18n pages.home.misskey.noEngine.useAi: Use AI (OpenRouter), up to {{cap}} a day
// i18n pages.home.misskey.noEngine.settings: Choose a translator
// i18n pages.home.misskey.timeline.home: Home
// i18n pages.home.misskey.timeline.social: Social
// i18n pages.home.misskey.timeline.local: Local
// i18n pages.home.misskey.timeline.global: Global
// i18n pages.home.misskey.timeline.following: Following
// i18n pages.home.misskey.visitor.title: Visiting {{server}}
// i18n pages.home.misskey.visitor.body: You are reading {{server}} without an account. Its public notes, profiles, hashtags and search are open to you; follows stay in this browser and fill Following. Posting, reactions and notifications need an account.
// i18n pages.home.misskey.visitor.another: Visit another server
// i18n pages.home.misskey.visitor.signIn: Sign in with Misskey
// i18n pages.home.misskey.visitor.noFollows: You are not following anyone yet. Open someone's profile from Local or Global and press Follow; their notes then appear here.
// i18n pages.home.warnings.blueskyError.primaryLink: Sign in to Bluesky again
// i18n pages.home.warnings.blueskyError.retry: Retry Bluesky feed
// i18n pages.home.warnings.blueskyError.dialogTitle: Sign in to Bluesky again?
// i18n pages.home.warnings.blueskyError.dialogMessage: Your saved Bluesky session could not be used. Sign in again to restore access to your account. You do not need to log out.
// i18n pages.home.warnings.blueskyError.signInFailed: Could not open Bluesky sign-in. Please try again.
// i18n pages.home.twitterUnloaded.summary.other: {{count}} followed Twitter accounts have nothing saved yet, so they are not in this feed.
// i18n pages.home.twitterUnloaded.loadLink.one: Load it on the Twitter connector ({{count}} request)
// i18n pages.home.twitterUnloaded.loadLink.other: Load them on the Twitter connector ({{count}} requests)
// i18n pages.home.warnings.twitterPaused.message: Paused for a few minutes so it stops retrying. Saved tweets are still shown.
// i18n pages.home.warnings.twitterPaused.retry: Try again now
// i18n pages.home.window.lastDay: the last day
// i18n pages.home.window.lastWeek: the last week
// i18n pages.home.feedSource.query: your home timeline
/** How long the refresh button shows its "nothing new" check. */
const NO_NEW_POSTS_MS = 2500;

/** Older pages Home may fetch to reach the server's read marker before giving up. */
const MARKER_SEEK_PAGES = 5;

@Component({
  selector: 'app-home',
  providers: [HomeSource, ...HOME_PAGING_PROVIDERS],
  imports: [
    MbNotice,
    MisskeyCompose,
    MbField,
    MbControl,
    FormsModule,
    MbNavigation,
    MbNavLink,
    MbToolbar,
    MbToolbarButton,
    ConfirmDialog,
    DiscoveryCard,
    CommandBar,
    MbButton,
    Compose,
    StatusCard,
    Announcements,
    RouterLink,
    LocalCompose,
    FeedAnalytics,
    FeedMembers,
    FeedLanguagePicker,
    ProfileMediaGrid,
    ProfilePhotoView,
    PreviewCardComponent,
    ReaderToolbar,
    PinnedServerFeeds,
    TranslocoPipe,
    SeenInViewport,
  ],
  templateUrl: './home.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './home.css',
})
export class Home implements OnInit, OnDestroy {
  /** post/tweet/florp vocabulary, per the Blue setting. */
  protected words = inject(Terminology).words;

  private transloco = inject(TranslocoService);
  private api = inject(Api);
  protected auth = inject(Auth);
  protected prefs = inject(ClientPrefs);
  private feedLangFilter = inject(FeedLanguageFilter);
  private calm = inject(CalmVerdicts);
  /** The feed reaching its cap is a natural stop for Wellness break reminders. */
  private breaks = inject(BreakReminders);
  private bookmarkPresence = inject(BookmarkPresence);
  private visibility = inject(StatusVisibility);
  private streaming = inject(Streaming);
  private homeTimelineFeed = inject(HomeTimelineFeed);
  private diagnostics = inject(HomeDiagnostics);
  private aggregator = inject(FeedAggregator);
  protected failedFeedSources = computed(() =>
    this.justMyServer.effectiveEnabled() ? [] : this.aggregator.failedSources(),
  );
  private privateFollows = inject(PrivateFollows);
  protected justMyServer = inject(JustMyServer);
  private serverFeed = this.justMyServer.createFeed();

  /**
   * Whether the window actually hid something, so the offer to widen it only
   * appears when there is more to see. A permanent "older posts are hidden"
   * note would be furniture; this is an answer to a question the reader is
   * about to ask when the feed ends sooner than expected.
   */
  protected readonly olderAvailable = computed(
    () =>
      (this.justMyServer.effectiveEnabled()
        ? this.serverFeed.droppedByWindow()
        : this.aggregator.droppedByWindow()) > 0 && this.prefs.homeWindow() !== 'all',
  );

  /** Change how far back Home reaches. Reloads, because the window bounds
   *  what is *fetched* rather than only what is shown. */
  protected setHomeWindow(window: HomeWindow): void {
    if (window === this.prefs.homeWindow()) {
      return;
    }
    this.prefs.setHomeWindow(window);
    this.load(true);
  }

  /** One step wider, from the note under the filter bar. */
  protected widenWindow(): void {
    this.setHomeWindow(this.prefs.homeWindow() === 'today' ? 'week' : 'all');
  }

  /** The current window in words, for the end-of-feed note that names it. */
  protected windowLabel = translatedComputed(() =>
    this.transloco.translate<string>(
      this.prefs.homeWindow() === 'today'
        ? 'pages.home.window.lastDay'
        : 'pages.home.window.lastWeek',
    ),
  );
  private registry = inject(ProviderRegistry);
  protected blueskyFeedErrors = computed(
    () =>
      this.registry
        .linked()
        .find((provider) => provider.id === 'bluesky')
        ?.errors() ?? [],
  );
  protected blueskyFeedFailed = computed(() =>
    this.registry
      .linked()
      .some((provider) => provider.id === 'bluesky' && provider.errors().length > 0),
  );
  /**
   * Bluesky failed because the session is gone (signed out, refresh refused).
   * Retrying cannot help then, so the warning offers signing in again instead
   * of a "Try again" that quietly fails the same way.
   */
  protected blueskySignInRequired = computed(
    () => this.blueskyFeedFailed() && this.bskyProvider.authenticationFailed(),
  );
  /**
   * Sources for the feed-end "Try again". Bluesky is left out while its own
   * warning (with the right action) is on screen: two retry buttons for one
   * failure, neither of which could fix a sign-out, was the old experience.
   */
  protected feedEndFailedSources = computed(() =>
    this.failedFeedSources().filter(
      (source) => !(source === 'bluesky' && this.blueskyFeedFailed()),
    ),
  );
  private misskeyProvider = inject(MisskeyProvider);
  /** Home, Social, Local, Global (Following, Local, Global for the visitor). */
  protected readonly misskeyTimelines = computed(() =>
    misskeyTimelinesFor(this.auth.activeMisskeyKey()),
  );
  private readonly visitorFollows = inject(MisskeyVisitorFollows);
  /** The visitor's Following timeline has no one to read yet. */
  protected readonly visitorFollowsNobody = computed(
    () =>
      this.auth.isMisskeyVisitor &&
      this.misskeyTimeline() === 'following' &&
      this.visitorFollows.count() === 0,
  );
  protected readonly misskeyTimeline = this.misskeyProvider.timeline;
  protected misskeyFeedErrors = computed(() =>
    this.auth.isMisskeyPrimary ? this.misskeyProvider.errors() : [],
  );
  protected readonly misskeySignInRequired = this.misskeyProvider.authenticationFailed;

  /**
   * A one-time offer, per Misskey account, to translate as you scroll.
   *
   * Automatic translation is off by default for everyone, and stays so; but a
   * reader who signed in to a Japanese server most likely cannot read most of
   * Home. Asked once, never again whichever answer: the choice lives in
   * Settings → Languages afterwards.
   */
  private readonly misskeyOfferAnswered = signal(readFlag(MK_TRANSLATE_OFFER_KEY));
  protected readonly showMisskeyTranslateOffer = computed(
    () =>
      this.auth.isMisskeyPrimary &&
      !this.misskeyOfferAnswered() &&
      (this.prefs.autoTranslateMode() === 'off' || !this.prefs.translateAllForeign()),
  );

  private readonly translationRouter = inject(TranslationRouter);
  private readonly translationConnectors = inject(TranslationConnectors);
  /**
   * Automatic translation is on for a Misskey account, but no engine may run
   * without a click: the server has no translator (misskey.design, for one),
   * MyMemory and Apertium are off, and the browser model is not downloaded.
   * Automatic mode fails silently by design, so say it here instead.
   */
  protected readonly noAutomaticEngine = signal(false);
  protected readonly misskeyHost = computed(() => {
    const server = misskeyIdentity(this.auth.activeMisskeyKey())?.profile.server;
    return server ? new URL(server).host : '';
  });
  private readonly checkAutomaticEngine = effect(() => {
    const on = this.auth.isMisskeyPrimary && this.prefs.autoTranslateMode() !== 'off';
    // Dependencies: switching any engine on re-asks.
    this.translationConnectors.myMemoryEnabled();
    this.translationConnectors.apertiumEnabled();
    this.prefs.browserTranslator();
    this.prefs.autoTranslateUsesAi();
    if (!on) {
      this.noAutomaticEngine.set(false);
      return;
    }
    // The visitor cannot use the server's translator (it needs an account).
    const server = this.auth.isMisskeyVisitor
      ? null
      : (misskeyIdentity(this.auth.activeMisskeyKey())?.profile.server ?? null);
    // Japanese is the case this exists for; most Misskey servers are Japanese.
    void this.translationRouter
      .automaticEngineAvailable('ja', server)
      .then((ok) => this.noAutomaticEngine.set(!ok));
  });

  protected turnOnMyMemory(): void {
    this.translationConnectors.setMyMemoryEnabled(true);
  }

  private readonly aiBudget = inject(AiBudget);
  /** OpenRouter is connected but not allowed for automatic translation yet. */
  protected readonly canOfferAutoAi = computed(
    () => this.translationRouter.aiConnected() && !this.prefs.autoTranslateUsesAi(),
  );
  protected readonly aiCapLabel = computed(() => formatUsd(this.aiBudget.capUsd()));

  /** Let automatic translation use AI, under the daily dollar cap. */
  protected useAiForAutomatic(): void {
    this.prefs.setAutoTranslateUsesAi(true);
  }

  protected answerMisskeyTranslateOffer(accept: boolean): void {
    if (accept) {
      this.prefs.setAutoTranslateMode('view');
      this.prefs.setTranslateAllForeign(true);
      // With OpenRouter connected, automatic translation may use it, under the
      // daily dollar cap (owner decision 2026-11-09: automatic, under a cap).
      if (this.translationRouter.aiConnected()) this.prefs.setAutoTranslateUsesAi(true);
    }
    writeFlag(MK_TRANSLATE_OFFER_KEY);
    this.misskeyOfferAnswered.set(true);
  }

  protected setMisskeyTimeline(timeline: MkHomeTimeline): void {
    if (timeline === this.misskeyTimeline()) return;
    this.misskeyProvider.setTimeline(timeline);
    this.load(true);
  }
  private bsky = inject(BlueskySession);
  private bskyProvider = inject(BlueskyProvider);
  protected showBlueskyReauth = signal(false);
  protected blueskyReauthWorking = signal(false);
  protected blueskyReauthError = signal(false);
  private blueskyReauthPrompted = false;
  /**
   * Ask once per page load, for a linked Bluesky as well as a Bluesky sign-in.
   * The inline warning sits below the feed, where a reader who is not
   * scrolling never sees it.
   */
  private blueskyReauthPrompt = effect(() => {
    if (
      this.bskyProvider.authenticationFailed() &&
      this.bsky.linked() &&
      !this.blueskyReauthPrompted
    ) {
      this.blueskyReauthPrompted = true;
      this.showBlueskyReauth.set(true);
    }
  });

  protected async reauthenticateBluesky(): Promise<void> {
    if (this.blueskyReauthWorking()) return;
    this.showBlueskyReauth.set(false);
    this.blueskyReauthError.set(false);
    const session = this.bsky.session();
    if (!session) {
      await this.router.navigate(['/login/bluesky'], { queryParams: { add: 1 } });
      return;
    }
    this.blueskyReauthWorking.set(true);
    try {
      // An OAuth identity re-authorises as itself. A linked Bluesky (or a
      // retired app-password one) is linked again for the same account, and the
      // callback brings the reader back here.
      if (this.auth.isBlueskyPrimary && session.authMethod === 'oauth') {
        await this.bsky.beginOAuthIdentity(session.did, true);
      } else {
        if (!this.auth.isBlueskyPrimary) stashConnectorReturn(this.router.url.split(/[?#]/)[0]);
        await this.bsky.upgradeToOAuth();
      }
    } catch (error: unknown) {
      this.blueskyReauthWorking.set(false);
      this.blueskyReauthError.set(true);
      this.diagnostics.error('bluesky:reauth-start-error', error);
    }
  }
  private bskyApi = inject(BlueskyApi);
  private server = inject(Server);
  private anonymousCorpus = inject(AnonymousFeedCorpus);
  private anonymousBookmarks = inject(AnonymousBookmarks);
  protected anonymousProvider = inject(AnonymousMastodonProvider);
  protected twitterProvider = inject(TwitterProvider);
  private anonymousHomeCache = inject(AnonymousHomeFeedCache);
  protected anonymousFollows = inject(AnonymousFollows);
  private anonymousLists = inject(AnonymousLists);
  private anonymousTags = inject(AnonymousTags);
  protected eliza = inject(ElizaService);
  protected localPosts = inject(LocalPostStore);
  private route = inject(ActivatedRoute);
  /**
   * `/videos/fedi`: this timeline held in its Video view. The view toggles and
   * the saved Home default are hidden there, and neither is applied — the
   * route *is* the choice of view. See spec/top_level_menu.md, Sprint 2.
   */
  protected readonly videoOnly = this.route.snapshot.data['videoOnly'] === true;
  private drafts = inject(Drafts).forCurrentAccount();
  private router = inject(Router);
  private homeNavigationSub?: Subscription;
  // i18n pages.home.noNewPosts: No newer posts since your last refresh.
  protected noNewPosts = signal(false);
  private noNewPostsTimer?: ReturnType<typeof setTimeout>;
  private refreshBaseline: Set<string> | null = null;
  private flags = inject(FeatureFlags);
  protected readonly twitterSetupProblem = computed(() =>
    this.flags.enabled('connector-twitter') && this.prefs.isProviderVisible('twitter')
      ? this.twitterProvider.setupProblem()
      : null,
  );

  /** A draft opened from /drafts (?draft=<id>), handed to the composer. */
  protected openedDraft = toSignal(
    this.route.queryParamMap.pipe(
      map((params) => {
        const id = params.get('draft');
        return id ? this.drafts.get(id) : undefined;
      }),
    ),
    { initialValue: undefined },
  );

  /**
   * Whether this page was opened to finish a specific draft.
   *
   * Under thoughtful posting, Home normally shows a Write button instead of a
   * composer — but "Edit for post" routes *here* to do the publishing, and a
   * cycle whose final step is hidden is not a cycle. Arriving with a draft or a
   * pending handoff therefore un-gates the composer: the deliberation already
   * happened, in the gap between saving it and coming back.
   *
   * Latched at construction rather than computed live, because the composer
   * drains the handoff as it seeds — a live read would swap the composer back
   * out from under the user mid-edit.
   */
  protected readonly fromDraft = signal(this.drafts.hasHandoff());

  /**
   * Whether the mini composer is showing right now.
   *
   * Seeded from {@link ClientPrefs.autoShowMiniComposer} and *not* written back
   * to it: clicking "Quick post" opens the box for this visit only. The friction
   * being added is one click per visit, which is small enough to never block a
   * thought and large enough that the box is no longer the thing you land on.
   */
  protected readonly miniComposerOpen = signal(this.prefs.autoShowMiniComposer());

  /**
   * Whether Home offers the mini composer at all.
   *
   * Thoughtful posting wins outright: its whole claim is that nothing publishes
   * straight from a text box, and a button that opens one contradicts that even
   * when the box itself is gated. Under it Home offers only Write.
   */
  protected readonly offersMiniComposer = computed(() => !this.prefs.thoughtfulPosting());

  /**
   * Whether to offer writing at the top of Home at all.
   *
   * Not for an anonymous reader. "Quick post" names an action with no
   * destination — there is no account and nowhere for a post to go — and the
   * target actually waiting behind the composer for them is a pastebin
   * (`compose.ts`, `isAnonymous && featureFlags.enabled('pastebin')`), which is
   * a surprising answer to a button that looked like "post to my followers".
   *
   * Writing while anonymous is real and stays: it means notes to yourself and
   * drafts, and it belongs on the Write screen where the framing can say so.
   * What it does not belong at is the top of a feed, wearing the words used for
   * publishing. The sign-in invitation on the cards below is the honest offer
   * here; a second composer would just be the same over-promise again.
   */
  // A Misskey account writes with its own composer (below), not this one:
  // the shared composer's targets are Mastodon and Bluesky.
  protected readonly offersWriting = computed(
    () => !this.auth.isAnonymous && !this.auth.isMisskeyPrimary,
  );

  /** The Misskey composer: a Misskey account whose token may write. */
  protected readonly offersMisskeyWriting = computed(
    () => this.auth.isMisskeyPrimary && misskeyIdentityCanWrite(this.auth.activeMisskeyKey()),
  );
  /** A Misskey token from the read-only M1 sign-in: ask for write once. */
  protected readonly misskeyNeedsApproval = computed(
    () =>
      this.auth.isMisskeyPrimary &&
      !this.auth.isMisskeyVisitor &&
      !misskeyIdentityCanWrite(this.auth.activeMisskeyKey()),
  );
  private readonly misskeyAuth = inject(MisskeyAuth);

  protected approveMisskeyWriting(): void {
    const server = misskeyIdentity(this.auth.activeMisskeyKey())?.profile.server;
    if (server) location.assign(this.misskeyAuth.begin(server, false));
  }

  /** The full writing workspace is behind a flag; without it, Write goes to /drafts. */
  protected readonly hasWritePage = computed(() => this.flags.enabled('write'));

  protected statuses = signal<Status[]>([]);

  // ---- Server read position (parity item 7) --------------------------------
  //
  // Mastodon's home marker follows the reader across devices. On a fresh Home
  // the page goes there automatically (owner decision: no prompt, no button),
  // marks it with a "Last read on {date}" divider, and leaves newer posts above
  // to scroll up to. Local scroll restoration (ReadingHistory) still wins for a
  // retained view: it never re-runs ngOnInit, so it never reaches this code.

  private readMarkers = inject(ReadMarkers);
  private injector = inject(Injector);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** The post the "Last read on" divider sits above. */
  protected lastReadDividerId = signal<string | null>(null);
  protected lastReadLabel = signal('');
  /** Viewport tracking starts once the jump is settled, so the jump never counts as reading. */
  protected markerTracking = signal(false);
  private markerTarget: { id: string; at: string; pages: number } | null = null;
  private markerResolved = false;

  /** Ask the server where the reader left off, once per fresh Home. */
  private async resumeFromMarker(): Promise<void> {
    if (this.markerResolved) return;
    this.markerResolved = true;
    if (
      !this.readMarkers.available ||
      this.auth.isForeignPrimary ||
      this.homeSource.settings.value().mode !== 'friends' ||
      this.view() !== 'feed'
    ) {
      this.markerTracking.set(true);
      return;
    }
    const local = this.readMarkers.localHome();
    const marker = (await this.readMarkers.refresh())?.home;
    // Only a server position newer than this device's own is worth a jump.
    if (!marker?.last_read_id || (local && compareMastodonIds(marker.last_read_id, local) <= 0)) {
      this.markerTracking.set(true);
      return;
    }
    this.markerTarget = { id: marker.last_read_id, at: marker.updated_at, pages: 0 };
    this.seekMarker();
  }

  /** Re-check for the marked post whenever a page lands. */
  private readonly markerSeek = effect(() => {
    this.statuses();
    if (this.loading() || this.autoLoading()) return;
    untracked(() => this.seekMarker());
  });

  /**
   * Find the marked post, paging older (a few pages at most) until it shows up
   * or the feed is already older than it. If it cannot be shown (deleted, too
   * old, filtered) Home quietly behaves as it always did.
   */
  private seekMarker(): void {
    const target = this.markerTarget;
    if (!target || this.loading() || this.autoLoading()) return;
    const index = this.visible().findIndex((status) => status.id === target.id);
    if (index >= 0) {
      this.markerTarget = null;
      if (index > 0) this.showLastRead(target);
      this.markerTracking.set(true);
      return;
    }
    const held = this.statuses().some((status) => status.id === target.id);
    const oldest = this.statuses()
      .filter((status) => !status.provider || status.provider === 'mastodon')
      .at(-1)?.id;
    if (
      !held &&
      oldest &&
      compareMastodonIds(oldest, target.id) > 0 &&
      target.pages < MARKER_SEEK_PAGES &&
      this.statuses().length < this.prefs.feedMax() &&
      this.canLoadMore()
    ) {
      target.pages++;
      this.loadMore();
      if (this.autoLoading()) return;
    }
    this.markerTarget = null;
    this.markerTracking.set(true);
  }

  private showLastRead(target: { id: string; at: string }): void {
    const when = Date.parse(target.at);
    const date = Number.isFinite(when)
      ? new Date(when).toLocaleString(this.transloco.getActiveLang() || undefined, {
          dateStyle: 'medium',
          timeStyle: 'short',
        })
      : '';
    this.lastReadLabel.set(this.transloco.translate<string>('pages.home.lastRead', { date }));
    this.lastReadDividerId.set(target.id);
    afterNextRender(
      () => {
        this.host.nativeElement
          .querySelector<HTMLElement>('.last-read-divider')
          ?.scrollIntoView?.({ block: 'start' });
      },
      { injector: this.injector },
    );
  }

  /** A post passed through the viewport: the server marker may move forward. */
  protected onSeen(status: Status): void {
    if (!this.markerTracking()) return;
    if (status.provider && status.provider !== 'mastodon') return;
    this.readMarkers.noteHomeSeen(status.id);
  }

  private syntheticAnchors = new Map<string, { kind: 'before' | 'after'; key: string }>();
  protected loading = signal(true);
  protected live = signal(false);
  /** Home timeline presentation filters, matching the profile-feed controls. */
  protected homeSession = inject(HomeSession);
  protected homeSource = inject(HomeSource);
  protected showBoosts = this.homeSession.boosts;
  protected showReplies = this.homeSession.replies;
  /** True while auto-loading pages to reach the configured minimum feed size. */
  protected autoLoading = signal(false);

  /**
   * When the feed hit the user's maximum, the wall-clock time it happened.
   * A plain signal (not persisted) so it naturally clears on page reload;
   * the 60-minute cooldown lifts it sooner. Null means "cap not hit".
   */
  private maxHitAt = signal<number | null>(null);
  /**
   * Bookmarks the reader has pulled in, a page at a time, from the button at the
   * end of the feed.
   *
   * This replaces the old "bookmark tail", which appended 40 bookmarks
   * automatically when the feed cap hit. The boss never saw it fire:
   *
   * > "I have never seen the bookmark tail. However it is currently implemented,
   * > it is ineffective."
   *
   * It required the cap *and* the cooldown *and* a non-empty bookmark list to
   * coincide, so it was invisible in normal use and a surprise when it was not.
   * Now it is a button: pressed on purpose, paged like the feed, and never
   * appearing on its own.
   */
  protected bookmarkReview = signal<Status[]>([]);
  /**
   * The review minus bookmarks whose card would render nothing. Each one carries
   * a "🔖 From your bookmarks" label of its own, so a self-suppressing card would
   * strand the label over empty space — see {@link StatusVisibility}.
   */
  protected visibleBookmarkReview = computed(() =>
    this.bookmarkReview().filter((s) => !this.visibility.rendersNothing(s)),
  );
  /** True while a bookmark page is in flight, so the button can say so. */
  protected loadingBookmarks = signal(false);
  /** No more bookmarks to append: the last page came back short. */
  protected bookmarksExhausted = signal(false);
  /** Where the next page of bookmarks starts (the `Link` header's max_id). */
  private bookmarkCursor: string | null = null;
  /** Ticks so `capActive` re-evaluates the cooldown without a user action. */
  private now = signal(Date.now());
  private clock: ReturnType<typeof setInterval> | null = null;

  /** The loaded feed minus providers hidden via the command-bar chips, with
   *  Eliza's timeline folded in when she's followed and the viewer's own local
   *  practice posts (plus Eliza's replies) always folded in. All synthetic posts
   *  bypass the provider chips — they're explicit, local, and opt-in. */
  protected visible = computed(() => {
    const serverOnly = this.justMyServer.effectiveEnabled();
    const feed = serverOnly
      ? this.statuses()
      : this.statuses().filter((s) =>
          this.prefs.isProviderVisible(
            s.privateFollow && s.provider === 'anonymous-mastodon'
              ? 'mastodon'
              : (s.provider ?? 'mastodon'),
          ),
        );
    if (serverOnly || this.homeSource.settings.value().mode !== 'friends')
      return this.applyTimelineFilters(feed);
    const injected: Status[] = [...this.localPosts.posts()];
    if (this.eliza.following()) {
      injected.push(...this.eliza.timeline(this.now()));
    }
    if (!injected.length) return this.applyTimelineFilters(feed);
    // Drop any real feed item colliding with an injected synthetic id.
    const injectedIds = new Set(injected.map((s) => s.id));
    const base = feed.filter((s) => !injectedIds.has(s.id) && !isElizaId(s.id));
    // Insert practice posts without re-sorting the loaded pages. A global sort
    // here would undo Load more's stable append policy whenever Eliza or a
    // local post is present, stranding an archival source at the bottom again.
    return this.applyTimelineFilters(this.insertSynthetic(base, injected));
  });

  /** Keep a practice post's place between held rows when another page appends. */
  private insertSynthetic(base: Status[], injected: Status[]): Status[] {
    const ordered = injected.sort(byNewestFirst);
    if (!base.length) return ordered;
    const key = (s: Status) => `${s.provider ?? 'mastodon'}:${s.id}`;
    const baseKeys = new Set(base.map(key));
    const activeIds = new Set(ordered.map((s) => s.id));
    for (const id of this.syntheticAnchors.keys()) {
      if (!activeIds.has(id)) this.syntheticAnchors.delete(id);
    }
    const before = new Map<string, Status[]>();
    const after = new Map<string, Status[]>();
    for (const post of ordered) {
      let anchor = this.syntheticAnchors.get(post.id);
      if (!anchor || !baseKeys.has(anchor.key)) {
        const next =
          statusTime(post) === null ? base[0] : base.find((s) => byNewestFirst(post, s) < 0);
        anchor = next
          ? { kind: 'before', key: key(next) }
          : { kind: 'after', key: key(base[base.length - 1]) };
        if (!this.loading()) this.syntheticAnchors.set(post.id, anchor);
      }
      const buckets = anchor.kind === 'before' ? before : after;
      const bucket = buckets.get(anchor.key) ?? [];
      bucket.push(post);
      buckets.set(anchor.key, bucket);
    }
    return base.flatMap((post) => [
      ...(before.get(key(post)) ?? []),
      post,
      ...(after.get(key(post)) ?? []),
    ]);
  }

  /** Which view the command bar's Members/Analytics toggles have selected. */
  protected view = signal<FeedView>('feed');
  protected homeDefaults = inject(HomeDefaults);
  protected homeTextFocus = signal(false);
  protected myTags = signal(false);
  protected myTagsLoading = signal(false);
  protected myTagsError = signal(false);
  private serverTagNames = signal<string[]>([]);
  private myTagsGeneration = 0;
  protected followedTagNames = computed(() =>
    (this.auth.isAnonymous || this.auth.isForeignPrimary
      ? this.anonymousTags.tags()
      : this.serverTagNames()
    )
      .map((name) => normalizeHashtag(name)?.toLocaleLowerCase())
      .filter((name): name is string => !!name),
  );
  private followedTagSet = computed(() => new Set(this.followedTagNames()));

  protected async setMyTags(enabled: boolean): Promise<void> {
    if (enabled) this.setView('feed');
    const generation = ++this.myTagsGeneration;
    this.myTags.set(enabled);
    this.saveHomeVisit();
    this.myTagsError.set(false);
    this.myTagsLoading.set(false);
    this.serverTagNames.set([]);
    if (!enabled || this.auth.isAnonymous || this.auth.isForeignPrimary) return;
    this.myTagsLoading.set(true);
    const scope = accountScopeSuffix();
    const names: string[] = [];
    const seen = new Set<string>();
    let cursor: string | undefined;
    try {
      do {
        const page = await firstValueFrom(this.api.followedTagsPage(cursor));
        if (generation !== this.myTagsGeneration || scope !== accountScopeSuffix()) return;
        names.push(...page.tags.map((tag) => tag.name));
        cursor = page.nextMaxId ?? undefined;
        if (cursor && seen.has(cursor)) throw new Error('Repeated followed-tag cursor');
        if (cursor) seen.add(cursor);
      } while (cursor);
      this.serverTagNames.set(names);
    } catch {
      if (generation === this.myTagsGeneration && scope === accountScopeSuffix())
        this.myTagsError.set(true);
    } finally {
      if (generation === this.myTagsGeneration) this.myTagsLoading.set(false);
    }
  }

  protected videos = computed(() => this.visible().filter(isVideoStatus));

  /** Extra pages fetched for the Video view since it was last opened or refreshed. */
  private videoFillPages = 0;

  /**
   * Fill the Video view: whenever it is showing, idle, short of
   * {@link VIDEO_TARGET} and the feed has more, fetch one more page. Each page
   * that lands re-runs this, up to {@link VIDEO_FILL_PAGES} pages. An effect
   * rather than a call from `setView`, so `/videos/fedi` (which opens in this
   * view before the first page has arrived) fills the same way.
   */
  private readonly fillVideos = effect(() => {
    if (this.holdReadingUpdates()) return;
    if (this.view() !== 'video' || this.loading() || this.autoLoading()) return;
    if (this.videos().length >= VIDEO_TARGET || this.videoFillPages >= VIDEO_FILL_PAGES) return;
    if (!this.feedHasMore() || this.capActive()) return;
    if (this.statuses().length >= this.prefs.feedMax()) return;
    untracked(() => this.fetchVideoPage());
  });

  private fetchVideoPage(): void {
    this.videoFillPages++;
    this.autoLoading.set(true);
    const before = this.statuses().length;
    this.pageSub = this.nextFeedPage().subscribe({
      next: (more) => {
        this.mergeStatuses(more);
        this.diagnostics.info('video:autoload-page', {
          page: this.videoFillPages,
          received: more.length,
          videos: this.videos().length,
        });
        this.publishMastodon(more);
        this.cacheAnonymousHome();
        // Nothing new arrived: paging further would just repeat the request.
        if (this.statuses().length <= before) this.videoFillPages = VIDEO_FILL_PAGES;
        this.autoLoading.set(false);
      },
      error: (error: unknown) => {
        this.diagnostics.error('video:autoload-error', error);
        this.videoFillPages = VIDEO_FILL_PAGES;
        this.autoLoading.set(false);
      },
    });
  }
  private homeScope = '';
  private readonly homeDefaultEffect = effect(() => {
    const scope = this.homeDefaults.scope();
    if (!this.initialized || this.homeScope === scope) return;
    this.homeScope = scope;
    void this.setMyTags(false);
    if (this.videoOnly) this.setView('video');
    else this.applyHomeDefault(this.homeDefaults.value());
  });

  protected setHomeDefault(raw: string): void {
    const value = asHomeDefault(raw);
    if (!value) return;
    this.homeDefaults.set(value);
    this.applyHomeDefault(value);
  }

  private applyHomeDefault(value: HomeDefault | null): void {
    void this.setMyTags(value === 'tags');
    this.homeTextFocus.set(value === 'text');
    this.setView(value === 'media' || value === 'video' || value === 'articles' ? value : 'feed');
  }

  protected setHomeTextFocus(value: boolean): void {
    this.setView('feed');
    this.homeTextFocus.set(value);
    this.saveHomeVisit();
  }

  private saveHomeVisit(): void {
    if (location.pathname !== '/home') return;
    history.replaceState(
      {
        ...history.state,
        homePresentation: {
          scope: this.homeDefaults.scope(),
          view: this.view(),
          text: this.homeTextFocus(),
          tags: this.myTags(),
        },
      },
      '',
    );
  }

  /** The loaded feed rendered with the same media extraction as profile Media. */
  protected mediaItems = computed(() =>
    buildMediaItems(this.visible().map((status) => status.reblog ?? status)),
  );

  /** Link previews from the loaded feed — Home's counterpart to Algo's link view. */
  protected articles = computed(() =>
    this.visible().flatMap((status) => {
      const original = status.reblog ?? status;
      return original.card?.url ? [{ status: original, card: original.card }] : [];
    }),
  );

  /** Media viewer state is visit-local; Home views are toggles, not routes. */
  protected openPhoto = signal<string | null>(null);

  protected setView(view: FeedView): void {
    if (view === 'media' || view === 'video' || view === 'articles') {
      void this.setMyTags(false);
    }
    if (view === 'media' || view === 'video') {
      this.prefs.setFeedReader(false);
      this.homeTextFocus.set(false);
    }
    // Each trip to the Video view gets a fresh paging budget.
    if (view === 'video' && this.view() !== 'video') this.videoFillPages = 0;
    this.view.set(view);
    this.saveHomeVisit();
    if (view !== 'media') {
      this.openPhoto.set(null);
    }
    if (view === 'articles') {
      this.fillArticles();
    }
  }

  protected openPhotoItem(item: ProfileMediaItem): void {
    this.openPhoto.set(item.key);
  }

  protected navigatePhoto(item: ProfileMediaItem): void {
    this.openPhoto.set(item.key);
  }

  /**
   * Home as a feed source. It is the most synthetic feed in the client — a
   * server timeline merged with foreign providers, local practice posts and
   * Eliza, filtered by the command-bar chips, with loaded rows kept in place. No `max_id`
   * reproduces that, so Members and Analytics work off exactly what's on
   * screen: {@link visible}. "Load more" widens them for free.
   */
  protected feedSource = translatedComputed<FeedSource>(() => ({
    type: 'home',
    query: this.transloco.translate<string>('pages.home.feedSource.query'),
    posts: this.visible(),
  }));

  protected toggleBoosts(): void {
    this.showBoosts.update((show) => !show);
  }

  protected toggleReplies(): void {
    this.showReplies.update((show) => !show);
  }

  /**
   * How many fetched posts the Boosts/Replies chips are holding back right now.
   * Only these two: Calm and the language filter are deliberate content choices
   * with their own homes, and offering to undo them from the end of the feed
   * would be a different (and pushier) offer than "you have unread posts".
   */
  protected hiddenByFilters = computed(() => {
    const origin = this.homeSession.origin();
    if (this.showBoosts() && this.showReplies() && origin === 'all') {
      return 0;
    }
    // Counted against the two chips alone, and only for posts the *other*
    // filters would have shown: offering to reveal N posts that Calm or the
    // language filter would still hide would be a promise the click can't keep.
    return this.statuses().filter((status) => {
      const hiddenByChip =
        (!this.showBoosts() && status.reblog !== null) ||
        (!this.showReplies() && status.in_reply_to_id !== null) ||
        !passesHomeOrigin(status, origin);
      if (!hiddenByChip) {
        return false;
      }
      return (
        !(this.homeSession.calm() && this.calm.hidden(status)) &&
        this.feedLangFilter.shouldShow(status)
      );
    }).length;
  });

  /**
   * How many fetched posts Calm mode is holding back right now.
   *
   * Counted for the same reason {@link hiddenByFilters} is counted, and it was
   * the conspicuous omission: Calm can empty a feed silently, and the reader is
   * left concluding their follows went quiet. The boss hit exactly this — "maybe
   * too much got filtered out by calm (that happened to me today)".
   *
   * Measured against posts the *other* filters would have shown, so the number
   * is what turning Calm off would actually reveal rather than a headline the
   * click cannot deliver on.
   */
  protected hiddenByCalm = computed(() => {
    if (!this.homeSession.calm()) {
      return 0;
    }
    return this.statuses().filter((status) => {
      if (!this.calm.hidden(status)) {
        return false;
      }
      return (
        (this.showBoosts() || status.reblog === null) &&
        (this.showReplies() || status.in_reply_to_id === null) &&
        passesHomeOrigin(status, this.homeSession.origin()) &&
        this.feedLangFilter.shouldShow(status)
      );
    }).length;
  });

  /**
   * How many fetched posts the language filter is holding back right now.
   *
   * The other silent shortener. A reader who set a language filter months ago
   * and follows people who post in a second language sees a feed that ends
   * early for no stated reason.
   */
  protected hiddenByLanguage = computed(() => {
    return this.statuses().filter((status) => {
      if (this.feedLangFilter.shouldShow(status)) {
        return false;
      }
      return (
        (this.showBoosts() || status.reblog === null) &&
        (this.showReplies() || status.in_reply_to_id === null) &&
        passesHomeOrigin(status, this.homeSession.origin()) &&
        !(this.homeSession.calm() && this.calm.hidden(status))
      );
    }).length;
  });

  /**
   * Posts were fetched, and every one of them is filtered out of view.
   *
   * Distinct from an empty feed, and the distinction is the whole point: an
   * empty feed means nobody posted, this means the reader cannot see what did.
   * Rendering "you're not following anyone" over this state blamed follows for
   * a filter's work.
   */
  protected allHiddenByFilters = computed(
    () => this.statuses().length > 0 && this.visible().length === 0,
  );

  /** Stop hiding calm-filtered posts, from the end-of-feed note. */
  protected showCalmHidden(): void {
    this.homeSession.calm.set(false);
  }

  /** Turn both chips back on (and show every server) from the end-of-feed prompt, in one click. */
  protected showEverything(): void {
    this.showBoosts.set(true);
    this.showReplies.set(true);
    this.homeSession.origin.set('all');
  }

  /** Only a signed-in Mastodon Home has a "this server" to compare against. */
  protected readonly offersOrigin = computed(() => this.auth.kind() === 'mastodon');

  protected setOrigin(origin: HomeOrigin): void {
    this.homeSession.origin.set(origin);
  }

  protected imagesHidden(): boolean {
    return !this.prefs.showImages() || this.prefs.feedReader();
  }

  /** Reveal images in one click even when Reader mode is what hid them. */
  protected toggleImages(): void {
    if (this.imagesHidden()) {
      this.prefs.setShowImages(true);
      if (this.prefs.feedReader()) this.prefs.setFeedReader(false);
      return;
    }
    this.prefs.setShowImages(false);
  }

  /**
   * The chip/Calm/language filters, applied to a feed.
   *
   * Calm goes through {@link CalmVerdicts} rather than calling `isCalmHidden`
   * directly: its predicate reads engagement counts, so liking a post used to
   * be able to move it in or out of the feed — and everything below it with it.
   */
  private applyTimelineFilters(statuses: Status[]): Status[] {
    return statuses.filter(
      (status) =>
        (!this.myTags() ||
          statusHashtags(status).some(
            (tag) =>
              this.followedTagSet().has(tag.toLocaleLowerCase()) ||
              this.homeSource.tags().some((t) => t.toLocaleLowerCase() === tag.toLocaleLowerCase()),
          )) &&
        (this.showBoosts() || status.reblog === null) &&
        (this.showReplies() || status.in_reply_to_id === null) &&
        passesHomeOrigin(status, this.homeSession.origin()) &&
        !(this.homeSession.calm() && this.calm.hidden(status)) &&
        this.feedLangFilter.shouldShow(status),
    );
  }

  /**
   * True while the max-feed cap is in force (hit, and within the cooldown).
   *
   * The reading break is a health guard rather than a technical limit, so it is
   * overridable — but only from Settings, never from a button at the end of the
   * feed. Relabelling "Load more" as "you should take a break, load more?" is
   * not friction; walking to Settings is. See `ClientPrefs.ignoreFeedCooldown`.
   */
  protected capActive = computed(() => {
    if (this.prefs.ignoreFeedCooldown()) {
      return false;
    }
    const hit = this.maxHitAt();
    return hit !== null && this.now() - hit < FEED_MAX_COOLDOWN_MS;
  });

  /** Roughly how many minutes remain on the cap, for the message. */
  protected capMinutesLeft = computed(() => {
    const hit = this.maxHitAt();
    if (hit === null) {
      return 0;
    }
    return Math.max(1, Math.ceil((FEED_MAX_COOLDOWN_MS - (this.now() - hit)) / 60000));
  });

  /** Show "Load more" only when there's more AND we're not capped/auto-loading. */
  protected canLoadMore = computed(
    () => this.feedHasMore() && !this.capActive() && !this.autoLoading(),
  );

  /** Capture the settled state, including the actual stop and filter counts. */
  private readonly reportFeedState = effect(() => {
    if (!this.readingActive()) return;
    if (this.loading() || this.autoLoading()) return;
    const serverOnly = this.justMyServer.effectiveEnabled();
    const sources = serverOnly ? [] : this.aggregator.sourceStates();
    const failedSources = serverOnly ? [] : this.failedFeedSources();
    const hasMore = this.feedHasMore();
    const bounds = {
      hiddenByCalm: this.hiddenByCalm(),
      hiddenByLanguage: this.hiddenByLanguage(),
      hiddenByChips: this.hiddenByFilters(),
      droppedByWindow: serverOnly
        ? this.serverFeed.droppedByWindow()
        : this.aggregator.droppedByWindow(),
      windowLabel: this.prefs.homeWindow() === 'all' ? null : this.windowLabel(),
      cooldownActive: this.capActive(),
      cooldownMinutes: this.capMinutesLeft(),
      exhausted: !hasMore && !failedSources.length,
      failedSources,
      shown: this.visible().length,
    };
    this.homeTimelineFeed.snapshot.set({
      scope: accountScopeSuffix(),
      at: Date.now(),
      posts: this.statuses(),
      bounds,
      sources,
    });
    this.diagnostics.info('feed:state', {
      stored: this.statuses().length,
      feedMin: this.prefs.feedMin(),
      feedMax: this.prefs.feedMax(),
      hasMore,
      serverOnly,
      sources,
      ...bounds,
    });
  });

  /** A persisted on-state waits for list discovery instead of flashing the normal feed. */
  protected waitingForServerList = computed(
    () =>
      this.homeSource.settings.value().mode === 'friends' &&
      this.auth.isAuthenticated &&
      this.justMyServer.enabled() &&
      !this.justMyServer.ready(),
  );

  private nudgeDismissed = signal(localStorage.getItem(NUDGE_DISMISSED_KEY) === 'true');

  protected followingCount = computed(() => this.auth.account()?.following_count ?? 0);

  /**
   * Also excludes Bluesky-primary, not just Anonymous: the count behind this
   * nudge is `account().following_count`, a *Mastodon* figure. The Bluesky
   * identity adapter zeroes its counts on purpose (it does not invent numbers it
   * has not fetched), so a Bluesky-primary account following hundreds of people
   * would be told it follows nobody — and pointed at a Mastodon follow importer
   * it cannot use.
   */
  protected showFollowNudge = computed(
    () =>
      !this.nudgeDismissed() &&
      !this.auth.isAnonymous &&
      !this.auth.isForeignPrimary &&
      this.auth.account() !== null &&
      this.followingCount() < FOLLOW_NUDGE_THRESHOLD,
  );

  dismissNudge(): void {
    localStorage.setItem(NUDGE_DISMISSED_KEY, 'true');
    this.nudgeDismissed.set(true);
  }

  private liveSub: Subscription | null = null;
  private misskeyStreaming = inject(MisskeyStreaming);
  /** The Misskey timeline the live stream is open on, or null. */
  private liveMisskeyTimeline: MkHomeTimeline | null = null;
  private pageSub: Subscription | null = null;
  private bookmarkSub: Subscription | null = null;
  private anonymousCacheGeneration = 0;
  private initialized = false;
  private lastHomeSource: 'normal' | 'waiting' | 'server' = 'normal';
  /** The follow/tag set the currently rendered feed was built from. */
  private lastAnonymousSourceKey: string | null = null;

  /** Follow Blue → "Auto-refresh timeline" for as long as this page is open. */
  private readonly liveEffect = effect(() => this.syncLive());
  /** Changing the rail switch swaps Home's source immediately in either direction. */
  private readonly serverModeEffect = effect(() => {
    if (this.holdReadingUpdates()) return;
    const source = this.homeSourceState();
    if (!this.initialized) {
      this.lastHomeSource = source;
      return;
    }
    if (source !== this.lastHomeSource) {
      this.lastHomeSource = source;
      this.load();
    }
  });

  /**
   * Reload when an anonymous visitor's follows or tags change underneath us.
   *
   * The case this exists for is the end of the first-run preview. Three accounts
   * are followed so a stranger sees a working timeline instead of a login wall;
   * answering the modal calls `PreviewSeed.clear()`, which unfollows them. That
   * correctly empties storage — but nothing told the rendered feed, so the
   * preview posts stayed on screen and then vanished later at some unrelated
   * navigation. From the visitor's side that is posts disappearing at random,
   * long after the moment that explained them.
   *
   * Reacting to the source set rather than to a preview-specific signal keeps
   * this honest for every other cause too: unfollowing from a profile, removing
   * a tag changes what Home should be showing.
   *
   * `anonymousSourceKey()` reads signals, so this effect re-runs on its own
   * whenever any of them change.
   */
  private readonly anonymousSourceEffect = effect(() => {
    if (this.holdReadingUpdates()) return;
    if (!this.auth.isAnonymous) {
      return;
    }
    const key = this.anonymousSourceKey();
    if (!this.initialized) {
      this.lastAnonymousSourceKey = key;
      return;
    }
    if (key !== this.lastAnonymousSourceKey) {
      this.lastAnonymousSourceKey = key;
      this.statuses.set([]);
      this.publishMastodon([]);
      this.bookmarkSub?.unsubscribe();
      this.load();
    }
  });

  ngOnInit(): void {
    this.homeSession.ensure();
    this.homeScope = this.homeDefaults.scope();
    const navigation = this.router.currentNavigation() ?? this.router.lastSuccessfulNavigation();
    const visit = (navigation?.extras.state?.['homePresentation'] ??
      history.state?.homePresentation) as
      { scope?: string; view?: FeedView; text?: boolean; tags?: boolean } | undefined;
    if (this.videoOnly) {
      this.setView('video');
    } else if (
      navigation?.trigger === 'popstate' &&
      visit?.scope === this.homeScope &&
      ['feed', 'media', 'video', 'members', 'analytics', 'articles'].includes(visit.view ?? '')
    ) {
      void this.setMyTags(visit.tags === true);
      this.homeTextFocus.set(visit.text === true);
      this.setView(visit.view!);
    } else this.applyHomeDefault(this.homeDefaults.value());
    this.homeNavigationSub = this.router.events.subscribe((event) => {
      if (
        !this.holdReadingUpdates() &&
        event instanceof NavigationSkipped &&
        event.code === NavigationSkippedCode.IgnoredSameUrlNavigation &&
        event.url.split(/[?#]/)[0] === '/home'
      ) {
        this.applyHomeDefault(this.homeDefaults.value());
        this.refreshHome();
      }
    });
    this.diagnostics.info('page:open', {
      mode: this.auth.mode() ?? 'unauthenticated',
      server: this.server.baseUrl() || 'same-origin',
    });
    this.lastHomeSource = this.homeSourceState();
    // Recorded before `initialized`, so the effect below has a baseline to
    // compare against and does not treat the first render as a change.
    this.lastAnonymousSourceKey = this.anonymousSourceKey();
    this.initialized = true;
    this.load();
    // Re-tick every 30s so the cap message / cooldown updates on its own.
    this.clock = setInterval(() => this.now.set(Date.now()), 30000);
  }

  private readingActive = signal(true);
  private holdReadingUpdates = signal(false);

  suspendReading(): void {
    this.readingActive.set(false);
    this.holdReadingUpdates.set(true);
    this.liveSub?.unsubscribe();
    this.liveSub = null;
    this.liveMisskeyTimeline = null;
    this.live.set(false);
    if (this.clock) clearInterval(this.clock);
    this.clock = null;
  }

  resumeReading(): void {
    this.readingActive.set(true);
    this.publishMastodon(this.statuses());
    this.clock = setInterval(() => this.now.set(Date.now()), 30000);
  }

  ngOnDestroy(): void {
    clearTimeout(this.noNewPostsTimer);
    this.myTagsGeneration++;
    this.homeNavigationSub?.unsubscribe();
    this.liveSub?.unsubscribe();
    this.pageSub?.unsubscribe();
    this.bookmarkSub?.unsubscribe();
    this.tagCheck?.unsubscribe();
    this.bskyFollowCheck?.unsubscribe();
    if (this.clock) {
      clearInterval(this.clock);
    }
  }

  /**
   * Open or close the stream to match Blue → "Auto-refresh timeline".
   *
   * Driven by the preference rather than a toolbar button: the control moved to
   * Blue, is off by default, and has to be opted into. Anonymous sessions hold no
   * token and have no stream to open, so they stay off whatever the pref says.
   */
  private syncLive(reload = true): void {
    if (this.holdReadingUpdates()) return;
    if (this.homeSource.settings.value().mode !== 'friends') {
      this.liveSub?.unsubscribe();
      this.live.set(false);
      return;
    }
    if (this.auth.isMisskeyPrimary) {
      this.syncMisskeyLive();
      return;
    }
    // Bluesky-primary excluded too: this opens a *Mastodon* streaming
    // connection, which such an account has no token to authenticate.
    const wanted =
      this.prefs.autoRefreshTimeline() &&
      !this.auth.isAnonymous &&
      !this.auth.isForeignPrimary &&
      !this.justMyServer.enabled();
    if (wanted === this.live()) {
      return;
    }
    if (!wanted) {
      this.diagnostics.info('user:live-off', { stored: this.statuses().length });
      this.liveSub?.unsubscribe();
      this.liveSub = null;
      this.live.set(false);
      return;
    }
    this.diagnostics.info('user:live-on', { stored: this.statuses().length });
    this.live.set(true);
    // A manual refresh already loaded its snapshot before reconnecting.
    if (reload) this.load();
    this.liveSub = this.streaming.open({ stream: 'user' }).subscribe(({ event, payload }) => {
      if (event === 'update') {
        this.mergeStatuses([payload as Status], 'newer');
      } else if (event === 'delete') {
        const id = payload as string;
        this.statuses.update((list) => list.filter((s) => s.id !== id));
      }
    });
  }

  /**
   * Live updates for a Misskey account: Misskey's own streaming channel for
   * the timeline on screen, under the same "Auto-refresh timeline" setting.
   * Reconnects when the timeline changes. Following (the visitor's
   * browser-local follows) has no stream: there is no server timeline to
   * follow, so it refreshes by hand.
   */
  private syncMisskeyLive(): void {
    const timeline = this.misskeyTimeline();
    const wanted = this.prefs.autoRefreshTimeline() && timeline !== 'following' ? timeline : null;
    if (wanted === this.liveMisskeyTimeline) return;
    this.liveSub?.unsubscribe();
    this.liveSub = null;
    this.liveMisskeyTimeline = wanted;
    const identity = misskeyIdentity(this.auth.activeMisskeyKey());
    if (!wanted || !identity) {
      this.live.set(false);
      return;
    }
    this.diagnostics.info('user:misskey-live-on', { timeline: wanted });
    this.live.set(true);
    const server = identity.profile.server;
    this.liveSub = this.misskeyStreaming
      .notes(server, identity.credentials.token || null, wanted)
      .subscribe((note) => {
        if (note.isHidden) return;
        void import('../../connections/misskey/misskey-adapter').then(({ adaptMisskeyNote }) =>
          this.mergeStatuses([adaptMisskeyNote(note, server)], 'newer'),
        );
      });
  }

  /**
   * Close the Twitter circuit breaker and reload.
   *
   * The breaker exists so the app stops hammering a dead CORS proxy on its own.
   * A person pressing this has information the app does not — they reconnected,
   * or switched proxy — so their asking outranks the cooldown.
   */
  retryTwitter(): void {
    this.diagnostics.info('user:twitter-retry', {
      pausedUntil: this.twitterProvider.pausedUntil(),
    });
    this.twitterProvider.resume();
    this.load(true);
  }

  protected refreshHome(): void {
    if (this.loading() || this.refreshBaseline) return;
    this.lastHomeSource = this.homeSourceState();
    this.lastAnonymousSourceKey = this.anonymousSourceKey();
    this.holdReadingUpdates.set(false);
    this.load(true);
    this.syncLive(false);
  }

  private finishRefresh(): void {
    const baseline = this.refreshBaseline;
    if (!baseline) return;
    const nothingNew = !this.statuses().some((status) => !baseline.has(canonicalStatusKey(status)));
    this.noNewPosts.set(nothingNew);
    this.refreshBaseline = null;
    // The check on the refresh button is a moment's confirmation, not a state.
    clearTimeout(this.noNewPostsTimer);
    if (nothingNew) {
      this.noNewPostsTimer = setTimeout(() => this.noNewPosts.set(false), NO_NEW_POSTS_MS);
    }
  }

  load(forceRefresh = false): void {
    this.refreshBaseline = forceRefresh
      ? new Set(this.statuses().map((status) => canonicalStatusKey(status)))
      : null;
    if (!forceRefresh) this.noNewPosts.set(false);
    this.videoFillPages = 0;
    this.pageSub?.unsubscribe();
    this.autoLoading.set(false);
    this.loading.set(true);
    this.syntheticAnchors.clear();
    this.homeSource.reset();
    // A real reload is the one moment Calm should re-judge: a post whose ratio
    // genuinely moved gets recategorised here, and nowhere else. Language
    // detection is cached for the same reason and cleared at the same moment —
    // an edited post is new text under an old id.
    this.calm.reset();
    this.feedLangFilter.reset();
    this.maxHitAt.set(null);
    this.bookmarkReview.set([]);
    this.bookmarksExhausted.set(false);
    this.bookmarkCursor = null;
    this.loadingBookmarks.set(false);
    if (this.homeSource.settings.value().mode === 'friends' && this.waitingForServerList()) {
      this.statuses.set([]);
      this.refreshBaseline = null;
      return;
    }
    if (
      this.homeSource.settings.value().mode === 'friends' &&
      this.justMyServer.effectiveEnabled()
    ) {
      this.serverFeed.resetFeed();
    } else {
      this.aggregator.reset();
    }
    this.anonymousCacheGeneration = this.anonymousHomeCache.generation();
    const anonymousSourceKey = this.anonymousSourceKey();
    this.diagnostics.info('load:request', {
      forceRefresh,
      mode: this.auth.mode() ?? 'unauthenticated',
      currentStored: this.statuses().length,
      cache: this.anonymousHomeCache.loadReport,
    });
    if (
      this.homeSource.settings.value().mode === 'friends' &&
      this.auth.isAnonymous &&
      !this.justMyServer.effectiveEnabled() &&
      !forceRefresh &&
      this.anonymousHomeCache.matchesSources(anonymousSourceKey)
    ) {
      const cached = this.anonymousHomeCache.statuses();
      this.diagnostics.info('load:anonymous-cache-hit', {
        stored: cached.length,
        cache: this.anonymousHomeCache.loadReport,
        providerCounts: this.providerCounts(cached),
      });
      this.statuses.set(cached);
      this.publishMastodon(cached);
      this.loading.set(false);
      this.diagnostics.info('load:anonymous-cache-ready', {
        stored: cached.length,
        visible: this.visible().length,
      });
      return;
    }
    const loadStarted = Date.now();
    this.diagnostics.info('load:start', {
      mode: this.auth.mode() ?? 'unauthenticated',
      server: this.server.baseUrl() || 'same-origin',
      tokenPresent: this.auth.token() !== null,
      mastodonVisible: this.prefs.isProviderVisible('mastodon'),
      hiddenProviders: this.prefs.hiddenProviders(),
      linkedProviders: this.registry.linked().map((provider) => provider.id),
      feedMin: this.prefs.feedMin(),
      feedMax: this.prefs.feedMax(),
    });
    if (this.auth.isAnonymous && this.homeSource.settings.value().mode === 'friends') {
      if (this.justMyServer.effectiveEnabled()) {
        this.loadAnonymousServerList();
        return;
      }
      this.loadAnonymousStreaming();
      return;
    }
    this.pageSub = this.nextFeedPage().subscribe({
      next: (s) => {
        this.statuses.set(s.slice(0, this.prefs.feedMax()));
        this.noteMaximum();
        this.finishRefresh();
        const details = {
          elapsedMs: Date.now() - loadStarted,
          received: s.length,
          stored: this.statuses().length,
          visible: this.visible().length,
          providerCounts: this.providerCounts(this.statuses()),
          hasMore: this.feedHasMore(),
        };
        if (this.visible().length) {
          this.diagnostics.info('load:first-page-success', details);
        } else {
          this.diagnostics.warn('load:first-page-empty', details);
        }
        this.publishMastodon(s);
        this.loading.set(false);
        // Auto-load further pages until the feed reaches the configured minimum.
        this.fillToMinimum();
        if (!forceRefresh) void this.resumeFromMarker();
      },
      error: (error: unknown) => {
        this.diagnostics.error('load:first-page-error', error, {
          mode: this.auth.mode() ?? 'unauthenticated',
          server: this.server.baseUrl() || 'same-origin',
        });
        this.loading.set(false);
        this.refreshBaseline = null;
        this.noNewPosts.set(false);
      },
    });
  }

  /** Anonymous server mode is an explicit local list, so it pages without tag/provider mixing. */
  private loadAnonymousServerList(): void {
    this.pageSub = this.serverFeed.nextPage().subscribe({
      next: (statuses) => {
        this.statuses.set(statuses);
        this.finishRefresh();
        this.publishMastodon(statuses);
        this.loading.set(false);
        this.fillToMinimum();
      },
      error: (error: unknown) => {
        this.diagnostics.error('load:server-list-error', error);
        this.loading.set(false);
        this.refreshBaseline = null;
        this.noNewPosts.set(false);
      },
    });
  }

  /**
   * Anonymous home spans many slow RSS/API sources. Rather than block on all of
   * them, paint posts as each source lands: every streamed snapshot is shown in
   * arrival order (loading clears on the first one so the page feels alive), and
   * a single newest-first sort runs once the stream completes.
   */
  private loadAnonymousStreaming(): void {
    // The aggregator resets only providers that are currently linked. Removing
    // the final follow or hashtag makes this provider unlinked, so reset it
    // explicitly or its old cursors keep paging posts from the removed source.
    this.anonymousProvider.reset();
    const sourceKey = this.anonymousSourceKey();
    let sawFirst = false;
    this.pageSub = this.anonymousProvider.fetchPageStreaming().subscribe({
      next: (snapshot) => {
        if (sourceKey !== this.anonymousSourceKey()) return;
        // Snapshots are already deduped and grow monotonically; show as-is
        // (arrival order) mid-stream — the final sort happens on completion.
        this.statuses.set(snapshot);
        this.publishMastodon(snapshot);
        if (!sawFirst) {
          sawFirst = true;
          this.loading.set(false);
        }
        this.diagnostics.info('load:anonymous-stream-snapshot', {
          stored: snapshot.length,
          visible: this.visible().length,
          providerCounts: this.providerCounts(snapshot),
        });
      },
      error: (error: unknown) => {
        if (sourceKey !== this.anonymousSourceKey()) return;
        this.diagnostics.error('load:first-page-error', error, {
          mode: this.auth.mode() ?? 'unauthenticated',
          server: this.server.baseUrl() || 'same-origin',
        });
        this.loading.set(false);
        this.refreshBaseline = null;
        this.noNewPosts.set(false);
      },
      complete: () => {
        if (sourceKey !== this.anonymousSourceKey()) return;
        // Everything's in: sort newest-first once, cache, and top up to the min.
        this.statuses.update((list) => this.dedupeAnonymous([...list].sort(byNewestFirst)));
        this.finishRefresh();
        this.publishMastodon(this.statuses());
        this.cacheAnonymousHome();
        this.loading.set(false);
        this.diagnostics.info('load:anonymous-stream-complete', {
          stored: this.statuses().length,
          visible: this.visible().length,
        });
        this.fillToMinimum();
      },
    });
  }

  /**
   * Keep fetching pages until the feed holds at least `feedMin` items, the
   * timeline is exhausted, or the maximum is hit. Runs one page at a time.
   *
   * Deliberately counts `statuses()` — what was *fetched* — and not `visible()`.
   * Chasing the visible count reads as the more helpful rule, but it makes the
   * filters drive network traffic: with replies hidden, a reply-heavy timeline
   * would burn page after page trying to reach a number it may never reach,
   * auto-loading far past what the reader asked for. Hiding replies is a
   * display choice, not an instruction to go fetch more.
   *
   * A short visible page is handled where it belongs — in the UI, by keeping
   * "Load more" available (see {@link canLoadMore}) so the reader decides.
   */
  private fillToMinimum(): void {
    if (this.homeSource.settings.value().mode !== 'friends') return;
    if (
      this.statuses().length >= this.prefs.feedMin() ||
      this.statuses().length >= this.prefs.feedMax() ||
      !this.feedHasMore()
    ) {
      this.diagnostics.info('autoload:stop', {
        stored: this.statuses().length,
        visible: this.visible().length,
        feedMin: this.prefs.feedMin(),
        feedMax: this.prefs.feedMax(),
        hasMore: this.feedHasMore(),
      });
      this.autoLoading.set(false);
      return;
    }
    this.autoLoading.set(true);
    const before = this.statuses().length;
    this.pageSub = this.nextFeedPage().subscribe({
      next: (more) => {
        this.mergeStatuses(more);
        this.diagnostics.info('autoload:page-success', {
          received: more.length,
          stored: this.statuses().length,
          visible: this.visible().length,
        });
        this.publishMastodon(more);
        this.cacheAnonymousHome();
        if (this.statuses().length <= before) {
          this.autoLoading.set(false);
          return;
        }
        this.fillToMinimum();
      },
      error: (error: unknown) => {
        this.diagnostics.error('autoload:page-error', error);
        this.autoLoading.set(false);
      },
    });
  }

  /**
   * Keep paging until the Articles view has {@link ARTICLE_TARGET} link cards.
   *
   * The Articles view is a projection: it shows the `card` of every loaded post
   * that has one, and most posts do not. `fillToMinimum` counts *posts*, so a
   * feed that satisfied it perfectly could still leave this view with three
   * entries — which is what made Articles look broken. This counts what the view
   * actually renders instead.
   *
   * Every other stop condition is deliberately shared with `fillToMinimum`:
   * the feed maximum, the cap cooldown, and running out of upstream posts all
   * end the fill. A feed with few link posts therefore stops at `feedMax`
   * rather than paging forever chasing a target it cannot reach, and the
   * "Load more" button below the list lets the reader push past it by hand.
   */
  private fillArticles(): void {
    if (
      this.view() !== 'articles' ||
      this.articles().length >= ARTICLE_TARGET ||
      this.statuses().length >= this.prefs.feedMax() ||
      this.capActive() ||
      !this.feedHasMore()
    ) {
      this.diagnostics.info('articles:autoload-stop', {
        view: this.view(),
        articles: this.articles().length,
        target: ARTICLE_TARGET,
        stored: this.statuses().length,
        feedMax: this.prefs.feedMax(),
        hasMore: this.feedHasMore(),
      });
      this.autoLoading.set(false);
      return;
    }
    this.autoLoading.set(true);
    const before = this.statuses().length;
    this.pageSub = this.nextFeedPage().subscribe({
      next: (more) => {
        this.mergeStatuses(more);
        this.diagnostics.info('articles:autoload-page', {
          received: more.length,
          articles: this.articles().length,
        });
        this.publishMastodon(more);
        this.cacheAnonymousHome();
        if (this.statuses().length <= before) {
          this.autoLoading.set(false);
          return;
        }
        this.fillArticles();
      },
      error: (error: unknown) => {
        this.diagnostics.error('articles:autoload-error', error);
        this.autoLoading.set(false);
      },
    });
  }

  loadMore(): void {
    // Heading for the end of the feed: decide the bookmark button now, so it is
    // ready rather than appearing late.
    this.askAboutBookmarks();
    this.diagnostics.info('user:load-more', {
      stored: this.statuses().length,
      canLoadMore: this.canLoadMore(),
      capActive: this.capActive(),
    });
    if (!this.canLoadMore()) {
      return;
    }
    const continuePastBreak =
      this.prefs.ignoreFeedCooldown() || this.statuses().length >= this.prefs.feedMax();
    this.autoLoading.set(true);
    this.pageSub = this.nextFeedPage().subscribe({
      next: (more) => {
        this.mergeStatuses(more, continuePastBreak ? 'continue' : 'older');
        if (continuePastBreak && more.length && this.statuses().length >= this.prefs.feedMax()) {
          this.maxHitAt.set(Date.now());
        }
        this.diagnostics.info('load-more:page-success', {
          received: more.length,
          stored: this.statuses().length,
          visible: this.visible().length,
        });
        this.publishMastodon(more);
        this.cacheAnonymousHome();
        this.autoLoading.set(false);
      },
      error: (error: unknown) => {
        this.diagnostics.error('load-more:page-error', error);
        this.autoLoading.set(false);
      },
    });
  }

  /**
   * Apply one identity, ordering, and size policy to every accumulated-feed
   * insertion: older pages, live updates, and locally created posts.
   *
   * `feedMax` used to be consulted only as "should I fetch another page?", which
   * a single oversized page walks straight past: one RSS feed returned 15,291
   * items at once, and Home stored 15,411 posts against a configured maximum of
   * 500, then tried to render them all. Paging had already stopped, correctly and
   * uselessly, *after* accepting them.
   *
   * A setting called "maximum feed size" should be a property of the feed, not a
   * hint to the loader, so the trim happens here where the feed is assembled.
   * Each loading round is newest-first, but older rounds append without moving
   * the held rows. Different sources cover different dates: globally sorting
   * every round strands an archival post below all later pages. Live and local
   * arrivals prepend; the size bound still applies to every insertion.
   */
  private mergeStatuses(more: Status[], placement: 'newer' | 'older' | 'continue' = 'older'): void {
    const before = this.statuses().length;
    const previousVisible = new Set(this.visible().map((post) => post.id));
    const previousTail = this.visible().at(-1);
    this.statuses.update((statuses) => {
      // Sort only incoming items. The held feed is the reader's position, not
      // a candidate pool to be re-dealt each time a source supplies more posts.
      const incoming = more.filter((s) => !this.shownInPlace.has(s.id)).sort(byNewestFirst);
      const candidates =
        placement === 'newer' ? [...incoming, ...statuses] : [...statuses, ...incoming];
      const merged = this.auth.isAnonymous
        ? this.dedupeAnonymous(candidates)
        : this.dedupeExact(candidates);
      const max = this.prefs.feedMax();
      if (merged.length <= max) {
        return merged;
      }
      this.diagnostics.warn('feed:trimmed-to-max', {
        held: merged.length,
        feedMax: max,
        dropped: merged.length - max,
      });
      // An explicit continuation at the cap admits the next page. Evict only
      // as many already-held rows as necessary and keep the hard memory bound.
      const start = placement === 'continue' ? Math.min(statuses.length, merged.length - max) : 0;
      return merged.slice(start, start + max);
    });
    this.noteMaximum();
    const visible = this.visible();
    const previousTailIndex = previousTail ? visible.indexOf(previousTail) : -1;
    this.diagnostics.info('feed:merge', {
      received: more.length,
      before,
      stored: this.statuses().length,
      added: this.statuses().length - before,
      visibleAdded: visible.filter((post) => !previousVisible.has(post.id)).length,
      visible: visible.length,
      hiddenByFilters: this.hiddenByFilters(),
      hiddenByCalm: this.hiddenByCalm(),
      hiddenByLanguage: this.hiddenByLanguage(),
      feedMax: this.prefs.feedMax(),
      capActive: this.capActive(),
      hasMore: this.feedHasMore(),
      sources: this.aggregator.sourceStates(),
      placement,
      previousTailIndex,
      appendedBelowPreviousTail:
        previousTailIndex < 0 ? null : visible.length - previousTailIndex - 1,
      previousTailStillLast: previousTailIndex >= 0 && previousTailIndex === visible.length - 1,
    });
  }

  private noteMaximum(): void {
    if (this.statuses().length >= this.prefs.feedMax() && this.maxHitAt() === null) {
      this.maxHitAt.set(Date.now());
      this.breaks.naturalStop();
      this.diagnostics.info('feed:maximum-reached', {
        stored: this.statuses().length,
        feedMax: this.prefs.feedMax(),
        ignored: this.prefs.ignoreFeedCooldown(),
      });
    }
  }

  /** Remove the inclusive boundary item some timeline sources repeat on page N+1. */
  private dedupeExact(statuses: Status[]): Status[] {
    const seen = new Set<string>();
    return withoutPrivateFollowDuplicates(statuses).filter((status) => {
      const key = `${status.provider ?? 'mastodon'}:${status.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  private feedHasMore(): boolean {
    if (this.homeSource.settings.value().mode === 'favorite') return this.homeSource.hasMore();
    if (this.homeSource.settings.value().mode === 'interests')
      return this.homeSource.hasMore() || this.aggregator.hasMore();
    return this.justMyServer.effectiveEnabled()
      ? this.serverFeed.hasMore()
      : this.aggregator.hasMore();
  }

  private homeSourceState(): 'normal' | 'waiting' | 'server' {
    if (!this.justMyServer.enabled()) return 'normal';
    return this.justMyServer.ready() ? 'server' : 'waiting';
  }

  private nextFeedPage(): Observable<Status[]> {
    if (this.homeSource.settings.value().mode !== 'friends')
      return this.homeSource.page(() => this.aggregator.nextPage());
    return this.justMyServer.effectiveEnabled()
      ? this.serverFeed.nextPage()
      : this.aggregator.nextPage();
  }

  /** Collapse duplicate public posts acquired through different Anonymous read routes. */
  private dedupeAnonymous(statuses: Status[]): Status[] {
    const seen = new Set<string>();
    return statuses.filter((status) => {
      const key = canonicalStatusKey(status);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  private providerCounts(statuses: Status[]): Record<string, number> {
    return statuses.reduce<Record<string, number>>((counts, status) => {
      const provider = status.provider ?? 'mastodon';
      counts[provider] = (counts[provider] ?? 0) + 1;
      return counts;
    }, {});
  }

  /**
   * Whether to offer the "Review bookmarks" button.
   *
   * Three conditions, all of them about not showing a button that would do
   * nothing: the reader has bookmarks ({@link BookmarkPresence} answers this
   * with at most one request a day), there are more to fetch, and Home is not
   * in server-only mode — where bookmarks from other servers would contradict
   * the one thing that mode promises.
   */
  protected canReviewBookmarks = computed(
    () =>
      this.bookmarkPresence.has() === true &&
      !this.bookmarksExhausted() &&
      !this.justMyServer.effectiveEnabled(),
  );

  /**
   * Ask whether there are bookmarks, at the moment the answer is first needed.
   *
   * Deliberately **not** on feed load. The button lives at the end of the feed
   * and most sessions never reach it, so probing on load would spend a request
   * per session answering a question most readers never ask — the opposite of
   * the constraint this feature was given:
   *
   * > "we don't want to do dozens of bookmark calls a day to constantly reaffirm
   * > that there is at least 1."
   *
   * Called from {@link loadMore}: pressing "Load more" is the first evidence
   * that this reader is heading for the end of the feed. The answer lands well
   * before they get there, and a session that never presses it costs nothing.
   * Repeat calls are free — {@link BookmarkPresence} caches a yes forever and a
   * no for a day.
   */
  private askAboutBookmarks(): void {
    if (this.justMyServer.effectiveEnabled()) {
      return;
    }
    this.bookmarkPresence.check();
  }

  /**
   * Append the next page of saved bookmarks.
   *
   * Paged by the cursor in the response's `Link` header, as `/bookmarks` is
   * walked on its own page. Mastodon pages bookmarks by an internal bookmark id,
   * never a post id, so asking from the last post's id returned page one again. Alternating this with "Load more" is the point — the two
   * buttons sit side by side and each one re-renders both, so the reader can
   * take a page of feed, a page of bookmarks, and another page of feed.
   */
  protected reviewBookmarks(): void {
    if (this.loadingBookmarks() || this.bookmarksExhausted()) {
      return;
    }
    const held = this.bookmarkReview();
    if (this.auth.isAnonymous) {
      // Local rows: no request, and the slice itself is the paging.
      const all = this.anonymousBookmarks.bookmarks();
      const next = all.slice(held.length, held.length + BOOKMARK_PAGE_SIZE);
      this.bookmarkReview.update((list) => [...list, ...next]);
      this.bookmarksExhausted.set(held.length + next.length >= all.length);
      return;
    }
    const cursor = held.length ? this.bookmarkCursor : null;
    if (held.length && !cursor) {
      this.bookmarksExhausted.set(true);
      return;
    }
    this.loadingBookmarks.set(true);
    this.bookmarkSub = this.api.bookmarksPage(cursor ?? undefined, BOOKMARK_PAGE_SIZE).subscribe({
      next: ({ statuses: marks, nextMaxId }) => {
        this.bookmarkCursor = nextMaxId;
        this.loadingBookmarks.set(false);
        // Dedupe against what is already held: a repeated boundary item would
        // otherwise render twice under its own "from your bookmarks" label.
        const seen = new Set(held.map((s) => s.id));
        const fresh = marks.filter((s) => !seen.has(s.id));
        this.bookmarkReview.update((list) => [...list, ...fresh]);
        // Short page, or a page that added nothing new, is the end.
        this.bookmarksExhausted.set(!nextMaxId || !fresh.length);
      },
      error: (error: unknown) => {
        this.loadingBookmarks.set(false);
        this.diagnostics.error('bookmarks:page-error', error);
        // Stop offering a button that just failed rather than inviting a retry
        // loop; a reload re-arms it.
        this.bookmarksExhausted.set(true);
      },
    });
  }

  onBookmarkChanged(original: Status, updated: Status): void {
    this.bookmarkReview.update((list) => list.map((s) => (s === original ? updated : s)));
  }

  onBookmarkDeleted(removed: Status): void {
    this.bookmarkReview.update((list) => list.filter((s) => s.id !== removed.id));
  }

  /** Timeline-derived widgets (who-to-follow) only understand Mastodon posts. */
  private publishMastodon(statuses: Status[]): void {
    if (!this.readingActive()) return;
    if (this.auth.isAnonymous) {
      this.anonymousCorpus.ingest(statuses);
    }
    this.homeTimelineFeed.publish(
      statuses.filter((status) => !status.provider || status.provider === 'anonymous-mastodon'),
    );
  }

  private cacheAnonymousHome(): void {
    if (this.homeSource.settings.value().mode !== 'friends') return;
    if (this.auth.isAnonymous) {
      this.anonymousHomeCache.store(
        this.statuses(),
        this.anonymousSourceKey(),
        this.anonymousCacheGeneration,
      );
    }
  }

  protected readonly ctas = inject(FeedCtaStore);

  protected openCta(card: FeedCta): void {
    this.ctas.opened(card);
    if (card.action === 'analytics') this.setView('analytics');
  }

  private readonly noLocalSources = computed(
    () =>
      (this.privateFollows.current()?.count() ?? 0) === 0 &&
      this.anonymousFollows.follows().length === 0 &&
      this.anonymousTags.tags().length === 0 &&
      this.registry.all.every((provider) => provider.id === 'bluesky' || !provider.linked()) &&
      !this.eliza.following(),
  );

  private readonly noLoadedPosts = computed(
    () => this.statuses().length === 0 && this.localPosts.posts().length === 0,
  );
  private readonly serverHasTags = signal<boolean | null>(null);
  private tagsChecked = false;
  private tagCheck: Subscription | null = null;
  private readonly bskyHasFollows = signal<boolean | null>(null);
  private bskyChecked = false;
  private bskyFollowCheck: Subscription | null = null;

  // One bounded check only for an empty account-based feed. A failed check is
  // unknown, never proof that the user follows nothing. No paging or polling.
  private readonly checkEmptySources = effect(() => {
    if (this.loading() || !this.noLocalSources() || !this.noLoadedPosts()) return;
    if (
      !this.auth.isAnonymous &&
      !this.auth.isForeignPrimary &&
      this.auth.account()?.following_count === 0 &&
      !this.tagsChecked
    ) {
      this.tagsChecked = true;
      this.tagCheck = this.api.followedTagsPage(undefined, 1, true).subscribe({
        next: (page) => this.serverHasTags.set(page.tags.length > 0),
        error: () => {
          /* Keep source state unknown until the next visit. */
        },
      });
    }
    const session = this.bsky.session();
    if (session && !this.bskyChecked) {
      this.bskyChecked = true;
      this.bskyFollowCheck = this.bskyApi.getFollows(session.did, null, 1).subscribe({
        next: (page) => this.bskyHasFollows.set(page.follows.length > 0),
        error: () => {
          /* Keep source state unknown until the next visit. */
        },
      });
    }
  });

  /** A quiet or filtered feed is different from having no followed sources. */
  protected readonly nothingFollowed = computed(
    () =>
      this.homeSource.settings.value().mode === 'friends' &&
      !this.blueskyFeedFailed() &&
      !this.misskeyFeedErrors().length &&
      this.noLoadedPosts() &&
      this.noLocalSources() &&
      (!this.bsky.session() || this.bskyHasFollows() === false) &&
      (this.auth.isAnonymous ||
        this.auth.isForeignPrimary ||
        (!this.auth.isForeignPrimary &&
          this.auth.account()?.following_count === 0 &&
          this.serverHasTags() === false)),
  );

  private anonymousSourceKey(): string {
    return JSON.stringify({
      server: this.server.baseUrl(),
      follows: this.anonymousFollows
        .follows()
        .map((follow) => follow.key)
        .sort(),
      tags: [...this.anonymousTags.tags()].sort(),
      ...(this.anonymousLists.excludedFromHome().size
        ? { listOnly: [...this.anonymousLists.excludedFromHome()].sort() }
        : {}),
    });
  }

  /**
   * Open the mini composer for this visit. Deliberately does not persist —
   * see {@link miniComposerOpen}.
   */
  protected openMiniComposer(): void {
    this.miniComposerOpen.set(true);
  }

  /**
   * Leave for the writing workspace, on a draft that is ready to type into.
   *
   * Reuses the newest empty draft rather than always starting a new one, so
   * clicking Write twice does not leave a blank row behind on /drafts. "Empty"
   * is {@link draftHasContent}'s definition — the same one the composer uses to
   * decide a draft is worth saving — so a draft holding only a content warning
   * still counts as yours and is left alone.
   */
  protected writingError = signal(false);

  protected readonly quickComposer = viewChild<Compose>('homeComposer');

  protected startWriting(): void {
    this.writingError.set(false);
    const composer = this.quickComposer();
    if (composer) {
      void composer.openInWrite();
      return;
    }
    if (!this.hasWritePage()) {
      void this.router.navigate(['/drafts'], { queryParams: { write: 1 } });
      return;
    }
    const resumable = this.drafts.drafts().find((d) => !draftHasContent(d));
    void this.router.navigate(['/write'], {
      queryParams: resumable ? { draft: resumable.id } : { new: 1 },
    });
  }

  onPosted(status: Status): void {
    this.mergeStatuses([status], 'newer');
    // Publishing ends the visit's reason for the box being open: it collapses
    // back to the buttons, so the next post is another deliberate choice.
    if (!this.prefs.autoShowMiniComposer()) {
      this.miniComposerOpen.set(false);
    }
  }

  /**
   * Replies and reposts the reader just made here, already on screen where they
   * belong. Streaming and paging deliver them again; they are not listed twice.
   */
  private readonly shownInPlace = new Set<string>();

  /** The card shows the reply under the post it answers (not at the top). */
  onReplied(reply: Status): void {
    this.shownInPlace.add(reply.id);
    this.statuses.update((list) => list.filter((s) => s.id !== reply.id));
  }

  protected onReplaced(change: StatusReplacement): void {
    this.shownInPlace.add(change.next.id);
    this.statuses.update((list) => replaceStatus(list, change));
    this.bookmarkReview.update((list) => replaceStatus(list, change));
  }

  /** A local practice post was made: it (and Eliza's reply) live in the store,
   *  which `visible()` reads reactively — nothing to splice into the real feed. */
  onLocalPosted(): void {
    // No-op beyond letting the signal-driven feed recompute; kept as a seam for
    // future behaviour (e.g. scroll-to-post).
  }

  onChanged(_original: Status, updated: Status): void {
    this.statuses.update((list) => reconcileStatus(list, updated, this.auth.account()?.id));
  }

  onDeleted(removed: Status): void {
    this.statuses.update((list) => list.filter((s) => s.id !== removed.id));
  }
}
