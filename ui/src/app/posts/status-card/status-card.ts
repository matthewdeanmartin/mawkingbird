import { translatedBody, translatedPoll } from '../../translation/translated-poll';
import { MbLanguagePicker } from '../../design-system/language-picker/language-picker';
import { compactContentLinks, CompactLinksPipe } from '../content-links';
import { MediaPolicy } from '../../platform/network/media-policy';
import { DataSaver } from '../../platform/network/data-saver';
import { LinkedText } from '../linked-text';
import { ReadingPostChanges, reconcileReadingPost } from '../reading-post-changes';
import { blueskyRouteFor } from '../../accounts/bluesky-links';
import { hasDictionary } from '../learn/dictionary-registry';
import type { WordLookupPanel } from '../learn/word-lookup-panel';
import { FeedLanguageFilter } from '../../language/trend-language-filter';
import { StatusReactions } from './status-reactions';
import { MisskeyCompose } from '../../connections/misskey/misskey-compose';
import { MisskeyApi } from '../../connections/misskey/misskey-api';
import { postRouteId } from '../../platform/api/post-reference';
import type { MisskeyRef } from '../../connections/misskey/misskey-adapter';
import { MbHelp } from '../../design-system/help/help';
import { accountScopeSuffix } from '../../platform/session/account-scope';
import { PostHistory } from '../../publishing/post-history';
import { MbMenuItem } from '../../design-system/menu/menu-item';
import {
  PostPermissions,
  PostPermissionsValue,
} from '../../publishing/post-permissions/post-permissions';
import { CustomEmojiPipe } from '../../publishing/custom-emoji.pipe';
import { MbNotice } from '../../design-system/notice/notice';
import { MbBadge } from '../../design-system/badge/badge';
import {
  MbPostActions,
  MbPostAction,
  MbActionCount,
  MbPostActionLabel,
} from '../../design-system/post-actions/post-actions';
import { AppDialogs } from '../../shell/app-dialogs';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChildren,
  ChangeDetectionStrategy,
} from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { FormsModule } from '@angular/forms';
import { PollResults } from '../poll-results/poll-results';
import { NgOptimizedImage, NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AccountHoverCard } from '../../accounts/account-hover-card/account-hover-card';
import { PreviewCardComponent } from '../preview-card/preview-card';
import { AccountListDialog, AccountListMode } from '../account-list-dialog/account-list-dialog';
import { BlueskyPostControlsDialog } from '../../publishing/post-permissions/bluesky-post-controls-dialog';
import { QuotesDialog } from '../account-list-dialog/quotes-dialog';
import { BlueskyModeration } from '../../connections/bluesky/bluesky-moderation';
import { BlueskyFeeds } from '../../connections/bluesky/bluesky-feeds';
import {
  BlueskyPostControls,
  BskyPostControlsValue,
} from '../../connections/bluesky/bluesky-post-controls';
import { SaveToLibrary } from '../../reading/read/save-to-library/save-to-library';
import { Api } from '../../platform/api/api';
import { Auth } from '../../platform/session/auth';
import { hashtagNameFrom, profileRouteFor } from '../../accounts/rendered-html-links';
import { ScreenShare } from '../../shell/screen-share/screen-share';
import { ClientPrefs, READER_THEMES } from '../../platform/storage/client-prefs';
import { Wellness } from '../../wellness/wellness';
import { Terminology } from '../../i18n/terminology';
import { Compose } from '../../publishing/compose/compose';
import { Drafts } from '../../publishing/drafts';
import { withPkmTag } from '../../publishing/pkm/pkm-tags';
import { HistoryDialog } from '../history-dialog/history-dialog';
import { directParticipants } from '../../publishing/conversations/direct-audience';
import { Lightbox } from '../lightbox/lightbox';
import { VideoPlayerHost as VideoPlayer } from '../../reading/video-player/video-player-host';
import { ExternalPlayerHost } from '../../reading/audio-embeds/external-player-host';
import { QuoteDialog } from '../../publishing/compose/quote-dialog/quote-dialog';
import { HighlightCode } from '../code-blocks/highlight-code';
import { searchExcerpt } from './search-excerpt';
import { SearchExcerptView } from './search-excerpt-view';
import { CodeMenuItems } from '../code-blocks/code-menu-items';
import { MbButton } from '../../design-system/button/button';
import { listenParams, playablePostUrl } from '../../reading/radio-links';
import { blueskyMusicVideos, youtubeAudio } from '../../reading/audio-embeds/youtube-music';
import { RUNTIME_POLICY } from '../../platform/build/runtime-policy';
import { MbToolbar, MbToolbarButton } from '../../design-system/toolbar/toolbar';
import { externalMedia, postExternalMedia } from '../../reading/audio-embeds/providers';
import { linkedAudio, locItems } from '../../reading/audio-embeds/linked-audio';
import { ProviderPreferences } from '../../reading/audio-embeds/provider-preferences';
import {
  attachmentSource,
  mediaUrl,
  statusVideo,
  VideoSource,
  watchParams,
  youtubeSource,
} from '../../reading/video-player/media-source';
import { applyMinimalMarkdown } from '../../publishing/markdown';
import {
  Account,
  FilterContext,
  FilterResult,
  MediaAttachment,
  Poll,
  Status,
  Translation,
} from '../../platform/api/models';
import { qualifiedHandle } from '../../accounts/account-handle';
import { accountRoutePath } from '../../accounts/account-route';
import { HugoSettings } from '../../connections/hugo/hugo-settings';
import { PosseKind, PosseQueue } from '../../connections/hugo/posse-queue';
import { canPosseOnly } from '../../connections/provider';
import { OpenRouterSession } from '../../connections/openrouter/openrouter-session';
import { AiAvailability } from '../../platform/build/ai-availability';
import { AiTranslate, AiTranslation, languageName } from '../../translation/ai-translate';
import { TranslationPreference } from '../../translation/translation-preference';
import {
  ENGINE_LABELS,
  TranslationEngine,
  TranslationUsage,
} from '../../translation/translation-usage';
import {
  Attempt,
  CHAIN_ENGINE_NAMES,
  SkipReason,
  ChainTranslation,
  plainText,
  TranslationRouter,
  hasTranslatableText,
} from '../../translation/translation-router';
import { languageDisplayName } from '../../translation/language-codes';
import { POSTING_LANGUAGE_OPTIONS } from '../../language/language-detect';
import { AutoTranslateEligibility } from '../../language/trend-language-filter';
import { MutedPosts } from '../../moderation/muted-posts';
import { LocalModeration } from '../../moderation/local-moderation';
import { AuthorModeration, ModerationTarget } from '../../moderation/author-moderation';
import { FollowTrust } from '../../accounts/follow-trust';
import { TrustedAccounts } from '../../accounts/trusted-accounts';
import { ReplyGuys } from '../../accounts/reply-guys';
import { hasHashtags, ReplyGuyMode } from '../../accounts/reply-guys-model';
import { StatusVisibility } from '../../moderation/status-visibility';
import { PostActionPolicy, actionCaps, remoteMastodon } from '../../connections/post-action-policy';
import { serverKnowsStatus, ProviderCapabilities } from '../../connections/provider';
import { BskyReply } from '../../connections/bluesky/bluesky-reply';
import { BlueskyApi } from '../../connections/bluesky/bluesky-api';
import { BlueskySession } from '../../connections/bluesky/bluesky-session';
import { BskyRef, BskyPostView } from '../../connections/bluesky/bluesky-types';
import { concat, firstValueFrom, last } from 'rxjs';

// i18n statusCard.replacePost: Delete and repost
// i18n statusCard.replaceHint: Bluesky edits replace the original with a new post. Existing links and engagement will not move to the replacement.
// i18n statusCard.replaceConfirm: Delete the original and publish this replacement? The original has {{replies}} replies, {{reposts}} reposts, {{likes}} likes and {{quotes}} quotes. These will not move to the new post, and replies and quotes will still reference the deleted original. Continue anyway?
// i18n statusCard.replaceFailed: Could not confirm the replacement. Your edits are still here. Refresh your profile to check whether it was published before retrying.
// i18n statusCard.replaceTooLong: Shorten the replacement to 300 characters before reposting.
import { SignInPrompt } from '../sign-in-prompt/sign-in-prompt';
import { AnonymousCapabilities } from '../../accounts/anonymous/anonymous-capabilities';
import { AnonymousBookmarks } from '../../accounts/anonymous/anonymous-bookmarks';
import { PrivateLikeButton } from '../../accounts/private-like-button';
import { nitterHost, toNitterUrl } from '../../connections/twitter/nitter';
import { OriginUnresolvedError, StatusActions } from '../../connections/status-actions';
import { ReportDialog } from '../../moderation/report-dialog/report-dialog';
import { reconcileStatus, replaceStatus, StatusReplacement } from '../../feeds/reconcile-status';
import { redraftSeed, RedraftSeed } from '../../publishing/redraft';
import { PostEmbedDialog } from '../post-embed/post-embed-dialog';
import { StatusEditDialog } from '../../publishing/status-edit/status-edit-dialog';
import { MbDialog } from '../../design-system/dialog/dialog';
import { focalPointOf, objectPosition } from '../../publishing/focal-point/focal-point';
import { canEmbedPost } from '../post-embed/post-embed';
import { SpeechReader, speechText } from '../../reading/speech/speech-reader';
import { readerRouteId } from '../../reading/read/reader-route-id';
import { statusHashtags } from '../../discovery/hashtag';
import { PostFilterMenu } from '../../moderation/tag-filter-dialog/post-filter-menu';
import { MediaDownloadMenuItem } from '../media-download/media-download-menu-item';
import { hasDownloadableMedia } from '../media-download/media-download';
// i18n watch.addPostTag: Add #{{tag}} to party
import { HumanTimePipe } from '../../i18n/human-time.pipe';
import { VerifiedBadge } from '../../accounts/verified-badge/verified-badge';
import { AnonymousProviderRef } from '../../accounts/anonymous/anonymous-mastodon-provider';
import { AnonymousPublicApi } from '../../accounts/anonymous/anonymous-public-api';
import { isElizaId } from '../../chat/eliza/eliza-identity';
import { LocalCompose } from '../../chat/eliza/local-compose';
import type { ComposeShareRequest, RepostOptions } from '../share-dialog/share-dialog';
import { ShareDialog } from '../share-dialog/share-dialog';
import { isFeedItem } from '../share-dialog/share-targets';
import { CopyLinkDialog } from '../copy-link/copy-link-dialog';
import { ShareComposeDialog } from '../share-dialog/share-compose-dialog';
import { accountDeepLink, homeServerFor, postDeepLink, serverHost } from '../copy-link/deep-links';
import { selectionWithin } from '../share-dialog/share-selection';
import type { BookmarkChoice } from '../bookmark-provider-dialog/bookmark-provider-dialog';
import { BookmarkProviderDialog } from '../bookmark-provider-dialog/bookmark-provider-dialog';
import { firstExternalLink, RaindropSession } from '../../connections/raindrop/raindrop-session';
import { TranslatedText, translatedComputed } from '../../i18n/translated';
import { Server } from '../../platform/http/server';
import { RadioHandoff } from '../../reading/radio-handoff';
import { connectorRef } from '../../connections/connector/connector-ref';
import {
  anonymousAccountRouteRef,
  anonymousStatusRouteRef,
} from '../../accounts/anonymous/anonymous-route-ref';

const QUOTE_POLICIES = ['public', 'followers', 'nobody'] as const;

// i18n statusCard.filtered: Filtered: {{titles}}
// i18n statusCard.showAnyway: Show anyway
// i18n statusCard.pinned: Pinned
// i18n statusCard.followersOnly: Followers-only {{post}}
// i18n statusCard.source: Source
// i18n statusCard.visibility: Visibility
// i18n statusCard.postedVia: via {{name}}
// i18n statusCard.cancel: Cancel
// i18n statusCard.saving: Saving…
// i18n statusCard.save: Save
// i18n statusCard.showMore: Show more
// i18n statusCard.showFullPost: Show full post ({{count}} characters)
// i18n statusCard.showLess: Show less
// i18n statusCard.translatedVia: Translated via {{provider}}
// i18n statusCard.translatedViaAutomatic: Translated via {{provider}} · automatic
// i18n statusCard.translatedFromVia: Translated from {{from}} via {{provider}}
// i18n statusCard.translatedFromViaAutomatic: Translated from {{from}} via {{provider}} · automatic
// i18n statusCard.translationInfo: About this translation
// i18n statusCard.originUnresolved: Your server couldn’t find this reply yet, so you can’t act on it from here. Open it on its own server instead.
// i18n statusCard.replyingToTranslated: Warning: you are replying to a translated {{post}}. The original is in {{language}}.
// i18n statusCard.replyingToTranslatedUnknown: Warning: you are replying to a translated {{post}}. The original is in another language.
// i18n statusCard.replyGuy.chip: you don't follow
// i18n statusCard.replyGuy.chipTitle: You don't follow this account
// i18n statusCard.replyGuy.cw: Reply from someone you don't follow
// i18n statusCard.replyGuy.show: Show
// i18n statusCard.replyGuy.replyWarning: Heads up: @{{handle}} doesn't follow you.
// i18n statusCard.replyGuy.quoteWarning: Heads up: @{{handle}} doesn't follow you.
// i18n statusCard.aiTranslationNote: Translated into {{target}} by {{model}} · machine translation, so treat the wording as approximate
// i18n statusCard.aiTranslation: AI translation
// i18n statusCard.showSensitiveContent: Show sensitive content
// i18n statusCard.quotedPostUnavailable: Quoted post is unavailable.
// i18n statusCard.translating: Translating…
// i18n statusCard.votes: {{count}} votes
// i18n statusCard.vote: Vote
// i18n statusCard.pollRefresh: Refresh
// i18n statusCard.pollResult: {{percent}}% · {{count}} votes
// i18n statusCard.countLabel: {{count}} {{label}}
// i18n statusCard.closed: Closed
// i18n statusCard.revokeQuotePermission: Revoke quote permission
// i18n statusCard.revokeQuoteConfirm: Revoke permission for this post to quote your post? The quoted content will no longer be available in this quote.
// i18n statusCard.playMedia: Play
// i18n statusCard.showPictures: Show pictures
// i18n statusCard.viewImage: View image{{description}}
// i18n statusCard.viewImageNoDescription: View image {{number}} (no description provided)
// i18n statusCard.noDescriptionProvided: No description provided
// i18n statusCard.sensitiveContent: ⚠️ Sensitive content — click to view
// i18n statusCard.replies: replies
// i18n statusCard.repliesTitle: Replies
// i18n statusCard.reply: Reply
// i18n statusCard.readThreadAsArticle: Read thread as article
// i18n statusCard.readArticleAndComments: Read article and comments
// i18n statusCard.viewThread: View thread
// i18n statusCard.recorded: Recorded
// i18n statusCard.quote: Quote
// i18n statusCard.shareElsewhere: Share elsewhere
// i18n statusCard.shareElsewhereEllipsis: Share elsewhere…
// i18n statusCard.boostFromBlog: Remove boost from my blog
// i18n statusCard.recordBoostOnBlog: Record a boost on my blog
// i18n statusCard.share: Share
// i18n statusCard.favourites: favourites
// i18n statusCard.favourited: Favourited
// i18n statusCard.likes: likes
// i18n statusCard.favouritesTitle: Favourites
// i18n statusCard.likesTitle: Likes
// i18n statusCard.reactions: Reactions
// i18n statusCard.favouritedBy: Favourited by
// i18n statusCard.favouritedByCount: {{count}} Favourited by
// i18n statusCard.openOnNitter: Open on {{host}}, a tracker-free front-end for Twitter
// i18n statusCard.favourite: Favourite
// i18n statusCard.undoFavourite: Undo favourite
// i18n statusCard.likeFromBlogRecord: Remove this like from your blog record
// i18n statusCard.recordLikeOnBlog: Record a like on your blog
// i18n statusCard.removeBookmark: Remove bookmark
// i18n statusCard.bookmark: Bookmark
// i18n statusCard.deleteAndRedraft: Delete & re-draft
// i18n statusCard.moreActions: More {{post}} actions
// i18n statusCard.reportedTitle: Reported
// i18n statusCard.boostFromBlogRecord: Remove this boost from your blog record
// i18n statusCard.openOriginalTitle: Open on the original site
// i18n statusCard.openOriginal: ↗ Open original
// i18n statusCard.translate: Translate
// i18n statusCard.lookUpWords: Look up words
// i18n statusCard.lookUpLoading: Opening the dictionary…
// i18n statusCard.translateWithAi: Translate with AI
// i18n statusCard.editHistory: Edit history
// i18n statusCard.pin: Pin
// i18n statusCard.feedMore: Show more like this
// i18n statusCard.feedLess: Show less like this
// i18n statusCard.feedMoreSent: ✓ The feed will show more like this
// i18n statusCard.feedLessSent: ✓ The feed will show less like this
// i18n statusCard.feedFeedbackFailed: Couldn't send that to the feed.
// i18n statusCard.muteBskyThread: Mute notifications from this thread
// i18n statusCard.unmuteBskyThread: Unmute notifications from this thread
// i18n statusCard.quotes: quotes
// i18n statusCard.quotesTitle: See who quoted this
// i18n statusCard.repliesLimited: Reply (the author limits who can reply)
// i18n statusCard.repliesClosed: The author limits who can reply to this post
// i18n statusCard.bskyControls: Reply and quote controls…
// i18n statusCard.hideReply: Hide this reply in my thread
// i18n statusCard.showReply: Show this reply in my thread
// i18n statusCard.bskyControlsFailed: Couldn't read or change this post's Bluesky controls.
// i18n statusCard.pinFailed: Couldn't change the pinned post on Bluesky.
// i18n statusCard.muteThread: Mute thread
// i18n statusCard.whoCanQuote: Who can quote
// i18n statusCard.edit: Edit
// i18n statusCard.delete: Delete
// i18n statusCard.saveAsTodo: Save as to-do
// i18n statusCard.openPostOriginal: Open post on original site ↗
// i18n statusCard.openProfileOriginal: Open profile on original site ↗
// i18n statusCard.closeMenu: Close menu
// i18n statusCard.reported: 🚩 reported
// i18n statusCard.muteThisPost: Hide this post for 30 days
// i18n statusCard.notificationsOff: Turn off notifications
// i18n statusCard.notificationsOn: Turn on notifications
// i18n statusCard.quotesOff: Turn off quote posts
// i18n statusCard.permissions: Change permissions
// i18n statusCard.permissionsFailed: Could not save all permissions. Any successful changes remain applied; please try again.
// i18n statusCard.unblock: Unblock
// i18n statusCard.unmute: Unmute
// i18n statusCard.muteAccountFor: Mute @{{acct}} for…
// i18n statusCard.blockAccount: Block @{{acct}}
// i18n statusCard.reportPost: Report post
// i18n statusCard.embedPost: Embed post…
// i18n statusCard.readAloud: Read aloud
// i18n statusCard.stopReading: Stop reading
// i18n statusCard.imageSpoken: Image
// i18n statusCard.postDeletedDiscard: Post deleted — edit below and repost, or
// i18n statusCard.discard: discard
// i18n statusCard.editAndRepost: Edit and repost
// i18n statusCard.postYourReply: Post your reply
// i18n statusCard.translateWith: Translate with
// i18n statusCard.yourServer: Your server
// i18n statusCard.freeAlreadySetUp: Free, already set up
// i18n statusCard.spendsOpenrouterCredits: Spends OpenRouter credits
// i18n statusCard.alwaysUseThis: Always use this, and stop asking
// i18n statusCard.aiTranslationDescription: Translation uses the AI model you chose through OpenRouter, with your key. The post goes to OpenRouter.
// i18n statusCard.connectOpenrouter: Connect OpenRouter
// i18n statusCard.notNow: Not now
// i18n statusCard.policyPublic: public
// i18n statusCard.policyFollowers: followers
// i18n statusCard.policyNobody: nobody
// i18n statusCard.boostQuoteOrShare: Boost, quote or share
// i18n statusCard.removeThisBoostFromBlog: Remove this boost from your blog record
// i18n statusCard.recordBoostOnBlogShort: Record a boost on your blog
// i18n statusCard.shareThisArticle: Share this article
// i18n statusCard.shareDefault: Share
// i18n statusCard.oneHour: 1 hour
// i18n statusCard.oneDay: 1 day
// i18n statusCard.sevenDays: 7 days
// i18n statusCard.forever: forever
// i18n statusCard.mutedServerFailed: Muted locally, but the server mute failed.
// i18n statusCard.blockedServerFailed: Blocked locally, but the server block failed.
// i18n statusCard.deletePostConfirm: Delete this post?
// i18n statusCard.deleteRedraftConfirm: Delete this post and re-draft it?
// i18n statusCard.todoSaved: Saved as a to-do in your drafts. Nothing was posted.
// i18n statusCard.actionFailureBluesky: Couldn't {{verb}} on Bluesky — your link may have expired. Re-link in Settings → Connections.
// i18n statusCard.actionFailure: Couldn't {{verb}} — try again.
// i18n statusCard.externalLinkSaved: External link saved to Raindrop.io.
// i18n statusCard.postSavedToRaindrop: Post saved to Raindrop.io.
// i18n statusCard.raindropBookmarkFailed: Raindrop.io couldn't save that bookmark.
// i18n statusCard.translateAnyway: Translate anyway?
// i18n statusCard.chain.note: Translated from {{from}} by {{engine}} · machine translation, so treat the wording as approximate
// i18n statusCard.chain.noteAutomatic: Translated from {{from}} by {{engine}} · automatic
// i18n statusCard.chain.change: Wrong language?
// i18n statusCard.chain.downloading: Downloading this browser's language model… {{percent}}%
// i18n statusCard.chain.connectors: Turn on free translators
// i18n statusCard.chain.pickSource: Translate from which language?
// i18n statusCard.chain.pickSourceHint: We could not tell which language this post is in, and its own label says it is already in yours.
// i18n statusCard.chain.pickSourceLabel: Language of the post
// i18n statusCard.chain.pickSourcePlaceholder: Choose a language
// i18n statusCard.chain.failed: Couldn't translate this post.
// i18n statusCard.chain.wrongTag: {{engine}} would translate from the post's label, which looks wrong
// i18n statusCard.chain.noProvider: {{engine}} has no translator set up
// i18n statusCard.chain.unsupported: {{engine}} doesn't translate {{from}} → {{to}}
// i18n statusCard.chain.needsDownload: {{engine}} needs to download {{from}} → {{to}} first; press 🌐 again
// i18n statusCard.chain.budget: {{engine}} has used today's limit ({{limit}})
// i18n statusCard.chain.tried: {{engine}} couldn't translate it
// i18n statusCard.sameLanguageNotice: This post appears to be in {{target}}.
// i18n statusCard.translationLimit: You've used today's {{engine}} translation limit ({{limit}}). It resets at midnight, or you can raise it in Settings → Internationalization.
// i18n statusCard.modelTranslateFailed: The model couldn't translate this.

/**
 * Everything on a card that owns its own clicks.
 *
 * Used by {@link StatusCard.onCardClick} to tell "the user clicked the card" from
 * "the user clicked a thing that happens to be on the card". Kept as one
 * selector so the list is reviewable in one place: anything added to a card that
 * responds to a click needs to be reachable from here, and the generic entries
 * (`button`, `a`, `[role="button"]`) already cover almost everything by
 * construction.
 */
const INTERACTIVE_SELECTOR = [
  'a',
  'button',
  'input',
  'select',
  'textarea',
  'label',
  'summary',
  'details',
  'video',
  'audio',
  '[role="button"]',
  '[role="link"]',
  // The media thumbnails, the sensitive-content reveal and the alt-text rows are
  // all real `<button>`s, so `button` above already covers them. These are the
  // container blocks whose padding is *theirs* rather than the card's — clicking
  // the gap between two poll options should not navigate away from the poll.
  '.media',
  '.poll',
  '.ai-translation',
  '.quote-card',
  'app-account-hover-card',
].join(',');

interface MastodonPostRef {
  url: string;
  server: string;
  id: string;
}

/** Recognise the public URL shapes emitted by Mastodon and compatible servers. */
function mastodonPostRef(content: string): MastodonPostRef | null {
  const doc = new DOMParser().parseFromString(content, 'text/html');
  for (const anchor of Array.from(doc.querySelectorAll<HTMLAnchorElement>('a[href]'))) {
    try {
      const url = new URL(anchor.href);
      if (!['http:', 'https:'].includes(url.protocol)) continue;
      const id =
        url.pathname.match(/^\/@[^/]+\/(\d+)\/?$/)?.[1] ??
        url.pathname.match(/^\/users\/[^/]+\/statuses\/(\d+)\/?$/)?.[1] ??
        url.pathname.match(/^\/statuses\/(\d+)\/?$/)?.[1];
      if (id) return { url: anchor.getAttribute('href')!, server: url.origin, id };
    } catch {
      // A malformed href remains an ordinary link.
    }
  }
  return null;
}

/** The failure-message line for each reason an engine gave up ("off" etc. are not listed). */
const CHAIN_REASON_KEYS: Record<SkipReason, string> = {
  off: 'statusCard.chain.tried',
  'no-server': 'statusCard.chain.tried',
  'auto-excluded': 'statusCard.chain.tried',
  'wrong-tag': 'statusCard.chain.wrongTag',
  'no-provider': 'statusCard.chain.noProvider',
  unsupported: 'statusCard.chain.unsupported',
  'needs-download': 'statusCard.chain.needsDownload',
  budget: 'statusCard.chain.budget',
  failed: 'statusCard.chain.tried',
};

@Component({
  selector: 'app-status-card',
  imports: [
    MbLanguagePicker,
    CompactLinksPipe,
    LinkedText,
    SearchExcerptView,
    StatusReactions,
    MisskeyCompose,
    MbHelp,
    ExternalPlayerHost,
    NgTemplateOutlet,
    NgComponentOutlet,
    MbButton,
    QuoteDialog,
    HighlightCode,
    CodeMenuItems,
    PostPermissions,
    MbMenuItem,
    MbToolbar,
    MbToolbarButton,
    CustomEmojiPipe,
    MbNotice,
    MbBadge,
    MbPostActions,
    MbPostAction,
    MbActionCount,
    MbPostActionLabel,
    PollResults,
    PrivateLikeButton,
    RouterLink,
    AccountHoverCard,
    ReportDialog,
    PostEmbedDialog,
    StatusEditDialog,
    MbDialog,
    PostFilterMenu,
    MediaDownloadMenuItem,
    AccountListDialog,
    BlueskyPostControlsDialog,
    QuotesDialog,
    HistoryDialog,
    FormsModule,
    Compose,
    BskyReply,
    HumanTimePipe,
    Lightbox,
    VideoPlayer,
    VerifiedBadge,
    NgOptimizedImage,
    LocalCompose,
    ShareDialog,
    CopyLinkDialog,
    ShareComposeDialog,
    BookmarkProviderDialog,
    PreviewCardComponent,
    SignInPrompt,
    SaveToLibrary,
    TranslocoPipe,
  ],
  templateUrl: './status-card.html',
  styleUrl: './status-card.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  host: {
    // Wellness hides counts with global CSS keyed on <html>; this marks the
    // cards that show them anyway (see `revealCounts`).
    '[attr.data-counts-shown]': 'revealCounts() ? "" : null',
  },
})
export class StatusCard {
  /**
   * Show engagement counts even when Wellness hides them in feeds. The thread
   * page sets it on its focused post: opening a post is the tap that reveals
   * its numbers, the way Mastodon keeps stats on the post page.
   */
  readonly revealCounts = input(false);
  protected wellness = inject(Wellness);

  /** "Copy link": mawkingbird.com links to the post and its author (see deep-links.ts). */
  protected copyLinkOpen = signal(false);
  protected postCopyLink = computed(() => postDeepLink(this.display, this.server.baseUrl()));
  protected accountCopyLink = computed(() =>
    accountDeepLink(
      this.display.account,
      this.display.provider,
      // A local handle takes its server from the profile URL when the
      // configured server is unknown.
      homeServerFor(this.display, this.server.baseUrl()) ?? serverHost(this.display.account.url),
    ),
  );
  protected hasCopyLink = computed(() => !!this.postCopyLink() || !!this.accountCopyLink());
  protected openCopyLink(event: Event): void {
    this.closeMenu(event);
    this.copyLinkOpen.set(true);
  }

  protected permissionsOpen = signal(false);
  protected permissionsBusy = signal(false);
  async applyPermissions(value: PostPermissionsValue): Promise<void> {
    if (this.permissionsBusy()) return;
    this.permissionsBusy.set(true);
    const scope = accountScopeSuffix();
    this.actionError.set(null);
    try {
      let status = this.display;
      if (
        value.quoteApprovalPolicy &&
        value.quoteApprovalPolicy !== status.quote_approval_policy &&
        status.visibility !== 'private' &&
        status.visibility !== 'direct'
      ) {
        status = await firstValueFrom(
          this.api.setInteractionPolicy(status.id, value.quoteApprovalPolicy),
        );
        this.changed.emit(status);
      }
      if (scope !== accountScopeSuffix()) throw new Error('Account changed');
      if (!!value.muteNotifications !== !!status.muted) {
        status = await firstValueFrom(
          value.muteNotifications
            ? this.api.muteStatus(status.id)
            : this.api.unmuteStatus(status.id),
        );
        this.changed.emit(status);
      }
      this.permissionsOpen.set(false);
    } catch {
      this.actionError.set(this.transloco.translate('statusCard.permissionsFailed'));
    } finally {
      this.permissionsBusy.set(false);
    }
  }

  // i18n statusCard.audioActions: Audio actions
  readonly externalHosts = viewChildren(ExternalPlayerHost);
  readonly showMedia = input(true);
  // i18n statusCard.openInRadio: Play in Radio
  // i18n statusCard.saveSingle: Save single
  // Radio only continues through sources that report their end; other players stay inline.
  readonly radioPost = computed(() => {
    const post = this.display;
    if (!['public', 'unlisted'].includes(post.visibility) || !this.playlistable()) return null;
    return playablePostUrl(post.url);
  });
  /**
   * The public link "Save single" keeps: any post with a recording, including
   * players that only play inline. Radio's own result lists keep posts directly.
   */
  readonly singlePost = computed(() => {
    const post = this.display;
    if (!['public', 'unlisted'].includes(post.visibility) || !this.listenLink()) return null;
    return playablePostUrl(post.url);
  });
  // i18n statusCard.openInListen: Open in Listen
  /** Listen page parameters for any post with a recording, including inline-only players. */
  readonly listenLink = computed(() => {
    const post = this.display;
    const audio =
      post.media_attachments.some((media) => media.type === 'audio') ||
      linkedAudio(post).length > 0 ||
      locItems(post).length > 0 ||
      this.externalPlayers().some(
        (media) => media.type === 'audio' && (!!media.embed || media.externalOnly),
      ) ||
      youtubeAudio(post).length > 0 ||
      this.musicVideos();
    return audio ? listenParams(post, this.server.baseUrl()) : null;
  });
  private readonly radioHandoff = inject(RadioHandoff);
  protected offerRadio(): void {
    this.radioHandoff.offer(this.display);
  }
  // i18n statusCard.linkedAudio: Linked audio: {{name}}
  /** Linked audio files no provider player already covers, with a readable name. */
  protected readonly linkedFiles = computed(() =>
    linkedAudio(this.display)
      .filter((item) => !externalMedia(item.link))
      .map((item) => ({ ...item, name: linkedName(item.media.url) })),
  );
  readonly playlistable = computed(
    () =>
      this.display.media_attachments.some((media) => media.type === 'audio') ||
      linkedAudio(this.display).length > 0 ||
      locItems(this.display).length > 0 ||
      this.externalPlayers().some(
        (media) => media.type === 'audio' && media.controllable && !!media.embed,
      ) ||
      // Any YouTube link plays in Radio as audio when the reader picks the post.
      youtubeAudio(this.display).length > 0 ||
      this.musicVideos(),
  );
  /** Native does not forward Bluesky's video stream yet (spec/native-transport-gaps.md). */
  private readonly streams = inject(RUNTIME_POLICY).hostedServices;
  /** A Bluesky music post's own video, which Radio plays as audio. */
  private musicVideos(): boolean {
    return this.streams && blueskyMusicVideos(this.display).length > 0;
  }

  private readonly services = inject(ProviderPreferences);
  /** Players the listener's service preferences leave, best first. */
  protected externalPlayers = computed(() =>
    this.services.arrange(postExternalMedia(this.display).filter((s) => s.provider !== 'youtube')),
  );
  protected additionalYoutube = computed(() =>
    postExternalMedia(this.display)
      .filter(
        (source) =>
          source.provider === 'youtube' &&
          source.key !== this.youtubeVideo()?.key &&
          !this.display.media_attachments.some((media) => attachmentSource(media)),
      )
      .map((source) => youtubeSource(source.url))
      .filter((source): source is VideoSource => source !== null),
  );
  protected attachmentVideo = attachmentSource;
  protected safeMediaUrl = mediaUrl;
  protected youtubeVideo = computed(() =>
    this.display.media_attachments.some((media) => attachmentSource(media))
      ? null
      : statusVideo(this.display),
  );
  protected mediaContext = computed(() => ({
    status: this.display,
    server: this.server.baseUrl(),
  }));
  protected videoWatch(source: VideoSource, attachmentId?: string): Record<string, string> {
    return watchParams(this.display, source, this.server.baseUrl(), attachmentId);
  }
  private readonly dialogs = inject(AppDialogs);

  private api = inject(Api);
  protected auth = inject(Auth);
  private prefs = inject(ClientPrefs);
  private screenShare = inject(ScreenShare);
  protected readerPaper = computed(() =>
    this.prefs.feedReader() ? this.prefs.readerTheme() : null,
  );
  protected readerColors = computed(() => {
    const paper = this.readerPaper();
    return paper && paper !== 'app' ? READER_THEMES[paper] : null;
  });
  /** Accounts whose CWs and sensitive flags this viewer has opted out of. */
  private trusted = inject(TrustedAccounts);
  /** Resolves the "everyone I follow" trust levels; read for its revision. */
  private followTrust = inject(FollowTrust);
  /** For "Save as to-do", which parks a local draft rather than publishing. */
  private drafts = inject(Drafts).forCurrentAccount();
  private actions = inject(StatusActions);
  private misskeyApi = inject(MisskeyApi);
  private router = inject(Router);
  private mutedPosts = inject(MutedPosts);
  private localMod = inject(LocalModeration);
  private authorModeration = inject(AuthorModeration);
  private visibility = inject(StatusVisibility);
  protected capabilities = inject(AnonymousCapabilities);
  private hugo = inject(HugoSettings);
  private posse = inject(PosseQueue);
  private anonymousBookmarks = inject(AnonymousBookmarks);
  private anonymousPublic = inject(AnonymousPublicApi);
  private blueskyApi = inject(BlueskyApi);
  private blueskySession = inject(BlueskySession);
  private blueskyControls = inject(BlueskyPostControls);
  private blueskyModeration = inject(BlueskyModeration);
  private blueskyFeeds = inject(BlueskyFeeds);

  /** The open Bluesky controls dialog's starting value, or null when closed. */
  protected readonly bskyControls = signal<BskyPostControlsValue | null>(null);
  protected readonly bskyControlsBusy = signal(false);
  protected readonly bskyControlsError = signal('');
  /** Set after this session hid or showed the reply; Bluesky does not say which it is. */
  protected readonly bskyReplyHidden = signal(false);
  protected readonly quotesOpen = signal(false);

  /** Set when the post came from a feed that takes "show more / less like this". */
  protected get bskyFeedFeedback(): BskyRef['feedFeedback'] {
    return this.blueskySession.linked() ? this.blueskyQuoteRef?.feedFeedback : undefined;
  }

  sendFeedFeedback(more: boolean, event: Event): void {
    this.closeMenu(event);
    const ref = this.blueskyQuoteRef;
    if (!ref?.feedFeedback) return;
    this.blueskyFeeds.sendFeedback(ref.feedFeedback, ref.uri, more).subscribe({
      next: () => this.feedFeedbackSent.set(more ? 'more' : 'less'),
      error: () => this.actionError.set(this.transloco.translate('statusCard.feedFeedbackFailed')),
    });
  }

  protected get blueskySessionLinked(): boolean {
    return this.blueskySession.linked();
  }

  async toggleBskyThreadMuted(event: Event): Promise<void> {
    this.closeMenu(event);
    const ref = this.blueskyQuoteRef;
    if (!ref) return;
    const muted = !this.bskyThreadMuted();
    try {
      await this.blueskyModeration.setThreadMuted(ref.replyRoot.uri, muted);
      this.bskyThreadMuted.set(muted);
    } catch {
      this.actionError.set(this.transloco.translate('statusCard.bskyControlsFailed'));
    }
  }

  /** Quoted at least once, on a network whose quotes this client can list. */
  protected get showQuotesCount(): boolean {
    return (
      (this.display.quotes_count ?? 0) > 0 &&
      ((!this.foreign && this.capabilities.canUseServerActions) ||
        this.display.provider === 'bluesky')
    );
  }

  openQuotes(event: Event): void {
    event.stopPropagation();
    this.quotesOpen.set(true);
  }
  private raindrop = inject(RaindropSession);
  private server = inject(Server);
  private transloco = inject(TranslocoService);
  protected get countLocale(): string {
    return this.transloco.getActiveLang();
  }
  /**
   * Gives the `translate()` calls in the computeds here a dependency on the
   * loaded dictionary. Without it, a label built before the fetch lands keeps
   * the raw key forever. See {@link TranslatedText}.
   */
  private i18n = inject(TranslatedText);

  /** Pictures render only when images are on and feed reader mode is off. */
  readonly textFocus = input(false);
  readonly partyTagsEnabled = input(false);
  readonly partyTagAdded = output<string>();
  protected postTags = computed(() => statusHashtags(this.status()));
  protected canMuteTags = computed(() => this.auth.kind() === 'mastodon' && !!this.auth.token());
  /** This post as a one-item list for the download dialog, or null when it has no media. */
  protected downloadable = computed(() =>
    hasDownloadableMedia(this.status()) ? [this.status()] : null,
  );
  private readonly dataSaver = inject(DataSaver);
  /**
   * Read once, when the card is created: a card whose pictures already loaded
   * keeps them if data saving is then turned on, and a card created while
   * saving data stays text-first until the reader asks (see DataSaver).
   */
  private readonly savingData = this.dataSaver.active();
  protected readonly imagesForced = signal(false);
  private readonly imagesWanted = computed(
    () => !this.textFocus() && this.prefs.showImages() && !this.prefs.feedReader(),
  );
  private readonly mediaPolicy = inject(MediaPolicy);
  /**
   * A screen's media override (Lite's load-control bar), followed live so the
   * reader's choice applies to the posts already on screen. Without one, the
   * data-saver snapshot above decides.
   */
  protected readonly mediaOverride = this.mediaPolicy.override;
  protected imagesVisible = computed(() => {
    if (!this.imagesWanted()) return false;
    if (this.imagesForced()) return true;
    const override = this.mediaOverride();
    if (!override) return !this.savingData;
    if (override.pictures === 'on') return true;
    if (override.pictures === 'off') return false;
    // Tap to load: pictures this tab already fetched cost nothing to show.
    return (
      this.pictureUrls().length > 0 &&
      this.pictureUrls().every((url) => this.mediaPolicy.wasLoaded(url))
    );
  });
  /** Pictures the reader wants but the data saver or Lite's bar is holding back. */
  protected imagesHeldBack = computed(
    () => this.imagesWanted() && !this.imagesVisible() && this.mediaOverride()?.pictures !== 'off',
  );
  /** Author pictures; initials stand in when a screen turned them off. */
  protected avatarsShown = computed(() => this.mediaOverride()?.avatars !== false);
  protected readonly previewsForced = signal(false);
  /**
   * Inline YouTube players: with a screen override they follow its previews
   * choice (a video is not a picture); otherwise the images preference, as before.
   */
  protected playersShown = computed(() =>
    this.mediaOverride() ? this.previewsShown() : this.imagesVisible(),
  );
  /** Video and audio players; a Play button stands in until pressed when a screen turned them off. */
  protected previewsShown = computed(
    () => this.mediaOverride()?.previews !== false || this.previewsForced(),
  );

  /** The picture URLs this card would load: attachment previews and the link card image. */
  private readonly pictureUrls = computed(() => {
    const display = this.display;
    const urls = display.media_attachments
      .filter((m) => m.type === 'image' || m.preview_url)
      .map((m) => m.preview_url || m.url);
    if (!display.media_attachments.length && display.card?.image) urls.push(display.card.image);
    return urls;
  });

  protected notePictureLoaded(url: string | null | undefined): void {
    this.mediaPolicy.noteLoaded(url);
  }

  protected showPreviews(event: Event): void {
    event.stopPropagation();
    this.previewsForced.set(true);
  }

  protected initial(account: { display_name?: string; username?: string }): string {
    const name = (account.display_name || account.username || '?').trim();
    return [...name][0]?.toUpperCase() ?? '?';
  }

  protected showHeldImages(event: Event): void {
    event.stopPropagation();
    this.imagesForced.set(true);
  }

  /**
   * Icon standing in for one attachment when images are off. Mastodon's media
   * types are image / video / gifv / audio / unknown; picking a matching glyph
   * keeps the text-only list honest about what is actually being hidden.
   */
  protected mediaIcon(media: MediaAttachment): string {
    switch (media.type) {
      case 'video':
      case 'gifv':
        return '🎬';
      case 'audio':
        return '🔊';
      default:
        return '🖼️';
    }
  }

  /** ⭐ or ❤️, per the Mockingbird Blue preference. */
  protected favIcon = computed(() => (this.prefs.favStyle() === 'heart' ? '❤️' : '⭐'));

  /** post/boost vs tweet/retweet wording, per the Mockingbird Blue preference. */
  protected words = inject(Terminology).words;
  protected countWords = computed(() => {
    this.i18n.version();
    const words = this.words();
    if (this.transloco.getActiveLang() !== 'ko') return words;
    const boost = this.transloco.translate('pages.profile.media.boost');
    return { ...words, boosts: boost, BoostedBy: boost };
  });
  /** Internal POSSE queue value; not interface text. */
  protected readonly repostKind: PosseKind = 'repost';

  /**
   * The card renders as nothing when the viewer hid this specific post ("mute
   * this post") or has locally blocked/muted its author. Reading the moderation
   * signals here means the card disappears the moment the viewer acts.
   */
  protected mutedLocally = computed(() => this.visibility.mutedLocally(this.status()));
  /** Screen share mode keeps posts with a narrower audience off the screen. */
  protected screenHidden = computed(() => this.screenShare.hides(this.status()));

  /** Whether the viewer has locally blocked this card's author. */
  protected authorBlockedLocally = computed(() => {
    this.localMod.entries();
    return this.localMod.isBlocked(this.display.account);
  });

  /** Whether the viewer has locally muted this card's author. */
  protected authorMutedLocally = computed(() => {
    this.localMod.entries();
    return this.localMod.isMuted(this.display.account);
  });

  /** Minimal markdown (bold/italic/code/headers) applied to the body HTML. */
  protected md = applyMinimalMarkdown;

  readonly status = input.required<Status>();
  /** Off where re-recording would reorder the list being read (the History tab). */
  readonly recordHistory = input(true);
  /**
   * Which timeline this card renders in — content filters are scoped per
   * context (a filter can apply to home but not threads, say).
   */
  readonly filterContext = input<FilterContext>('home');
  /** Thread view turns this on: show which app the post was made with. */
  readonly showSource = input(false);
  /**
   * Search results pass the query's terms: a very long post then shows its
   * opening plus the matching passages until the reader expands it. Null
   * (everywhere else) always shows the whole post.
   */
  readonly excerptTerms = input<readonly string[] | null>(null);
  protected excerptExpanded = signal(false);
  /** The compact form, or null when the post is shown whole. */
  protected excerpt = computed(() => {
    const terms = this.excerptTerms();
    if (!terms || this.excerptExpanded() || this.translation() || this.appendMode()) return null;
    return searchExcerpt(this.display.content, terms);
  });

  protected expandExcerpt(event: Event): void {
    event.stopPropagation();
    this.excerptExpanded.set(true);
  }
  readonly changed = output<Status>();
  /** Emitted when the user deletes this status, so containers can drop it. */
  readonly deleted = output<Status>();
  /** Emitted with the newly-created reply when the user replies inline. */
  readonly replied = output<Status>();
  /** Emitted with a new quote post: a post of the viewer's own, not a reply. */
  readonly quoted = output<Status>();
  /** Emitted when a post was deleted and reposted, so containers swap it in place. */
  readonly replaced = output<StatusReplacement>();
  /** Off where the container lists replies itself (thread views). */
  readonly showOwnReplies = input(true);
  /**
   * The thread page answers its focused post with its own composer, outside
   * this card: it needs to know when the post is shown in translation so it
   * can warn there too. Null when it is not.
   */
  readonly translatedFrom = output<{ language: string } | null>();
  private emitTranslatedFrom = effect(() => {
    this.translatedFrom.emit(this.replyTranslatedFrom());
  });

  /** A legacy quote represented only by a Mastodon post URL in the body. */
  private linkQuote = signal<Status | null>(null);
  private linkQuoteUrl = signal<string | null>(null);
  private resolveLinkQuote = effect((onCleanup) => {
    const display = this.display;
    const ref = display.quote ? null : mastodonPostRef(display.content);
    this.linkQuote.set(null);
    this.linkQuoteUrl.set(null);
    if (!ref || ref.url === display.url) return;
    const subscription = this.anonymousPublic
      .getStatus({ server: ref.server, id: ref.id, originalUrl: ref.url })
      .subscribe({
        next: (status) => {
          this.linkQuote.set(status);
          this.linkQuoteUrl.set(ref.url);
        },
        error: () => undefined,
      });
    onCleanup(() => subscription.unsubscribe());
  });

  // Inline composers (reply / quote), shown beneath the status when toggled.
  private actionContext = computed(
    () => {
      const post = this.reposted() ?? this.status().reblog ?? this.status();
      return {
        id: postRouteId(post),
        viewer: this.auth.identityKey(),
        did: post.provider === 'bluesky' ? this.blueskySession.session()?.did : null,
      };
    },
    { equal: (a, b) => a.id === b.id && a.viewer === b.viewer && a.did === b.did },
  );
  protected replying = linkedSignal({ source: this.actionContext, computation: () => false });
  protected readonly directReplyText = computed(() => {
    const post = this.display;
    if (post.visibility !== 'direct') return '';
    const handles = [...directParticipants(post, this.auth.account()?.id).values()];
    return handles.map((h) => '@' + h + ' ').join('');
  });
  protected quoting = signal(false);
  protected showShare = signal(false);
  /** Text highlighted when 🔁 was pressed; see {@link openRepost}. */
  protected shareQuote = signal('');
  /** A composer the share dialog asked for, rendered inline beneath the post. */
  protected shareCompose = signal<ComposeShareRequest | null>(null);

  /**
   * Page 1 of the repost dialog: what this reader can do on the post's own
   * network. Null when there is nothing (Anonymous, a feed item), and the
   * dialog then opens straight on page 2, the share destinations, so the 🔁
   * there behaves exactly as the old "Share elsewhere" button did.
   */
  protected repostOptions(): RepostOptions | null {
    const boost = this.caps.reblog ? (this.display.reblogged ? 'undo' : 'boost') : null;
    const quote = this.canQuote;
    return boost || quote ? { boost, quote } : null;
  }

  /** Whether the bar shows a 🔁 at all: something on page 1, or a link to share. */
  hasRepostControl(): boolean {
    return !!this.repostOptions() || !!this.display.url;
  }

  /** Whether the boost count opens the list of who boosted, or is just a number. */
  protected boostCountIsList(): boolean {
    return (
      (this.capabilities.canUseServerActions && !this.foreign) ||
      this.display.provider === 'bluesky'
    );
  }

  /** Lit when boosted, or when a feed item's boost is recorded for the blog. */
  protected repostActive(): boolean {
    return this.display.reblogged || (this.posseOnly() && this.posseQueued(this.repostKind));
  }

  /** Label and tooltip for the 🔁 control: it always opens the dialog now. */
  protected readonly shareButtonLabel = computed(() => {
    this.i18n.version();
    if (this.repostOptions()) return this.transloco.translate('statusCard.boostQuoteOrShare');
    return this.transloco.translate(
      isFeedItem(this.display) ? 'statusCard.shareThisArticle' : 'statusCard.shareElsewhere',
    );
  });

  // --- content warnings ---

  /** A thread can coordinate its folds without changing feed-wide preferences. */
  readonly threadCwOpen = input<boolean | null>(null);
  readonly cwToggled = output<boolean>();

  /** CW revealed by the viewer; resets whenever a different status is bound. */
  protected cwOpen = linkedSignal({ source: this.status, computation: (): boolean | null => null });
  /** Feedback this card already sent to its feed; resets with the status. */
  protected feedFeedbackSent = linkedSignal({
    source: this.status,
    computation: (): 'more' | 'less' | null => null,
  });

  /** Bluesky's thread mute, as the AppView reported it, until toggled here. */
  protected readonly bskyThreadMuted = linkedSignal({
    source: this.status,
    computation: (status) =>
      !!((status.reblog ?? status).providerRef as BskyRef | undefined)?.threadMuted,
  });

  /** The CW label to show (a translation may carry its own spoiler text). */
  protected spoilerText = computed(
    () => this.translation()?.spoiler_text || this.display.spoiler_text,
  );

  /**
   * True when the CW should start open because of who wrote it.
   *
   * `display.account` rather than the booster: trust is about whose judgement
   * you're relaxing, and a boost carries someone else's content. Reads the
   * service's signal so trusting someone re-renders their cards immediately.
   */
  protected authorTrustedForCw = computed(() => {
    this.trusted.entries();
    this.followTrust.revision();
    return this.trusted.cwExpanded(this.display.account, this.booster);
  });

  /**
   * True while the body (text, media, poll, quote) hides behind the CW.
   * Reader mode means "I want to read it": CWs render pre-expanded, and so do
   * the CWs of a trusted author.
   */
  protected cwCollapsed = computed(
    () =>
      this.replyGuyCollapsed() ||
      (!!this.spoilerText() &&
        !(
          this.threadCwOpen() ??
          this.cwOpen() ??
          (this.prefs.feedReader() || this.authorTrustedForCw())
        )),
  );

  toggleCw(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.setCwOpen();
  }

  private setCwOpen(): void {
    const open = this.cwCollapsed();
    this.cwOpen.set(open);
    this.cwToggled.emit(open);
  }

  // --- reply-guy controls (accounts/reply-guys.ts) ---

  protected replyGuys = inject(ReplyGuys);

  /**
   * How this card treats an author the reader does not follow. Set by the
   * thread (replies) and nowhere else: a feed is people you chose already.
   */
  readonly replyGuy = input<ReplyGuyMode>('off');

  /**
   * The mode, once the networks that have no follow graph here are ruled out.
   * Never `chip`/`guard` on a card that would make a lookup it can't trust:
   * another server's ids, RSS, Twitter mirrors, local practice posts.
   */
  private replyGuyMode = computed<ReplyGuyMode>(() => {
    const mode = this.replyGuy();
    if (mode === 'off' || this.isLocalPractice || this.remoteMastodonReadOnly) return 'off';
    const provider = this.display.provider ?? 'mastodon';
    return ['mastodon', 'bluesky', 'misskey'].includes(provider) ? mode : 'off';
  });

  /** "You don't follow" beside the handle. Only on a definite answer. */
  protected replyGuyChip = computed(
    () => this.replyGuyMode() !== 'off' && this.replyGuys.notFollowed(this.display.account),
  );

  /** One click shows the reply; resets when a different status is bound. */
  protected replyGuyRevealed = linkedSignal({ source: this.status, computation: () => false });

  /**
   * The virtual content warning: the post has none of its own, but it is a
   * reply in the reader's conversation from someone they don't follow. Hidden
   * behind one click, never removed. Content-warning trust does not open it,
   * and neither does a thread opening its CWs together: those are about what
   * a post says, this is about who is saying it.
   */
  protected replyGuyCollapsed = computed(
    () =>
      this.replyGuyMode() === 'guard' &&
      this.replyGuys.cwOn() &&
      !this.replyGuyRevealed() &&
      this.replyGuys.notFollowed(this.display.account),
  );

  /** This post invites the crowd (a hashtag), so its quotes aren't guarded. */
  protected displayTagged = computed(() => hasHashtags(this.display));

  revealReplyGuy(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.replyGuyRevealed.set(true);
  }

  /**
   * Set while replying to, or quoting, someone who doesn't follow the reader.
   * Read only inside the open composer, so a feed of cards asks nothing.
   */
  protected notFollowedByAuthor = computed(
    () => !this.isOwn() && this.replyGuys.followsMe(this.display.account) === false,
  );

  // --- sensitive media ---

  /** Viewer clicked through the sensitive-media blur; resets per status. */
  private sensitiveRevealed = linkedSignal({ source: this.status, computation: () => false });

  /** True when this author's sensitive media should render unblurred. */
  protected authorTrustedForSensitive = computed(() => {
    this.trusted.entries();
    this.followTrust.revision();
    return this.trusted.sensitiveShown(this.display.account, this.booster);
  });

  /**
   * True while media should sit behind a "sensitive content" blur. A CW already
   * gates the whole body, so we only blur when the post is flagged sensitive but
   * carries no spoiler text — and only until the viewer reveals it, or unless
   * the author is trusted.
   */
  protected mediaBlurred = computed(
    () =>
      this.visibility.mediaSensitive(this.display) &&
      !this.spoilerText() &&
      !this.sensitiveRevealed() &&
      !this.authorTrustedForSensitive(),
  );

  revealSensitive(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.sensitiveRevealed.set(true);
  }

  /** Older cached poll payloads may omit own_votes; treat them as no selected options. */
  protected pollOwnVote(poll: Poll, index: number): boolean {
    const ownVotes = (poll as Partial<Poll>).own_votes;
    return Array.isArray(ownVotes) && ownVotes.includes(index);
  }

  // --- content filters (server-computed `filtered`, applied client-side) ---

  /** Matched filters that apply in this timeline's context. */
  private activeFilters = translatedComputed<FilterResult[]>(() =>
    this.visibility.activeFilters(this.status(), this.filterContext()),
  );

  /** A hide-action filter matched: the post renders as nothing at all. */
  protected hiddenByFilter = computed(() =>
    this.activeFilters().some((r) => r.filter.filter_action === 'hide'),
  );

  /** Viewer clicked "Show anyway" on a warn filter; resets per status. */
  protected filterOverridden = linkedSignal({ source: this.status, computation: () => false });

  /**
   * A warn-action filter matched and hasn't been overridden: show the stub.
   * Reader mode expands these too (hide-action filters still hide outright).
   */
  protected filterCollapsed = computed(
    () =>
      !this.hiddenByFilter() &&
      !this.filterOverridden() &&
      !this.prefs.feedReader() &&
      this.activeFilters().some((r) => r.filter.filter_action === 'warn'),
  );

  /** "Filtered: <titles>" label for the collapsed stub. */
  protected filterTitles = computed(() =>
    [
      ...new Set(
        this.activeFilters()
          .filter((r) => r.filter.filter_action === 'warn')
          .map((r) => r.filter.title),
      ),
    ].join(', '),
  );

  showFiltered(event: Event): void {
    event.stopPropagation();
    this.filterOverridden.set(true);
  }

  protected readonly quotePolicies = QUOTE_POLICIES;

  protected quotePolicyLabel(policy: (typeof QUOTE_POLICIES)[number]): string {
    const suffix = policy[0].toUpperCase() + policy.slice(1);
    return this.transloco.translate(`statusCard.policy${suffix}`);
  }

  // i18n statusCard.dialogLoadFailed: Reload this page to open this view.
  // i18n reportForm.loadFailed: Reload this page to open the report form.
  protected showReport = signal(false);
  protected reported = signal(false);
  /** The "Embed post" portable-HTML dialog. */
  protected showEmbed = signal(false);
  protected readonly speech = inject(SpeechReader);

  protected editing = signal(false);
  protected editText = signal('');
  protected saving = signal(false);

  // Translation: held locally; null means "showing original".
  protected translation = signal<Translation | null>(null);
  protected translating = signal(false);

  /** Body HTML with mobile-safe bare-link labels and a resolved quote URL removed. */
  protected renderedContent = computed(() =>
    compactContentLinks(
      this.md(this.translation()?.content ?? this.display.content),
      this.linkQuoteUrl(),
    ),
  );

  // Poll voting state (selected option positions before submitting).
  protected pollSelection = signal<number[]>([]);

  // Dialogs.
  protected accountListMode = signal<AccountListMode | null>(null);
  protected showHistory = signal(false);
  protected showPolicyMenu = this.permissionsOpen;

  // Image lightbox: the index of the attachment being viewed, or null when closed.
  protected lightboxIndex = signal<number | null>(null);

  /** Whether the logged-in user owns the displayed status (can edit/delete). */
  /**
   * Whether the viewer wrote this post. A Bluesky post is theirs when the
   * linked Bluesky account wrote it, whatever the app is signed in as: a
   * Mastodon or Anonymous account with a Bluesky connector owns its Bluesky
   * posts too, and needs delete, pin and reply controls on them.
   */
  protected isOwn = computed(() => {
    if (this.display.provider === 'bluesky') {
      const did = this.blueskySession.session()?.did;
      return !!did && this.display.account.id === `bsky:${did}`;
    }
    return !this.capabilities.active && this.display.account.id === this.auth.account()?.id;
  });

  /** True when this status quotes one of the viewer's own statuses (revocable). */
  protected canRevokeQuote = computed(() => {
    const q = this.display.quote?.quoted_status;
    return (
      !this.capabilities.active &&
      !!q &&
      q.account.id === this.auth.account()?.id &&
      this.display.quote?.state === 'accepted'
    );
  });

  /**
   * Mastodon-compatible per-status shortcuts, active while the card is
   * focused (j/k in Hotkeys moves focus here). Handled keys stop propagating
   * so the global handler never doubles up.
   */
  onCardKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const target = event.target as HTMLElement;
    const tag = target.tagName.toLowerCase();
    if (['input', 'textarea', 'select'].includes(tag) || target.isContentEditable) {
      return;
    }
    const key = event.key.toLowerCase();
    if (['a', 'button', 'label'].includes(tag) && key === 'enter') {
      return;
    }
    if (this.handleCardKey(key, event)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  private handleCardKey(key: string, event: Event): boolean {
    switch (key) {
      case 'f':
        if (this.caps.favourite) {
          this.toggleFavourite(event);
        }
        return true;
      case 'b':
        // The dialog, not a boost: one key used to boost silently, and a stray
        // 'b' is the easiest boost to make by mistake.
        this.openRepost(event);
        return true;
      case 'r':
      case 'm':
        if (this.caps.reply) {
          this.toggleReply(event);
        }
        return true;
      case 'q':
        if (this.canQuote) {
          this.toggleQuote(event);
        }
        return true;
      case 'enter':
      case 'o':
        if (this.threadLink) {
          void this.router.navigate(this.threadLink);
        }
        return true;
      case 'p':
        if (this.accountLink) {
          void this.router.navigate(this.accountLink);
        }
        return true;
      case 'e':
        if (!this.cwCollapsed() && !this.mediaBlurred() && this.display.media_attachments?.length) {
          this.lightboxIndex.set(0);
        }
        return true;
      case 'x':
        // Mastodon's shortcut: toggle the content-warning fold.
        if (this.spoilerText()) {
          this.setCwOpen();
        }
        return true;
      default:
        return false;
    }
  }

  openReport(event: Event): void {
    event.stopPropagation();
    if (!this.canReport) {
      return;
    }
    this.showReport.set(true);
  }

  protected get canReport(): boolean {
    return this.display.provider === 'bluesky'
      ? this.blueskySession.linked()
      : this.capabilities.canManageRelationships && !this.foreign;
  }

  protected get canUsePostOwnerActions(): boolean {
    if (this.remoteMastodonReadOnly) return false;
    return this.display.provider === 'bluesky'
      ? this.blueskySession.linked()
      : this.capabilities.canUseServerActions;
  }

  onReported(): void {
    this.showReport.set(false);
    this.reported.set(true);
  }

  /** Mute duration presets for the ••• menu (seconds; null = indefinite). */
  protected readonly muteDurations: { label: string; seconds: number | null }[] = [
    { label: 'statusCard.oneHour', seconds: 3600 },
    { label: 'statusCard.oneDay', seconds: 86400 },
    { label: 'statusCard.sevenDays', seconds: 604800 },
    { label: 'statusCard.forever', seconds: null },
  ];

  /**
   * Close the ••• menu this row sits in. On phones the menu is a bottom sheet
   * that can cover its own ••• trigger, so an explicit row is the dependable way
   * out; elsewhere it is simply next to the trigger. Focus returns to the •••.
   */
  /** Public Mastodon posts can be exported as portable HTML. */
  protected get canEmbed(): boolean {
    return canEmbedPost(this.display);
  }

  /** Browser speech is available and there is something to say. */
  protected get canReadAloud(): boolean {
    if (!this.speech.supported) return false;
    // Cheap test: this runs on every render of every card's menu.
    const post = this.display.reblog ?? this.display;
    return (
      !!post.content?.trim() ||
      !!post.spoiler_text?.trim() ||
      post.media_attachments?.some((m) => !!m.description?.trim())
    );
  }

  protected isReadingAloud(): boolean {
    return this.speech.speaking() === this.display.id;
  }

  /** Read this post aloud, or stop if it is the one being read. */
  toggleReadAloud(event: Event): void {
    this.closeMenu(event);
    if (this.isReadingAloud()) {
      this.speech.stop();
      return;
    }
    const post = this.display.reblog ?? this.display;
    this.speech.speak(
      this.display.id,
      speechText(post, this.transloco.translate('statusCard.imageSpoken')),
      post.language,
    );
  }

  // i18n statusCard.tools.open: More tools…
  // i18n statusCard.tools.title: More tools
  // i18n statusCard.groups.sharing: Links and sharing
  // i18n statusCard.groups.tools: Reading and tools
  // i18n statusCard.groups.filters: Filters and moderation
  // i18n statusCard.groups.permissions: Post permissions
  protected actionsTrigger: HTMLElement | null = null;
  protected toolsOpen = signal(false);

  // i18n statusCard.postAnalytics: Post analytics
  /**
   * Route id for `/statuses/:id/analytics`, or null when the post is not a
   * Mastodon post (a home-server post or an anonymously read public one).
   */
  protected analyticsRouteId = computed<string | null>(() => {
    const post = this.display;
    if (post.provider === 'anonymous-mastodon') return readerRouteId(post);
    const home = post.provider == null || post.provider === 'mastodon';
    return home && /^[A-Za-z0-9_-]+$/.test(post.id) ? post.id : null;
  });

  /** Advanced "Build filter for post…": someone else's post on the signed-in Mastodon server. */

  protected get canFilterPost(): boolean {
    return (
      !this.foreign &&
      !this.isOwn() &&
      !this.remoteMastodonReadOnly &&
      this.capabilities.canManageRelationships
    );
  }

  /** The post joined a server filter: apply it now rather than on the next load. */
  protected onPostFiltered(result: FilterResult): void {
    const status = this.status();
    const add = (s: Status): Status => ({ ...s, filtered: [...(s.filtered ?? []), result] });
    this.changed.emit(status.reblog ? { ...add(status), reblog: add(status.reblog) } : add(status));
  }

  /** Crop thumbnails around the author's focal point rather than the middle. */
  protected thumbPosition(media: MediaAttachment): string | null {
    return objectPosition(focalPointOf(media));
  }

  /**
   * The thumbnail's shape before it loads, from the size the server reports,
   * so a lazily loaded image takes its final height at once instead of pushing
   * the posts below it down when the bytes arrive. Null (no reservation) only
   * when the server sent no size at all.
   */
  protected thumbAspect(media: MediaAttachment): string | null {
    return mediaAspect(media);
  }

  protected openTools(event: Event): void {
    event.stopPropagation();
    this.actionsTrigger = event.currentTarget as HTMLElement;
    this.toolsOpen.set(true);
  }

  openEmbed(event: Event): void {
    this.closeMenu(event);
    this.showEmbed.set(true);
  }

  closeMenu(event: Event): void {
    event.stopPropagation();
    this.toolsOpen.set(false);
  }

  /** Hide this post locally for 30 days (there is no server-side per-post hide). */
  mutePost(event: Event): void {
    event.stopPropagation();
    this.mutedPosts.mute(this.display.id);
  }

  /** Who mutes this author: the Anonymous browser list, or the reader's server. */
  private get moderationTarget(): ModerationTarget {
    return {
      account: this.display.account,
      provider: this.display.provider,
      native: !this.foreign && this.display.provider !== 'bluesky',
    };
  }

  /** Whether any mute/block route exists for this author and reader. */
  protected canModerateAuthor(): boolean {
    return this.authorModeration.route(this.moderationTarget) !== null;
  }

  /**
   * Mute this card's author for `seconds` (null = indefinitely). Anonymous mutes
   * in this browser; a signed-in reader mutes on their own server only, and this
   * visit hides what is already on screen.
   */
  muteAuthorLocally(event: Event, seconds: number | null): void {
    event.stopPropagation();
    this.authorModeration.mute(this.moderationTarget, seconds).subscribe({
      error: () => this.actionError.set(this.transloco.translate('statusCard.mutedServerFailed')),
    });
  }

  /** Block this card's author: in this browser for Anonymous, otherwise on the server. */
  blockAuthorLocally(event: Event): void {
    event.stopPropagation();
    this.authorModeration.block(this.moderationTarget).subscribe({
      error: () => this.actionError.set(this.transloco.translate('statusCard.blockedServerFailed')),
    });
  }

  /** Lift a browser-local block/mute on this card's author. */
  unsuppressAuthorLocally(event: Event): void {
    event.stopPropagation();
    this.localMod.clear(this.display.account);
  }

  /** The full Mastodon editor (text, CW, language, media, poll) is open. */
  protected fullEdit = signal(false);

  startEdit(event: Event): void {
    event.stopPropagation();
    if (this.saving() || this.editing()) return;
    if (!this.display.provider) {
      this.fullEdit.set(true);
      return;
    }
    if (this.display.provider === 'bluesky') {
      const ref = this.display.providerRef as BskyRef;
      this.blueskyApi.getPosts([ref.uri]).subscribe({
        next: ({ posts }) => {
          const post = posts.find((item) => item.uri === ref.uri);
          if (!post || post.author.did !== this.blueskySession.session()?.did) return;
          this.blueskyEdit = { post, operationId: crypto.randomUUID() };
          this.editText.set(post.record.text);
          this.editing.set(true);
        },
        error: () => this.actionError.set(this.transloco.translate('statusCard.replaceFailed')),
      });
      return;
    }
  }

  /** The full editor saved: show the server's version of the post. */
  onEdited(updated: Status): void {
    this.fullEdit.set(false);
    this.changed.emit(updated);
  }

  cancelEdit(): void {
    if (this.saving()) return;
    this.editing.set(false);
    this.blueskyEdit = null;
  }

  private blueskyEdit: { post: BskyPostView; operationId: string } | null = null;

  private async saveBlueskyEdit(text: string): Promise<void> {
    const edit = this.blueskyEdit;
    if (!edit) return;
    this.saving.set(true);
    this.actionError.set(null);
    try {
      const { posts } = await firstValueFrom(this.blueskyApi.getPosts([edit.post.uri]));
      const current = posts.find((post) => post.uri === edit.post.uri);
      if (
        !current ||
        current.cid !== edit.post.cid ||
        current.author.did !== this.blueskySession.session()?.did
      )
        throw new Error('Post changed');
      const { graphemeLength } = await import('../../connections/bluesky/bluesky-facets');
      if (graphemeLength(text) > 300 || new TextEncoder().encode(text).length > 3000) {
        this.actionError.set(this.transloco.translate('statusCard.replaceTooLong'));
        return;
      }
      if (
        !(await this.dialogs.confirm(
          this.transloco.translate('statusCard.replaceConfirm', {
            replies: Math.max(current.replyCount ?? 0, this.display.replies_count),
            reposts: Math.max(current.repostCount ?? 0, this.display.reblogs_count),
            likes: Math.max(current.likeCount ?? 0, this.display.favourites_count),
            quotes: current.quoteCount ?? 0,
          }),
        ))
      )
        return;
      const { replaceBlueskyPost } = await import('../../connections/bluesky/bluesky-replace-post');
      await replaceBlueskyPost(this.blueskyApi, current, text, edit.operationId);
      this.editing.set(false);
      this.blueskyEdit = null;
      this.deleted.emit(this.status());
    } catch {
      this.actionError.set(this.transloco.translate('statusCard.replaceFailed'));
    } finally {
      this.saving.set(false);
    }
  }

  saveEdit(): void {
    const text = this.editText().trim();
    if (!text || this.saving()) {
      return;
    }
    // Only Bluesky edits inline (a replace); Mastodon uses the full editor.
    if (this.display.provider === 'bluesky') {
      void this.saveBlueskyEdit(text);
    }
  }

  async remove(event: Event): Promise<void> {
    event.stopPropagation();
    if (!(await this.dialogs.confirm(this.transloco.translate('statusCard.deletePostConfirm')))) {
      return;
    }
    this.actionError.set(null);
    if (this.display.provider === 'misskey') {
      if (!this.capabilities.canWriteNote(this.display)) return;
      const ref = this.display.providerRef as MisskeyRef;
      this.misskeyApi.deleteNote(ref.noteId).subscribe({
        next: () => this.deleted.emit(this.status()),
        error: () => this.actionError.set(this.actionFailureMessage('delete this post')),
      });
      return;
    }
    if (this.display.provider === 'bluesky') {
      const ref = this.display.providerRef as BskyRef;
      this.blueskyApi.deleteRecord(ref.uri).subscribe({
        next: () => this.deleted.emit(this.status()),
        error: () => this.actionError.set(this.actionFailureMessage('delete this post')),
      });
      return;
    }
    this.api.deleteStatus(this.display.id).subscribe({
      next: () => this.deleted.emit(this.status()),
      error: () => this.actionError.set(this.actionFailureMessage('delete this post')),
    });
  }

  // --- save as to-do ---

  /**
   * Park this post as a to-do: "reply to this later", "write about this later".
   *
   * Saved as a **local draft** quoting the post, not as a published self-post.
   * A `direct` post is a real post on a real server, and one click on a menu
   * should never publish anything — not even to an audience of one. The
   * self-post variant is reachable from /write, deliberately, because choosing
   * "this should follow me between devices" deserves more than a menu item.
   *
   * Works anonymously for the same reason: a local draft needs no server.
   */
  saveAsTodo(event: Event): void {
    event.stopPropagation();
    const vocab = this.prefs.pkmVocabulary();
    const handle = qualifiedHandle(this.display.account);
    const url = this.display.url || '';
    const body = withPkmTag(`Re: @${handle}${url ? ` ${url}` : ''}`, 'todo', vocab);
    const saved = this.drafts.save({
      segments: [body],
      spoilerText: '',
      sensitive: false,
      visibility: this.prefs.defaultVisibility(),
      poll: null,
      quotedStatusId: this.display.id,
      target: 'fedi',
    });
    this.actionNotice.set(
      this.transloco.translate(saved.durable ? 'statusCard.todoSaved' : 'drafts.saveFailed'),
    );
    setTimeout(() => this.actionNotice.set(null), 4000);
  }

  /** Whether the to-do kind has any configured word — an empty list means off. */
  protected todosEnabled(): boolean {
    return this.prefs.pkmVocabulary().todo.length > 0;
  }

  // --- delete & repost ---
  protected redrafting = signal(false);
  protected redraftText = signal('');
  protected redraftSeed = signal<RedraftSeed | undefined>(undefined);
  /** The repost, until the container hands this card another post. */
  private readonly reposted = linkedSignal({
    source: () => this.status(),
    computation: (): Status | null => null,
  });

  /**
   * Delete the post on the server, then reopen its source text in an inline
   * composer so it can be tweaked and reposted (Blue's "edit", the honest way).
   */
  async deleteAndRedraft(event: Event): Promise<void> {
    event.stopPropagation();
    if (
      !(await this.dialogs.confirm(this.transloco.translate('statusCard.deleteRedraftConfirm')))
    ) {
      return;
    }
    this.actionError.set(null);
    const post = this.display;
    const failed = () => this.actionError.set(this.actionFailureMessage('delete this post'));
    this.api.getStatusSource(post.id).subscribe({
      next: (src) =>
        this.api.deleteStatus(post.id).subscribe({
          next: () => {
            this.redraftText.set(src.text);
            this.redraftSeed.set(redraftSeed(post, src));
            this.redrafting.set(true);
          },
          error: failed,
        }),
      error: failed,
    });
  }

  /** The redraft was posted: swap the (already deleted) original for the new status. */
  onRedrafted(status: Status): void {
    this.redrafting.set(false);
    const previous = this.status();
    this.reposted.set(status);
    this.replaced.emit({ previous, next: status });
  }

  /** Redraft abandoned: the original is gone from the server, so drop the card. */
  cancelRedraft(): void {
    this.redrafting.set(false);
    this.deleted.emit(this.status());
  }

  /** Open the image lightbox at the clicked attachment. */
  openLightbox(index: number, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.cwCollapsed()) return;
    if (this.mediaBlurred()) {
      this.sensitiveRevealed.set(true);
      return;
    }
    this.lightboxIndex.set(index);
  }

  /**
   * Whether text was selected when this gesture started.
   *
   * Recorded on `mousedown` because that is the last moment it is knowable: the
   * same event collapses the selection, so `click` always sees an empty one.
   * See {@link onCardClick}.
   */
  private selectionAtMouseDown = false;

  /** Snapshot the selection before the browser clears it. */
  onCardMouseDown(): void {
    this.selectionAtMouseDown = (getSelection()?.toString() ?? '').length > 0;
  }

  /**
   * Open the thread when the click landed on the card's own whitespace.
   *
   * ## Why the card needs this at all
   *
   * Navigation used to hang entirely off the anchor wrapped around the post
   * *text*. That works right up until there is no text: an image-only post is a
   * very common shape, and on one there was literally nothing to click — the
   * picture opens the lightbox, the avatar and display name go to the profile,
   * the action row acts, and every pixel between them did nothing at all.
   *
   * ## Why this is a guard list rather than a handler on the whitespace
   *
   * There is no "whitespace" element to bind to; the gaps are padding and
   * margins belonging to the card and its rows. So the card listens to every
   * click and *declines* the ones that belong to something else. Getting that
   * backwards — navigating unless told not to — is how a card starts eating
   * clicks on its own buttons, so the checks below are deliberately broad:
   *
   * - **Anything interactive**, found by walking up from the target. Buttons,
   *   links, form controls, the poll, the lightbox triggers, the `<details>`
   *   menus. `closest()` rather than checking the target itself, because a
   *   click usually lands on a `<span>` *inside* a button.
   * - **A text selection.** Measured in a real browser: a drag that selects text
   *   fires no `click` at all, so that gesture was never at risk. What remains
   *   is the click that *ends* a selection — text is highlighted, the reader
   *   clicks elsewhere on the card to dismiss it — and there the browser
   *   collapses the selection on `mousedown`, before `click` runs. So the flag
   *   is snapshotted then ({@link selectionAtMouseDown}); reading the live
   *   selection during the click would always see an empty one.
   * - **Modified and non-primary clicks.** Ctrl/cmd/shift/middle-click all mean
   *   "open somewhere else" and are the browser's business, not ours.
   *
   * Keyboard users already had a way through: `onCardKeydown` handles Enter and
   * `o`. This is the pointer equivalent, and it deliberately reuses the same
   * {@link threadLink}, so a card that is not threadable stays inert.
   */
  onCardClick(event: MouseEvent): void {
    const hadSelection = this.selectionAtMouseDown;
    this.selectionAtMouseDown = false;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    // Note: double-clicking post *text* still navigates, because that text is
    // wrapped in its own routerLink and the first click of the pair acts before
    // any second one is known about. That is long-standing behaviour, not
    // something this handler introduced, and fixing it would mean delaying every
    // single click on post text to wait for a possible second — deliberately not
    // done. Guarding `detail > 1` here would only suppress the redundant second
    // navigation, which changes nothing the reader can see.
    const target = event.target as HTMLElement | null;
    if (!target) {
      return;
    }
    if (target.closest(INTERACTIVE_SELECTOR)) {
      return;
    }
    // Either the gesture began with text already highlighted, or it *was* the
    // drag that highlighted some. Both mean "the user was reading, not
    // navigating".
    if (hadSelection || (getSelection()?.toString() ?? '').length > 0) {
      return;
    }
    const link = this.threadLink;
    if (!link) {
      return;
    }
    void this.router.navigate(link);
  }

  /**
   * Intercept clicks inside rendered post HTML: if the user clicked a link
   * that points off-site, open it in a new tab instead of letting the
   * surrounding router link swallow the navigation.
   */
  onContentClick(event: MouseEvent): void {
    const anchor = (event.target as HTMLElement).closest('a');
    if (!anchor) {
      return;
    }
    const href = anchor.getAttribute('href');
    if (!href) {
      return;
    }
    // Hashtag links in server-rendered content point at the origin instance
    // (e.g. https://mastodon.social/tags/foo). Keep them in-app: route to
    // Mockingbird's own tag page instead of opening the instance.
    const tag = this.hashtagName(anchor, href);
    if (tag) {
      event.preventDefault();
      event.stopPropagation();
      this.router.navigate(['/tags', tag]);
      return;
    }
    // A mention inside a Misskey note (`<server>/@user@host`) opens the
    // Misskey profile in-app, resolved by handle; never Mastodon's lookup.
    const misskeyMention = this.display.provider === 'misskey' ? misskeyProfileRoute(href) : null;
    if (misskeyMention) {
      event.preventDefault();
      event.stopPropagation();
      void this.router.navigate(misskeyMention);
      return;
    }
    const mention = blueskyRouteFor(href) ?? this.mentionLink(anchor, href);
    if (mention) {
      event.preventDefault();
      event.stopPropagation();
      void this.router.navigate(mention);
      return;
    }
    // A pasted link to somebody's profile. Not a mention (the server did not
    // mark it up as one), but it names an account this app can show, and
    // sending the reader off to a server they are signed out of is the one
    // outcome nobody wants. See mastodonProfileHandle.
    const profile = profileRouteFor(href);
    if (profile) {
      event.preventDefault();
      event.stopPropagation();
      void this.router.navigate(profile);
      return;
    }
    // Treat anything else with an explicit http(s) origin as external.
    if (/^https?:\/\//i.test(href)) {
      event.preventDefault();
      event.stopPropagation();
      window.open(href, '_blank', 'noopener,noreferrer');
    }
  }

  /** Shared with bios and other rendered HTML — see {@link hashtagNameFrom}. */
  private hashtagName(anchor: HTMLAnchorElement, href: string): string | null {
    return hashtagNameFrom(anchor, href);
  }

  /** Route resolved Mastodon mentions to Mawkingbird's profile page. */
  private mentionLink(anchor: HTMLAnchorElement, href: string): (string | number)[] | null {
    if (!anchor.classList.contains('mention') || anchor.classList.contains('hashtag')) return null;
    const visible = (anchor.textContent ?? '').trim().replace(/^@/, '').toLocaleLowerCase();
    const mention = this.display.mentions?.find(
      (candidate) =>
        candidate.url === href ||
        candidate.acct.toLocaleLowerCase() === visible ||
        candidate.username.toLocaleLowerCase() === visible,
    );
    if (!mention) return null;
    if (this.display.provider === 'anonymous-mastodon') {
      try {
        return [
          '/accounts',
          anonymousAccountRouteRef({
            server: new URL(mention.url).origin,
            id: mention.id,
            originalUrl: mention.url,
          }),
        ];
      } catch {
        return null;
      }
    }
    // A mention carries acct + url, which is everything `qualifiedHandle` needs.
    return accountRoutePath({
      id: mention.id,
      handle: qualifiedHandle(mention as unknown as Account) ?? undefined,
    });
  }

  /** The status to render: unwrap a boost to the original. */
  /**
   * An unconfirmed local flip of `favourited` / `reblogged`, or null.
   *
   * Set the instant the reader presses, cleared when the server answers either
   * way — so it is never the source of truth for longer than one request. Held
   * apart from the status rather than written into it because the status is an
   * `input` owned by the feed: mutating it would make a parent re-render undo
   * the feedback, and a failed request would need the original back.
   */
  private optimistic = linkedSignal({
    source: this.actionContext,
    computation: (): Partial<Pick<Status, 'favourited' | 'reblogged'>> | null => null,
  });

  /**
   * An avatar URL, and whether `NgOptimizedImage` is allowed to handle it.
   *
   * `ngSrc` throws NG02952 on a `data:` URI, and some providers legitimately
   * use one: `RSS_AVATAR` is an inline SVG precisely so a feed's icon costs no
   * external fetch. Binding it to `ngSrc` crashed the card — reachable today
   * from the RSS pane, which renders feed items as status cards.
   *
   * So the directive is used where it earns its keep (remote avatars, which are
   * the overwhelming majority and the ones that benefit from lazy loading and
   * fixed dimensions) and skipped where it cannot apply. A data URI needs
   * neither: it is already in the document and cannot be fetched twice.
   */
  protected avatarSrc(account: { avatar_static?: string; avatar?: string }): {
    url: string;
    optimizable: boolean;
  } {
    const url = account.avatar_static || account.avatar || 'favicon-32x32.png';
    return { url, optimizable: !url.startsWith('data:') };
  }

  protected get mutualAuthor(): boolean {
    const status = this.display;
    if (
      this.remoteMastodonReadOnly ||
      (status.provider && !['mastodon', 'bluesky'].includes(status.provider))
    )
      return false;
    return this.followTrust.isMutual(status.account);
  }

  get display(): Status {
    const s = this.status();
    const base = this.reposted() ?? s.reblog ?? s;
    const pending = this.optimistic();
    if (!pending) {
      return base;
    }
    // Counts move with the flag, or the card shows "Liked" beside an unchanged
    // number and looks broken in a different way than before.
    const favouritesDelta =
      pending.favourited === undefined || pending.favourited === base.favourited
        ? 0
        : pending.favourited
          ? 1
          : -1;
    const reblogsDelta =
      pending.reblogged === undefined || pending.reblogged === base.reblogged
        ? 0
        : pending.reblogged
          ? 1
          : -1;
    return {
      ...base,
      ...pending,
      favourites_count: Math.max(0, base.favourites_count + favouritesDelta),
      reblogs_count: Math.max(0, base.reblogs_count + reblogsDelta),
    };
  }

  /**
   * Who boosted this, or null when it is not a boost.
   *
   * The counterpart to {@link display}: that unwraps to the original author,
   * this keeps hold of the person who passed it along, which the
   * `follows-boosts` trust level needs.
   */
  get booster(): Account | null {
    const s = this.status();
    return s.reblog ? s.account : null;
  }

  protected bookmarkActive(): boolean {
    return this.auth.isAnonymous ||
      this.remoteMastodonReadOnly ||
      (this.display.provider === 'bluesky' && !this.blueskySession.linked()) ||
      // Misskey bookmarks are browser-local until Misskey favourites ship (M2/M3).
      this.display.provider === 'misskey'
      ? this.anonymousBookmarks.has(this.display)
      : this.display.bookmarked;
  }

  /**
   * True for posts from a foreign provider (RSS, Bluesky, …). Foreign posts
   * have no server-side account/thread to link to, and their interactions are
   * capability-gated — RSS is read-only, so it gets "Open original" instead.
   */
  /**
   * A signed-in Mastodon reader's own server already is the "original site" for
   * this address, so the ••• menu leaves out the open-original row for it.
   */
  protected onHomeServer(address: string): boolean {
    if (this.auth.isAnonymous || !this.auth.token() || this.foreign) return false;
    const home = serverHost(this.server.baseUrl());
    return !!home && serverHost(address) === home;
  }

  protected get foreign(): boolean {
    return (this.display.provider ?? 'mastodon') !== 'mastodon';
  }

  /**
   * A provider that reports real engagement counts the viewer cannot act on.
   *
   * X is the first of these and the reason this exists. Its posts carry genuine
   * reply, repost and like counts — 244 likes, 77k views on a real NASA post —
   * but no viewer of this app can add to them, because every write on Twitter needs an
   * authenticated Twitter account this app deliberately never asks for.
   *
   * Before this, those numbers were invisible: the counts render under
   * `caps.favourite`/`caps.reblog`, which are `false` for Twitter precisely *because*
   * the actions are impossible. So the capability flag was doing two jobs —
   * "can you press this" and "is there a number worth showing" — and the second
   * answer was wrong. RSS and paste genuinely have nothing to show; X has a lot.
   */
  protected get readOnlyStats(): boolean {
    return (
      this.display.provider === 'twitter' ||
      this.display.provider === 'bluesky' ||
      // Misskey: real counts, no actions until writing ships (M2).
      this.display.provider === 'misskey' ||
      // Connectors report counts from their network and accept no actions yet.
      this.display.provider === 'connector' ||
      this.remoteMastodonReadOnly
    );
  }

  /**
   * This post on Nitter, or null when it is not a tweet.
   *
   * Null rather than a fallback so the template can keep "↗ Open original" for
   * every other foreign provider — an RSS item's original site is the whole
   * point of the link, and there is nothing to rewrite it to.
   */
  /** The mirror's host, so the link names where it actually goes. */
  protected get nitterLabel(): string {
    return nitterHost();
  }

  protected get nitterLink(): string | null {
    return this.display.provider === 'twitter' ? toNitterUrl(this.display.url) : null;
  }

  /**
   * True when the thread page can render this post in a conversation view.
   * Bluesky threads load via `getPostThread`; RSS items open a reader view of
   * the article (plus a comment feed when the publisher declares one).
   */
  protected get threadable(): boolean {
    if (this.isLocalPractice) {
      return true;
    }
    const provider = this.display.provider ?? 'mastodon';
    if (provider === 'anonymous-mastodon') {
      const ref = this.anonymousRef;
      return !!ref && !ref.statusId.startsWith('rss:');
    }
    return (
      provider === 'mastodon' ||
      provider === 'bluesky' ||
      // Misskey links retain the note's issuing server.
      provider === 'misskey' ||
      provider === 'rss' ||
      // tweets open a thread view backed by `tweet/replies`. Costs one request
      // per open, which is why the thread page shows the price and does not
      // walk ancestors — see spec/ui/twitter_remaining_roadmap.md §2.
      provider === 'twitter'
    );
  }

  protected get threadLink(): (string | number)[] | null {
    if (!this.threadable) return null;
    // Local practice posts (Eliza's and the viewer's) thread by their raw id;
    // the thread page reads them from the browser-local stores.
    if (this.isLocalPractice) {
      return ['/statuses', this.display.id];
    }
    const ref = this.anonymousRef;
    if (this.display.provider === 'anonymous-mastodon') {
      if (!ref?.statusId) return null;
      return [
        '/statuses',
        anonymousStatusRouteRef({
          server: ref.server,
          id: ref.statusId,
          originalUrl: this.display.url ?? undefined,
        }),
      ];
    }
    return ['/statuses', postRouteId(this.display)];
  }

  protected get longTextLink(): (string | number)[] | null {
    const thread = this.threadLink;
    return thread ? ['/read', thread[1]] : null;
  }

  /**
   * The account link for this card's author, or null when there's no profile to
   * open. RSS feeds get a synthetic "feed = profile" page (`/accounts/rss:<url>`);
   * per-comment author accounts (`rss:<url>::author::<name>`) have no page.
   */
  get accountLink(): (string | number)[] | null {
    const id = this.display.account.id;
    if (!this.foreign) {
      // Handle in the path alongside the id, so the link still finds the right
      // person after a change of server — ids are per-server and a short one
      // can silently resolve to a different account elsewhere.
      return accountRoutePath({ id, handle: qualifiedHandle(this.display.account) ?? undefined });
    }
    // Eliza's posts (and the viewer's own local practice posts) link straight to
    // the author's profile by id — Eliza's synthetic profile, or the viewer's.
    if (this.isLocalPractice) {
      return ['/accounts', id];
    }
    const ref = this.anonymousRef;
    if (this.display.provider === 'anonymous-mastodon' && ref?.accountId) {
      return [
        '/accounts',
        anonymousAccountRouteRef({
          server: ref.server,
          id: ref.accountId,
          originalUrl: this.display.account.url || undefined,
        }),
      ];
    }
    if (this.display.provider === 'rss' && id.startsWith('rss:') && !id.includes('::')) {
      return ['/accounts', id];
    }
    // Twitter accounts already have a working profile page (the Sprint 4 screen);
    // nothing linked to it, which made avatars and display names dead text.
    if (this.display.provider === 'twitter' && id.startsWith('twitter:@')) {
      return ['/accounts', id];
    }
    // Misskey ids are `mk:<userId>`; the profile page reads them as the active Misskey identity.
    if (this.display.provider === 'misskey' && id.startsWith('mk:')) {
      return ['/accounts', id];
    }
    // Bluesky ids are `bsky:<did>`, and a DID is route-safe (`did:plc:abc123`).
    if (this.display.provider === 'bluesky' && id.startsWith('bsky:')) {
      return ['/accounts', id];
    }
    return null;
  }

  private get anonymousRef(): AnonymousProviderRef | null {
    const ref = this.display.providerRef as Partial<AnonymousProviderRef> | undefined;
    if (
      !ref ||
      typeof ref.server !== 'string' ||
      typeof ref.statusId !== 'string' ||
      typeof ref.accountId !== 'string'
    ) {
      return null;
    }
    try {
      const protocol = new URL(ref.server).protocol;
      return protocol === 'https:' || protocol === 'http:' ? (ref as AnonymousProviderRef) : null;
    } catch {
      return null;
    }
  }

  protected get providerBadge(): string | null {
    switch (this.display.provider) {
      case 'rss':
        return '📡 RSS';
      case 'bluesky':
        return '🦋 Bluesky';
      case 'anonymous-mastodon':
        return '🐘 Mastodon';
      case 'twitter':
        return '🐦 Twitter';
      case 'blog':
        return '✍️ Blog';
      case 'connector':
        // The connector names its own network; the store kept it at pairing.
        return `🔌 ${connectorRef(this.display)?.badge ?? ''}`.trim();
      default:
        return null;
    }
  }

  private policy = inject(PostActionPolicy);
  protected decisions = computed(() => this.policy.forPost(this.display));
  private available = computed(() => actionCaps(this.decisions()));
  get caps(): ProviderCapabilities {
    return this.available();
  }
  protected get remoteMastodonReadOnly(): boolean {
    return remoteMastodon(this.display, this.server.baseUrl());
  }

  protected get loginParams() {
    return { next: this.router.url, ...(this.auth.isAnonymous ? {} : { add: 1 }) };
  }

  /** A browser-local practice post — the viewer's own (`local:`) or one of
   *  Eliza's (`eliza:`). These support replying locally even for anonymous
   *  visitors, and their replies route through {@link LocalPostStore}, never the
   *  network. */
  protected get isLocalPractice(): boolean {
    const id = this.display.id;
    return id.startsWith('local:') || isElizaId(id);
  }

  /** Closed Bluesky replies keep a disabled control explaining the restriction. */
  protected get canReply(): boolean {
    return this.caps.reply || this.bskyReplyDisabled;
  }

  /** The author of this Bluesky post limits replies and the viewer is not allowed. */
  protected get bskyReplyDisabled(): boolean {
    return this.decisions().reply === 'closed';
  }

  protected get replyLabel(): string {
    return this.bskyReplyDisabled
      ? 'statusCard.repliesClosed'
      : this.blueskyQuoteRef?.repliesLimited
        ? 'statusCard.repliesLimited'
        : 'statusCard.reply';
  }

  /** A reply by someone else in a Bluesky thread the signed-in account started. */
  protected get canHideBskyReply(): boolean {
    const ref = this.blueskyQuoteRef;
    const did = this.blueskySession.session()?.did;
    return !!ref?.replyParentUri && !!did && ref.replyRoot.uri.startsWith(`at://${did}/`);
  }

  async openBskyControls(event: Event): Promise<void> {
    this.closeMenu(event);
    const ref = this.blueskyQuoteRef;
    if (!ref) return;
    this.bskyControlsError.set('');
    try {
      this.bskyControls.set(await this.blueskyControls.read(ref.uri));
    } catch {
      this.actionError.set(this.transloco.translate('statusCard.bskyControlsFailed'));
    }
  }

  async saveBskyControls(value: BskyPostControlsValue): Promise<void> {
    const ref = this.blueskyQuoteRef;
    if (!ref || this.bskyControlsBusy()) return;
    this.bskyControlsBusy.set(true);
    this.bskyControlsError.set('');
    try {
      await this.blueskyControls.write(ref.uri, value);
      this.bskyControls.set(null);
    } catch {
      this.bskyControlsError.set(this.transloco.translate('statusCard.bskyControlsFailed'));
    } finally {
      this.bskyControlsBusy.set(false);
    }
  }

  async toggleBskyReplyHidden(event: Event): Promise<void> {
    this.closeMenu(event);
    const ref = this.blueskyQuoteRef;
    if (!ref) return;
    const hidden = !this.bskyReplyHidden();
    try {
      await this.blueskyControls.setReplyHidden(ref.replyRoot.uri, ref.uri, hidden);
      this.bskyReplyHidden.set(hidden);
    } catch {
      this.actionError.set(this.transloco.translate('statusCard.bskyControlsFailed'));
    }
  }

  /** Public Mastodon edit history remains readable without a user token. */
  protected get canViewPublicHistory(): boolean {
    const ref = this.anonymousRef;
    return (
      this.auth.isAnonymous && !!this.display.edited_at && !!ref && !ref.statusId.startsWith('rss:')
    );
  }

  protected get historyStatusId(): string {
    return this.anonymousRef?.statusId ?? this.display.id;
  }

  protected get historyServer(): string | null {
    return this.display.provider === 'anonymous-mastodon'
      ? (this.anonymousRef?.server ?? null)
      : null;
  }

  get boostedBy(): string | null {
    const s = this.status();
    return s.reblog ? s.account.display_name : null;
  }

  /**
   * The booster's profile, or null when there is nowhere to send the reader.
   *
   * "John Doe boosted this" was bare text, so the only way to find out who John
   * Doe is — or to go and turn off their boosts — was to search their name by
   * hand. The account was in reach the whole time: {@link booster} already
   * returns it for the follow-trust check.
   *
   * The booster is the *outer* status's account, which is the reader's own
   * server's view of them, so this takes the same handle-plus-id route as
   * {@link accountLink}'s native case rather than the provider-specific
   * branches — a boost only exists on a provider that has profiles.
   */
  protected get boosterLink(): (string | number)[] | null {
    const booster = this.booster;
    if (!booster || this.foreign) {
      return null;
    }
    return accountRoutePath({
      id: booster.id,
      handle: qualifiedHandle(booster) ?? undefined,
    });
  }

  /** The quoted status to embed, if this status quotes a visible one. */
  protected quotedStatus = computed<Status | null>(
    () => this.display.quote?.quoted_status ?? this.linkQuote(),
  );

  /** Thread route for both native quote entities and URL-resolved remote quotes. */
  protected quoteThreadLink(status: Status): (string | number)[] {
    const ref = status.providerRef as Partial<AnonymousProviderRef> | undefined;
    if (status.provider === 'anonymous-mastodon' && ref?.server && ref.statusId) {
      return [
        '/statuses',
        anonymousStatusRouteRef({
          server: ref.server,
          id: ref.statusId,
          originalUrl: status.url ?? undefined,
        }),
      ];
    }
    return ['/statuses', postRouteId(status)];
  }

  /** True when a quote exists but the quoted status is hidden (e.g. revoked). */
  protected quoteUnavailable = computed<boolean>(() => {
    const q = this.display.quote;
    return !!q && q.quoted_status === null;
  });

  // --- inline reply / quote ---
  toggleReply(event: Event): void {
    event.stopPropagation();
    // Local practice posts are always replyable; otherwise a real compose
    // capability is required.
    if (!this.caps.reply) {
      return;
    }
    this.quoting.set(false);
    // A reply read from its origin server has no id the home server knows:
    // resolve it there first, and say so if the server cannot find it.
    if (this.display.originServer && !this.replying() && !this.replyTargetId()) {
      this.actionError.set(null);
      const context = this.actionContext();
      this.actions.resolveOrigin(this.display).subscribe({
        next: (home) => {
          if (this.actionContext() !== context) return;
          this.replyTargetId.set(home.id);
          this.replying.set(true);
        },
        error: () => {
          if (this.actionContext() === context)
            this.actionError.set(this.transloco.translate('statusCard.originUnresolved'));
        },
      });
      return;
    }
    this.replying.update((v) => !v);
  }

  /** The home-server id to reply to, once an origin-only reply was resolved. */
  protected readonly replyTargetId = linkedSignal({
    source: this.actionContext,
    computation: (): string | null => null,
  });

  protected get canQuote(): boolean {
    if (this.display.provider === 'misskey') return this.capabilities.canWriteNote(this.display);
    return this.display.provider === 'bluesky'
      ? this.blueskySession.linked() && !this.blueskyQuoteRef?.quoteDisabled
      : !this.foreign && this.capabilities.canCompose;
  }
  protected get blueskyQuoteRef(): BskyRef | undefined {
    return this.display.provider === 'bluesky' ? (this.display.providerRef as BskyRef) : undefined;
  }

  toggleQuote(event: Event): void {
    event.stopPropagation();
    if (!this.canQuote) {
      return;
    }
    this.replying.set(false);
    this.quoting.update((v) => !v);
  }

  /** A reply was posted: bump the local count and bubble it up to the container. */
  onReplied(reply: Status): void {
    this.replying.set(false);
    if (this.showOwnReplies()) this.ownReplies.update((list) => [...list, reply]);
    this.changed.emit({ ...this.display, replies_count: this.display.replies_count + 1 });
    this.replied.emit(reply);
  }

  /** Replies just written here, shown under this post until the list is left. */
  protected readonly ownReplies = linkedSignal({
    // A computed, so that an updated copy of the same post keeps them.
    source: computed(() => this.display.id),
    computation: (): Status[] => [],
  });

  protected onOwnReplyChanged(updated: Status): void {
    this.ownReplies.update((list) => reconcileStatus(list, updated));
  }

  protected onOwnReplyDeleted(removed: Status): void {
    this.ownReplies.update((list) => list.filter((s) => s.id !== removed.id));
  }

  protected onOwnReplyReplaced(change: StatusReplacement): void {
    this.ownReplies.update((list) => replaceStatus(list, change));
  }

  /** A quote post was created: the container decides where it belongs. */
  onQuoted(quote: Status): void {
    this.quoting.set(false);
    this.quoted.emit(quote);
  }

  /**
   * Which action is in flight, or null. One at a time, by construction.
   *
   * ## Why this replaced a single boolean
   *
   * `actionBusy` was one flag for the whole card, bound to `[disabled]` on five
   * separate controls. Two things followed, both bad:
   *
   * - A disabled icon button looks exactly like an idle one. On a phone, where
   *   there is no hover and no cursor to read, a tap that landed and a tap that
   *   missed the target produced the identical picture — which is the reported
   *   "no clues if you failed to touch the tiny button or if it is still in
   *   progress".
   * - Any one action greyed out all five. Pressing Like made Boost, Share and
   *   Bookmark go dead too, so the card looked like it was doing five things.
   *
   * Naming the action fixes the second and lets {@link busyWith} drive a visible
   * state for the first.
   */
  protected inFlight = linkedSignal({
    source: this.actionContext,
    computation: (): 'favourite' | 'reblog' | 'bookmark' | null => null,
  });

  /** Whether *this* action is the one waiting on the network. */
  protected busyWith(action: 'favourite' | 'reblog' | 'bookmark'): boolean {
    return this.inFlight() === action;
  }

  /**
   * True while any action is in flight.
   *
   * Kept for the share *menu*, whose items must not be pressable mid-boost —
   * that is a genuine correctness guard rather than a feedback signal.
   */
  protected actionBusy = computed(() => this.inFlight() !== null);
  /** Last fav/boost failure, shown under the actions row until the next attempt. */
  readonly actionError = linkedSignal({
    source: this.actionContext,
    computation: (): string | null => null,
  });
  /** Successful external actions are announced without styling them as failures. */
  protected actionNotice = signal<string | null>(null);
  protected showBookmarkProviders = signal(false);
  protected externalBookmarkUrl = computed(() =>
    firstExternalLink(this.display.content, this.server.baseUrl()),
  );

  /**
   * Which action an anonymous reader just asked for, or null when no prompt is up.
   *
   * Holds the i18n *key suffix* rather than a rendered phrase so the heading
   * translates with the rest of the page — resolved in {@link signInAction}.
   */
  protected signInFor = signal<'like' | 'reply' | 'boost' | null>(null);

  /** The translated phrase the prompt puts in its heading. */
  protected signInAction = translatedComputed(() => {
    const action = this.signInFor();
    return action ? this.transloco.translate(`signInPrompt.action.${action}`) : '';
  });

  /**
   * Answer a tap on an action an anonymous reader cannot perform.
   *
   * `stopPropagation` because the card itself navigates to the thread on click,
   * and opening a dialog and leaving the page at the same time is neither.
   */
  promptSignIn(action: 'like' | 'reply' | 'boost', event: Event): void {
    event.stopPropagation();
    this.signInFor.set(action);
  }

  toggleFavourite(event: Event): void {
    event.stopPropagation();
    if (!this.caps.favourite) {
      return;
    }
    // Routed by provider (Mastodon API vs Bluesky like records). Foreign calls
    // cross the network to another service, so show pending + surface failures
    // (a silently dead Bluesky session used to make this button "do nothing").
    this.inFlight.set('favourite');
    this.actionError.set(null);
    const target = this.display;
    // Flip the heart now and correct it from the response. The action is
    // idempotent and the success path already replaces this state with the
    // server's own, so an optimistic answer is never a lie that outlives the
    // request — and it is the only feedback that arrives within one frame,
    // which is what a tap on a phone needs.
    this.optimistic.set({ favourited: !target.favourited });
    const context = this.actionContext();
    this.actions.toggleFavourite(target).subscribe({
      next: (updated) => {
        if (this.actionContext() !== context) return;
        this.inFlight.set(null);
        this.optimistic.set(null);
        this.recordPosse('like', target, updated.favourited);
        this.changed.emit(updated);
      },
      error: (error) => {
        if (this.actionContext() !== context) return;
        this.inFlight.set(null);
        // Put the heart back. The failure message says why.
        this.optimistic.set(null);
        // i18n statusCard.nativeLikeReconnect: Reconnect this Mastodon account with Full access to enable likes. This login currently has read-only permission.
        this.actionError.set(
          error instanceof OriginUnresolvedError
            ? this.transloco.translate('statusCard.originUnresolved')
            : error?.error?.code === 'native_reauthorization_required'
              ? this.transloco.translate('statusCard.nativeLikeReconnect')
              : this.actionFailureMessage('like'),
        );
      },
    });
  }

  /**
   * Open the repost dialog, capturing any highlighted text first.
   *
   * The capture has to happen here, in the click handler: opening the dialog
   * moves focus into it and collapses the selection, so reading it inside the
   * dialog would always find nothing. `selectionWithin` also refuses a selection
   * made in a *different* card, which would otherwise quote the wrong post
   * silently.
   */
  openRepost(event: Event): void {
    event.stopPropagation();
    if (!this.hasRepostControl()) return;
    this.shareQuote.set(selectionWithin(this.host.nativeElement));
    this.showShare.set(true);
  }

  /** Page 1 → Boost (or Undo): the dialog closes and the ordinary boost runs. */
  protected onRepostBoost(): void {
    this.showShare.set(false);
    this.toggleReblog(new Event('click'));
  }

  /** Page 1 → Quote: the existing quote dialog takes over. */
  protected onRepostQuote(): void {
    this.showShare.set(false);
    if (!this.canQuote) return;
    this.replying.set(false);
    this.quoting.set(true);
  }

  /** Open a composer prefilled by the share dialog. */
  onShareCompose(request: ComposeShareRequest): void {
    this.shareCompose.set(request);
  }

  toggleReblog(event: Event): void {
    event.stopPropagation();
    if (!this.caps.reblog) {
      return;
    }
    this.inFlight.set('reblog');
    this.actionError.set(null);
    const target = this.display;
    // Same reasoning as the heart above: show the boost immediately, let the
    // response overwrite it, put it back if the request fails.
    this.optimistic.set({ reblogged: !target.reblogged });
    const context = this.actionContext();
    this.actions.toggleReblog(target).subscribe({
      next: (updated) => {
        if (this.actionContext() !== context) return;
        this.inFlight.set(null);
        this.optimistic.set(null);
        const result = updated.reblog ?? updated;
        this.recordPosse('repost', target, result.reblogged || !!updated.reblog);
        this.changed.emit(result);
      },
      error: (error: unknown) => {
        if (this.actionContext() !== context) return;
        this.inFlight.set(null);
        this.optimistic.set(null);
        this.actionError.set(
          error instanceof OriginUnresolvedError
            ? this.transloco.translate('statusCard.originUnresolved')
            : this.actionFailureMessage('boost'),
        );
      },
    });
  }

  /**
   * Mirror an interaction into the POSSE queue, when that is switched on.
   *
   * Called only from the *success* path of the real action, and deliberately
   * additive: the Mastodon (or Bluesky) request above is unchanged, and nothing
   * here can make a working like look broken. Queueing is a synchronous
   * localStorage write whose failures are swallowed by the queue itself.
   *
   * Un-toggling removes a still-queued entry, so liking and immediately
   * un-liking leaves nothing behind. Once published it is a commit in a repo
   * and the queue has no further claim on it.
   */
  /**
   * True where an interaction can be *recorded* but not *sent*.
   *
   * RSS and Twitter items have no network to like on, so with POSSE switched on
   * their cards offer record-only buttons instead. With it off there is nowhere
   * to record to, and the buttons are absent rather than inert.
   */
  protected posseOnly(): boolean {
    return this.hugo.posseEnabled() && canPosseOnly(this.display.provider) && !!this.display.url;
  }

  /** Whether this interaction is already waiting in the queue. */
  protected posseQueued(kind: PosseKind): boolean {
    const url = this.display.url;
    return !!url && this.posse.has(kind, url);
  }

  /**
   * Record — or un-record — an interaction that has no network behind it.
   *
   * Issues **no HTTP request at all**, which is the entire point: there is no
   * endpoint to call for a feed item, and pretending otherwise is what
   * `PROVIDER_CAPS.rss` correctly refuses. This writes to localStorage and
   * nothing else.
   */
  protected togglePosseOnly(kind: PosseKind, event: Event): void {
    event.stopPropagation();
    if (!this.posseOnly()) {
      return;
    }
    if (this.posseQueued(kind)) {
      this.posse.removeMatching(kind, this.display.url);
    } else {
      this.posse.add(kind, this.display);
    }
  }

  private recordPosse(kind: PosseKind, target: Status, active: boolean): void {
    if (!this.hugo.posseEnabled()) {
      return;
    }
    if (active) {
      this.posse.add(kind, target);
    } else {
      this.posse.removeMatching(kind, target.url);
    }
  }

  private actionFailureMessage(
    verb: 'delete this post' | 'like' | 'boost' | 'bookmark this post' | 'react' | 'vote',
  ): string {
    const actionKeys = {
      'delete this post': 'statusCard.delete',
      like: 'pages.profile.media.like',
      boost: 'pages.profile.media.boost',
      'bookmark this post': 'statusCard.bookmark',
      react: 'statusCard.addReaction',
      vote: 'statusCard.vote',
    } as const;
    const localizedVerb =
      this.transloco.getActiveLang() === 'ko' ? this.transloco.translate(actionKeys[verb]) : verb;
    return this.display.provider === 'bluesky'
      ? this.transloco.translate('statusCard.actionFailureBluesky', { verb: localizedVerb })
      : this.transloco.translate('statusCard.actionFailure', { verb: localizedVerb });
  }

  toggleBookmark(event: Event): void {
    event.stopPropagation();
    if (!this.capabilities.canBookmark) {
      return;
    }
    if (this.raindrop.connected()) {
      this.showBookmarkProviders.set(true);
      return;
    }
    this.toggleNativeBookmark();
  }

  protected chooseBookmark(choice: BookmarkChoice): void {
    this.showBookmarkProviders.set(false);
    if (choice === 'mastodon') {
      this.toggleNativeBookmark();
      return;
    }
    // A real round trip to Raindrop, so it gets the bookmark button's busy state
    // rather than the whole card's.
    this.inFlight.set('bookmark');
    this.actionError.set(null);
    this.actionNotice.set(null);
    const target = choice === 'raindrop-link' ? 'external-link' : 'post';
    void this.raindrop
      .addBookmark(this.display, target, this.externalBookmarkUrl() ?? undefined)
      .then(() => {
        this.inFlight.set(null);
        this.actionNotice.set(
          choice === 'raindrop-link'
            ? this.transloco.translate('statusCard.externalLinkSaved')
            : this.transloco.translate('statusCard.postSavedToRaindrop'),
        );
      })
      .catch((error: unknown) => {
        this.inFlight.set(null);
        this.actionError.set(
          error instanceof Error
            ? error.message
            : this.transloco.translate('statusCard.raindropBookmarkFailed'),
        );
      });
  }

  /**
   * Bookmark locally or on the server, depending on where the post lives.
   *
   * The test is "does the home server know this post", not "am I signed in".
   * Those coincide for Mastodon posts and come apart for every foreign
   * provider: a signed-in reader bookmarking a tweet used to send
   * `twitter:2083…` to `/api/v1/statuses/{id}/bookmark`, which 404s and loses
   * the bookmark silently. Anonymous readers got a working local bookmark for
   * the same post, so signing in made the feature worse — parity inverted.
   *
   * Local storage is the right home for these regardless of session: the home
   * server cannot bookmark a post it has never seen, and {@link
   * AnonymousBookmarks} already keys off the status rather than a Mastodon id.
   */
  private toggleNativeBookmark(): void {
    const s = this.display;
    if (s.provider === 'bluesky' && this.blueskySession.linked()) {
      const ref = s.providerRef as BskyRef;
      const call = s.bookmarked
        ? this.blueskyApi.deleteBookmark(ref.uri)
        : this.blueskyApi.createBookmark(ref.uri, ref.cid);
      call.subscribe({
        next: () => this.changed.emit({ ...s, bookmarked: !s.bookmarked }),
        error: () => this.actionError.set(this.actionFailureMessage('bookmark this post')),
      });
      return;
    }
    if (
      this.auth.isAnonymous ||
      this.remoteMastodonReadOnly ||
      s.provider === 'bluesky' ||
      !serverKnowsStatus(s.provider) ||
      // Read from its origin and not on the home server yet: keep it locally.
      !!s.originServer
    ) {
      this.changed.emit(this.anonymousBookmarks.toggle(s));
      return;
    }
    const call = s.bookmarked ? this.api.unbookmark(s.id) : this.api.bookmark(s.id);
    call.subscribe((updated) => this.changed.emit(updated));
  }

  togglePin(event: Event): void {
    event.stopPropagation();
    const s = this.display;
    const ref = this.blueskyQuoteRef;
    if (ref) {
      // Bluesky pins by naming the post on the profile record; one pin at a time.
      const pinned = !s.pinned;
      this.blueskyApi.setPinnedPost(pinned ? { uri: ref.uri, cid: ref.cid } : null).subscribe({
        next: () => this.changed.emit({ ...s, pinned }),
        error: () => this.actionError.set(this.transloco.translate('statusCard.pinFailed')),
      });
      return;
    }
    const call = s.pinned ? this.api.unpin(s.id) : this.api.pin(s.id);
    call.subscribe((updated) => this.changed.emit(updated));
  }

  toggleMute(event: Event): void {
    event.stopPropagation();
    const s = this.display;
    const call = s.muted ? this.api.unmuteStatus(s.id) : this.api.muteStatus(s.id);
    call.subscribe((updated) => this.changed.emit(updated));
  }

  // --- translation ---
  /**
   * The 🌐 press: run the fallback chain (server → this browser → MyMemory →
   * Apertium → AI), or put the translation away if one is showing.
   *
   * `source` is a language the reader picked in "Translate from which language?";
   * `force` overrides the "already in your language" refusal.
   */
  toggleTranslate(event: Event, force = false, source?: string): void {
    event.stopPropagation();
    if (!source && (this.translation() || this.chainTranslation())) {
      this.translation.set(null);
      this.chainTranslation.set(null);
      return;
    }
    void this.runChain('manual', { force, source });
  }

  // --- fallback chain (sprint/translation-fallback-2026-11.md) ---
  private translationRouter = inject(TranslationRouter);

  /** A plain-text translation from any engine but the server. Never `[innerHTML]`. */
  protected chainTranslation = signal<ChainTranslation | null>(null);
  /** Open while asking "Translate from which language?". */
  protected sourcePicker = signal<{ candidates: string[] } | null>(null);
  protected pickedSource = signal('');
  /** Browser model download progress, 0–1, while one is running. */
  protected downloadProgress = signal<number | null>(null);
  /** The last failure named a connector the reader has not switched on. */
  protected suggestConnectors = signal(false);

  /** The post the server could translate, if asked: signed in, and a post it has. */
  protected get serverPathAvailable(): boolean {
    return (
      this.capabilities.canUseServerActions &&
      this.display.provider !== 'bluesky' &&
      !this.serverCannotTranslate
    );
  }

  /** Whether the 🌐 button has any engine behind it. */
  private feedLanguages = inject(FeedLanguageFilter);
  /** The tap-a-word panel (L1) is open under this post. */
  protected wordsOpen = signal(false);
  /**
   * The language to look words up in, when this post is in a language the
   * reader is learning and word lookup has a dictionary for it; else null,
   * and no 📖 button. Readers who list no learning languages never see it.
   */
  protected readonly lookupLanguage = computed(() => {
    const learning = this.prefs.learningLanguages();
    if (!learning.length) return null;
    const target = this.display.reblog ?? this.display;
    if (!hasTranslatableText(target)) return null;
    const declared = (target.language ?? '').toLowerCase().split(/[-_]/)[0];
    const assessment = this.feedLanguages.languageAssessment(target);
    const candidates = [
      declared,
      assessment.language,
      assessment.prose.language,
      ...assessment.candidates,
    ];
    return (
      candidates.find(
        (language): language is string =>
          !!language && learning.includes(language) && hasDictionary(language),
      ) ?? null
    );
  });

  /**
   * The panel's component, imported on first open: its code (and then the
   * dictionaries) stay out of every bundle until a reader asks. A dynamic
   * import rather than `@defer`, which would make every test that builds a
   * status card compile it asynchronously.
   */
  protected wordPanel = signal<typeof WordLookupPanel | null>(null);

  protected toggleWords(event: Event): void {
    event.stopPropagation();
    this.wordsOpen.update((open) => !open);
    if (this.wordsOpen() && !this.wordPanel()) {
      void import('../learn/word-lookup-panel').then((m) => this.wordPanel.set(m.WordLookupPanel));
    }
  }

  protected showChainTranslate = computed(
    () =>
      hasTranslatableText(this.display.reblog ?? this.display) &&
      (this.serverPathAvailable ||
        this.translationRouter.hasFallback(this.openrouterConnected(), this.display)),
  );

  private async runChain(
    mode: 'manual' | 'auto',
    options: { force?: boolean; source?: string } = {},
  ): Promise<boolean> {
    const manual = mode === 'manual';
    this.translating.set(true);
    if (manual) {
      this.translateError.set(null);
      this.sameLanguageEngine.set(null);
      this.suggestConnectors.set(false);
      this.sourcePicker.set(null);
    }
    try {
      const outcome = await this.translationRouter.translate({
        status: this.display,
        mode,
        force: options.force,
        source: options.source,
        serverCanTranslate: this.serverPathAvailable,
        aiAvailable: this.openrouterConnected(),
        onProgress: (loaded) => this.downloadProgress.set(loaded),
      });
      switch (outcome.kind) {
        case 'server':
          this.chainTranslation.set(null);
          this.translation.set(outcome.translation);
          return true;
        case 'text':
          this.translation.set(null);
          this.chainTranslation.set({
            text: outcome.text,
            engine: outcome.engine,
            source: outcome.source,
            target: outcome.target,
          });
          return true;
        case 'same':
          if (manual) {
            this.sameLanguageEngine.set('server');
            this.translateError.set(this.sameLanguageMessage());
          }
          return false;
        case 'ask':
          if (manual) {
            this.pickedSource.set(outcome.candidates[0] ?? '');
            this.sourcePicker.set({ candidates: outcome.candidates });
          }
          return false;
        case 'failed':
          if (manual) this.translateError.set(this.chainFailureMessage(outcome));
          return false;
      }
    } finally {
      this.translating.set(false);
      this.downloadProgress.set(null);
    }
  }

  /** Names every engine that was tried and why it said no — never a bare "failed". */
  private chainFailureMessage(outcome: {
    attempts: Attempt[];
    source: string;
    target: string;
  }): string {
    const from = languageDisplayName(outcome.source);
    const to = languageDisplayName(outcome.target);
    const lines: string[] = [];
    let connectorOff = false;
    for (const { engine, reason } of outcome.attempts) {
      if (reason === 'off') {
        if (engine === 'mymemory' || engine === 'apertium') connectorOff = true;
        continue;
      }
      if (reason === 'no-server' || reason === 'auto-excluded') continue;
      lines.push(
        this.transloco.translate(CHAIN_REASON_KEYS[reason], {
          engine: CHAIN_ENGINE_NAMES[engine],
          from,
          to,
          limit: this.usage.hardLimit(engine),
        }),
      );
    }
    this.suggestConnectors.set(connectorOff);
    const head = this.transloco.translate('statusCard.chain.failed');
    return lines.length ? `${head} ${lines.join(' · ')}` : head;
  }

  /** Re-run with the language picked in "Translate from which language?". */
  translateFromPicked(event: Event): void {
    const source = this.pickedSource();
    if (!source) return;
    this.sourcePicker.set(null);
    this.toggleTranslate(event, true, source);
  }

  /** "Change" under a translation: pick a different source language. */
  changeSource(event: Event): void {
    event.stopPropagation();
    const current = this.chainTranslation()?.source ?? '';
    this.pickedSource.set(current);
    this.sourcePicker.set({ candidates: current ? [current] : [] });
  }

  /** Every language the picker offers, the detector's candidates first. */
  protected pickerLanguages = computed(() => {
    const first = this.sourcePicker()?.candidates ?? [];
    const rest = POSTING_LANGUAGE_OPTIONS.map((option) => option.code).filter(
      (code) => !first.includes(code),
    );
    return [...first, ...rest].map((code) => ({ code, name: languageDisplayName(code) }));
  });

  protected engineName(engine: TranslationEngine): string {
    return CHAIN_ENGINE_NAMES[engine];
  }

  /** The language the shown server translation came from, by name; empty when unknown. */
  protected translationSourceLabel(): string {
    // Analyze the original body, never the translated text. Servers often stamp
    // Japanese posts with an English composer locale; reuse the translation detector.
    const code =
      this.feedLanguages.languageAssessment(this.display).language ||
      this.translation()?.detected_source_language ||
      this.display.language;
    return code ? this.languageLabel(code) : '';
  }

  /**
   * Set while the reader sees this post in translation (server, chain or AI):
   * a reply goes to someone who wrote in another language, and should know it.
   * `language` is empty when no engine said what the original was.
   */
  protected replyTranslatedFrom(): { language: string } | null {
    const chain = this.chainTranslation();
    if (chain) return { language: chain.source ? this.languageLabel(chain.source) : '' };
    if (this.translation()) return { language: this.translationSourceLabel() };
    if (this.aiTranslation()) {
      return { language: this.translationSourceLabel() };
    }
    return null;
  }

  protected translationNoteKey(): string {
    const from = !!this.translationSourceLabel();
    if (this.autoTranslated()) {
      return from ? 'statusCard.translatedFromViaAutomatic' : 'statusCard.translatedViaAutomatic';
    }
    return from ? 'statusCard.translatedFromVia' : 'statusCard.translatedVia';
  }

  protected languageLabel(code: string): string {
    return languageDisplayName(code);
  }

  // --- AI translation (anonymous-great sprint 3) ---
  private openrouter = inject(OpenRouterSession);
  private ai = inject(AiAvailability);
  private aiTranslate = inject(AiTranslate);
  protected translatePref = inject(TranslationPreference);

  /** Untrusted model output. Rendered as text; never near the `[innerHTML]` path. */
  protected aiTranslation = signal<AiTranslation | null>(null);
  protected aiTranslating = signal(false);
  protected sameLanguageEngine = signal<'server' | 'ai' | null>(null);

  async translateAnyway(event: Event): Promise<void> {
    event.stopPropagation();
    const engine = this.sameLanguageEngine();
    this.sameLanguageEngine.set(null);
    if (engine === 'ai') await this.runAiTranslate(true);
    else if (engine === 'server') this.toggleTranslate(event, true);
  }

  protected translateError = signal<string | null>(null);
  protected translateChoiceOpen = signal(false);
  protected rememberChoice = signal(false);

  /** Per-engine daily budgets. Injected here because this card owns both call sites. */
  private usage = inject(TranslationUsage);

  /**
   * What to say when an engine's daily hard limit has been reached.
   *
   * Names the engine, because the other one may still have allowance — "you are out of
   * translations" would be wrong when only half the capability is exhausted, and would
   * hide the fact that there is a second way through.
   */
  /**
   * True when this post already appears to be in the language we'd translate into.
   *
   * The target is whatever the translator would aim for — the reader's own language —
   * so this asks `AiTranslate` for it rather than assuming English.
   */
  private alreadyInTargetLanguage(): boolean {
    return this.eligibility.isAlreadyTargetLanguage(
      this.display,
      this.aiTranslate.targetLanguage(),
    );
  }

  /** Explains a refusal, and says how to override it — never a dead end. */
  private sameLanguageMessage(): string {
    const target = languageName(this.aiTranslate.targetLanguage());
    return this.transloco.translate('statusCard.sameLanguageNotice', { target });
  }

  private limitMessage(engine: TranslationEngine): string {
    return this.transloco.translate('statusCard.translationLimit', {
      engine: ENGINE_LABELS[engine],
      limit: this.usage.hardLimit(engine),
    });
  }

  /**
   * Whether to show the 🤖🌐 button.
   *
   * For anonymous readers: **always**, connected or not. This is a deliberate
   * exception to `openrouter-0-overview.md` decision 9 ("helper buttons are hidden
   * when OpenRouter isn't connected — no upsell, no teaser"). That rule holds where
   * a helper is an addition to a surface that already works; here `canUseServerActions`
   * has taken the only translate button away, so hiding this one makes the capability
   * invisible rather than merely unavailable. Unconnected, it explains itself once.
   *
   * For signed-in users the rule stands: the server 🌐 already works, so the AI
   * button appears only once OpenRouter is connected.
   */
  protected showAiTranslate = computed(
    () => this.capabilities.active || this.openrouter.ready() || this.serverCannotTranslate,
  );

  /**
   * True when the home server could not translate this post even if asked.
   *
   * Translation for a read-only provider means "ask the autorouter": the server
   * has never seen an X, RSS or paste post, so `/api/v1/statuses/{id}/translate`
   * can only fail on an id it cannot resolve. The AI path works from the post
   * text already in hand, so it is the only one that can succeed.
   *
   * Without this the 🌐 button was hidden (it needs `canUseServerActions`) and
   * the 🤖🌐 button was hidden too (it needed anonymous mode), so a signed-in
   * reader looking at a tweet got no translate control at all — the
   * capability vanished rather than being merely unavailable.
   */
  protected get serverCannotTranslate(): boolean {
    return !serverKnowsStatus(this.display.provider);
  }

  /** Drives the dialog's two faces: chooser when connected, upsell when not. */
  // AI translation is an AI surface, so it answers to the AI switch as well as
  // to whether a key exists. See AiAvailability.
  protected openrouterConnected = computed(() => this.ai.enabled() && this.openrouter.ready());

  /** The 🌐 click for a signed-in user, routed by preference. */
  translateByPreference(event: Event): void {
    event.stopPropagation();
    switch (this.translatePref.choice()) {
      case 'ai':
        void this.runAiTranslate();
        return;
      case 'ask':
        this.translateChoiceOpen.set(true);
        return;
      default:
        this.toggleTranslate(event);
    }
  }

  /** Chosen from the ask-dialog. Optionally remembered. */
  chooseTranslator(which: 'server' | 'ai', event: Event): void {
    event.stopPropagation();
    this.translateChoiceOpen.set(false);
    if (this.rememberChoice()) {
      this.translatePref.set(which);
    }
    if (which === 'ai') {
      void this.runAiTranslate();
    } else {
      this.toggleTranslate(event);
    }
  }

  /**
   * Translate with the chosen model, or explain why we can't.
   *
   * Unconnected is not an error state — it is a thing the user hasn't set up yet, so
   * it gets a sentence and a link rather than red text.
   */
  async runAiTranslate(force = false): Promise<void> {
    if (this.aiTranslation()) {
      this.aiTranslation.set(null);
      return;
    }
    if (!this.openrouter.ready()) {
      this.translateChoiceOpen.set(true);
      return;
    }
    if (!force && this.alreadyInTargetLanguage()) {
      this.sameLanguageEngine.set('ai');
      this.translateError.set(this.sameLanguageMessage());
      return;
    }
    this.sameLanguageEngine.set(null);
    // OpenRouter's budget is its own. Spending here must never be blocked by, or
    // consume, the instance endpoint's allowance — the two engines fail independently.
    if (!this.usage.canSpend('openrouter')) {
      this.translateError.set(this.limitMessage('openrouter'));
      return;
    }
    this.aiTranslating.set(true);
    this.translateError.set(null);
    this.usage.record('openrouter');
    try {
      this.aiTranslation.set(
        this.display.poll
          ? await this.aiTranslate.translateText(plainText(this.display))
          : await this.aiTranslate.translateHtml(this.display.content),
      );
    } catch (error: unknown) {
      this.translateError.set(
        error instanceof Error
          ? error.message
          : this.transloco.translate('statusCard.modelTranslateFailed'),
      );
    } finally {
      this.aiTranslating.set(false);
    }
  }

  onAiTranslateClick(event: Event): void {
    event.stopPropagation();
    void this.runAiTranslate();
  }

  // --- automatic translation (i18n sprint 3) ---

  private eligibility = inject(AutoTranslateEligibility);
  private host = inject(ElementRef<HTMLElement>);
  private postHistory = inject(PostHistory);

  /**
   * True once this card has tried to auto-translate, successfully or not.
   *
   * Guards against the trigger firing repeatedly — an `IntersectionObserver` reports
   * every scroll back into view, and a hover fires on every pass of the mouse. Without
   * this, reading a post twice would pay for it twice. Set before the request rather
   * than after, so an in-flight translation cannot be started again by a second event.
   */
  private autoTried = false;

  /** Whether the translation on this card came from the automatic path. */
  protected autoTranslated = signal(false);

  /**
   * True when this card's translation should render *below* the original rather than
   * replacing it. Only ever set for a language the reader is learning.
   */
  protected appendMode = signal(false);

  /** The observer watching this card, when the trigger mode is `view`. */
  private observer: IntersectionObserver | null = null;

  constructor() {
    const changes = inject(ReadingPostChanges);
    const ownChange = this.changed.subscribe((status) =>
      changes.publish({ owner: this, status, deleted: false }),
    );
    const ownDelete = this.deleted.subscribe((status) =>
      changes.publish({ owner: this, status, deleted: true }),
    );
    const shared = changes.changes.subscribe((change) => {
      if (change.owner === this) return;
      const updated = reconcileReadingPost(this.status(), change.status);
      if (!updated) return;
      if (change.deleted) this.deleted.emit(this.status());
      else this.changed.emit(updated);
    });
    inject(DestroyRef).onDestroy(() => {
      ownChange.unsubscribe();
      ownDelete.unsubscribe();
      shared.unsubscribe();
    });

    // History: remember this post once it is mostly on screen (read lazily, so
    // inputs set after construction still count).
    const stopHistory = this.postHistory.watch(this.host.nativeElement, () =>
      this.recordHistory() ? this.status() : null,
    );
    inject(DestroyRef).onDestroy(stopHistory);
    // The trigger is set up reactively rather than in ngOnInit because the mode can
    // change while cards are on screen: switching to `hover` mid-scroll must detach the
    // observers immediately, not at the next navigation.
    effect(() => {
      const mode = this.prefs.autoTranslateMode();
      this.detachObserver();
      if (mode === 'view' && !this.autoTried) {
        this.attachObserver();
      }
    });
    inject(DestroyRef).onDestroy(() => this.detachObserver());
  }

  private attachObserver(): void {
    // jsdom has no IntersectionObserver, and neither do very old browsers. Absent it,
    // `view` mode simply never fires — which is the safe direction for a feature that
    // spends money.
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }
    this.observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void this.autoTranslate();
        }
      },
      // Ahead of the reader (T2): start when the card is within about a screen
      // below the viewport, so the translation is usually there on arrival.
      // Batched AI makes this cheap: posts arriving together share one call.
      { rootMargin: '0px 0px 600px 0px', threshold: 0 },
    );
    this.observer.observe(this.host.nativeElement);
  }

  private detachObserver(): void {
    this.observer?.disconnect();
    this.observer = null;
  }

  /** The hover trigger. Does nothing unless `hover` is the chosen mode. */
  onCardHover(): void {
    if (this.prefs.autoTranslateMode() === 'hover') {
      void this.autoTranslate();
    }
  }

  /**
   * Translate this post automatically, if it is one of the posts that should be.
   *
   * Every early return here is a call not spent. The eligibility rules live in
   * {@link AutoTranslateEligibility}; the budget lives in {@link TranslationUsage}; this
   * method's only job is to consult both before doing anything, and to stop trying once
   * it has tried.
   */
  private async autoTranslate(): Promise<void> {
    if (this.autoTried || this.translation() || this.aiTranslation() || this.chainTranslation()) {
      return;
    }
    if (!this.eligibility.shouldTranslate(this.display)) {
      return;
    }
    // Only emoji, links or mentions: nothing for an engine to do.
    if (!hasTranslatableText(this.display.reblog ?? this.display)) {
      return;
    }
    // Silent here, unlike the manual path: nobody asked, so there is nothing to explain.
    if (this.alreadyInTargetLanguage()) {
      return;
    }
    // Claimed up front: two intersection callbacks can arrive before the first request
    // resolves, and each would otherwise start its own.
    this.autoTried = true;
    this.detachObserver();
    this.appendMode.set(this.eligibility.appends(this.display));

    // The same chain as the button, minus what a scroll must not do: AI only when the
    // reader allowed automatic translation to spend OpenRouter credit, and no browser
    // model downloads (those need a press). Budgets are checked per engine inside.
    this.autoTranslated.set(true);
    const translated = await this.runChain('auto');
    // A failed automatic translation leaves the original post exactly as it was, which
    // is a perfectly good outcome. Errors belong to translations the reader asked for.
    if (!translated) this.autoTranslated.set(false);
  }

  /**
   * The original post body, for the append view.
   *
   * `renderedContent()` swaps the translation in for the original, which is the right
   * behaviour for replace mode and exactly wrong for a learner: they need both. This
   * renders the untranslated body regardless of translation state, so the append block
   * can show the original above and the translation below.
   */
  protected originalContent = computed(() =>
    compactContentLinks(this.md(this.display.content), this.linkQuoteUrl()),
  );

  protected readonly translatedBody = translatedBody;

  // --- polls ---
  protected poll = computed<Poll | null>(() => {
    return translatedPoll(
      this.display.poll,
      this.translation()?.poll,
      this.chainTranslation()?.text ?? this.aiTranslation()?.text,
    );
  });

  protected pollClosed = computed<boolean>(() => {
    const p = this.poll();
    // Misskey polls vote through the Misskey API; results only for a read-only token.
    return (
      this.capabilities.active ||
      !p ||
      p.expired ||
      p.voted ||
      (this.display.provider === 'misskey' && !this.capabilities.canWriteNote(this.display))
    );
  });

  pollPercent(option: { votes_count: number }): number {
    const total = this.poll()?.votes_count ?? 0;
    return total === 0 ? 0 : Math.round((option.votes_count / total) * 100);
  }

  toggleChoice(position: number): void {
    const p = this.poll();
    if (!p) {
      return;
    }
    if (p.multiple) {
      this.pollSelection.update((sel) =>
        sel.includes(position) ? sel.filter((x) => x !== position) : [...sel, position],
      );
    } else {
      this.pollSelection.set([position]);
    }
  }

  submitVote(event: Event): void {
    event.stopPropagation();
    if (this.display.provider === 'misskey') {
      this.submitMisskeyVote();
      return;
    }
    if (!this.capabilities.canUseServerActions) {
      return;
    }
    const p = this.poll();
    if (!p || !this.pollSelection().length) {
      return;
    }
    this.api.votePoll(p.id, this.pollSelection()).subscribe((updated) => {
      // Reflect the updated poll back onto the status for re-render.
      this.changed.emit({ ...this.display, poll: updated });
      this.pollSelection.set([]);
    });
  }

  /** Mastodon polls that are still open can fetch fresh counts in place. */
  protected canRefreshPoll = computed(() => {
    const p = this.poll();
    return !!p && !p.expired && !this.display.provider && this.capabilities.canUseServerActions;
  });
  protected pollRefreshing = signal(false);

  refreshPoll(event: Event): void {
    event.stopPropagation();
    const p = this.poll();
    if (!p || this.pollRefreshing()) return;
    this.pollRefreshing.set(true);
    this.api.getPoll(p.id).subscribe({
      next: (updated) => {
        this.pollRefreshing.set(false);
        this.changed.emit({ ...this.display, poll: updated });
      },
      error: () => this.pollRefreshing.set(false),
    });
  }

  /** Misskey takes one choice per call; a multiple-choice vote is several calls. */
  private submitMisskeyVote(): void {
    const p = this.display.poll;
    const choices = this.pollSelection();
    if (!p || !choices.length || !this.capabilities.canWriteNote(this.display)) return;
    const ref = this.display.providerRef as MisskeyRef;
    concat(...choices.map((choice) => this.misskeyApi.vote(ref.noteId, choice)))
      .pipe(last())
      .subscribe({
        next: () => {
          this.changed.emit({
            ...this.display,
            poll: {
              ...p,
              voted: true,
              own_votes: choices,
              votes_count: p.votes_count + choices.length,
              voters_count: p.voters_count + 1,
              options: p.options.map((option, i) =>
                choices.includes(i) ? { ...option, votes_count: option.votes_count + 1 } : option,
              ),
            },
          });
          this.pollSelection.set([]);
        },
        error: () => this.actionError.set(this.actionFailureMessage('vote')),
      });
  }

  /**
   * React to this Misskey note with `reaction` (null removes the reader's).
   * Same optimistic pattern as the heart: the response replaces the guess.
   */
  react(reaction: string | null): void {
    if (!this.caps.favourite || this.display.provider !== 'misskey') return;
    this.inFlight.set('favourite');
    this.actionError.set(null);
    const context = this.actionContext();
    this.actions.react(this.display, reaction).subscribe({
      next: (updated) => {
        if (this.actionContext() !== context) return;
        this.inFlight.set(null);
        this.changed.emit(updated);
      },
      error: () => {
        if (this.actionContext() !== context) return;
        this.inFlight.set(null);
        this.actionError.set(this.actionFailureMessage('react'));
      },
    });
  }

  // --- favourited/reblogged-by dialogs ---
  openAccountList(mode: AccountListMode, event: Event): void {
    event.stopPropagation();
    this.accountListMode.set(mode);
  }

  // --- edit history ---
  openHistory(event: Event): void {
    event.stopPropagation();
    this.showHistory.set(true);
  }

  // --- interaction policy / quote revoke ---
  togglePolicyMenu(event: Event): void {
    event.stopPropagation();
    this.permissionsOpen.update((open) => !open);
  }

  setPolicy(policy: string): void {
    this.api.setInteractionPolicy(this.display.id, policy).subscribe((updated) => {
      this.changed.emit(updated);
      this.showPolicyMenu.set(false);
    });
  }

  async revokeQuote(event: Event): Promise<void> {
    event.stopPropagation();
    const quoted = this.display.quote?.quoted_status;
    if (!quoted || !this.canRevokeQuote()) {
      return;
    }
    this.closeMenu(event);
    if (!(await this.dialogs.confirm(this.transloco.translate('statusCard.revokeQuoteConfirm')))) {
      return;
    }
    // The viewer owns the quoted status; revoke this status's quote of it.
    this.api
      .revokeQuote(quoted.id, this.display.id)
      .subscribe((updated) => this.changed.emit(updated));
  }
}

function linkedName(url: string): string {
  try {
    return decodeURIComponent(new URL(url).pathname.split('/').at(-1) ?? '').replaceAll('_', ' ');
  } catch {
    return url;
  }
}

/**
 * `<server>/@user` or `<server>/@user@host` → `/accounts/mk:@user[@host]`,
 * which the profile page resolves through the reader's Misskey server.
 */
export function misskeyProfileRoute(href: string): string[] | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  const match = /^\/@([A-Za-z0-9_]+)(?:@([A-Za-z0-9.-]+))?\/?$/.exec(url.pathname);
  if (!match) return null;
  const host = match[2] && match[2] !== url.host ? match[2] : null;
  return ['/accounts', `mk:@${match[1]}${host ? `@${host}` : ''}`];
}

/** `width / height` for an attachment's preview, from its reported size. */
export function mediaAspect(media: MediaAttachment): string | null {
  const small = media.meta?.small;
  if (small?.width && small.height) return `${small.width} / ${small.height}`;
  const original = media.meta?.original;
  if (original?.width && original.height) return `${original.width} / ${original.height}`;
  if (original?.aspect && Number.isFinite(original.aspect)) return String(original.aspect);
  return null;
}
