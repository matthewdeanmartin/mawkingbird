# Removed tests

A test that disappears is explained here, in the change that removes it. The test
run fails otherwise. Nobody needs to audit lists: read the reasons in the diff.

**Removing tests is fine** when they were renamed, covered code that is gone, or were
badly conceived: pinning an implementation detail, duplicating another test, testing
nothing. It is not a way to make a failing run pass. Whoever removes a test also tells
the owner, with the reason, in their report. The run prints what to say.

```
- test: src/app/example.spec.ts :: Example opens the panel
  reason: renamed
  now: src/app/example.spec.ts :: Example opens the panel at once
  why: The delay is gone, so the name says when it opens.
```

- `test`: the identity as test-manifest.json has it, copied exactly.
- `reason`: `renamed`, `replaced` (the behavior changed on purpose), `moved` (to a
  library), `dead-code` or `poor-test`.
- `now`: the test that covers it today. Required for renamed, replaced and moved; repeat
  the line for several. It must run.
- `why`: a sentence. For `replaced`, what changed and who decided.

Do not edit test-manifest.json or lib-test-manifest.json. A green local run updates
them: new tests are accepted as they are, and explained removals leave. Commit the
result. CI checks without writing. Entries stay as history, newest first.

## 2026-12-18: Standalone fixture cleanup

- test: sample the running Home client in Chromium
  reason: dead-code
  why: This standalone Playwright measurement collected a performance baseline for a deleted fixture harness.

## 2026-11-29: Existing locale test identities

- test: src/app/app.routes.spec.ts :: application routes gives every translated language an index at its folder, in that language
  reason: replaced
  now: src/app/app.routes.spec.ts :: application routes loads each registered tools index at its language folder
  why: The current route model distinguishes registered tools indexes from translated tool paths. The replacement checks each registered index's folder, language and lazy component; the adjacent tool-page test covers translated pages. This audit records the committed contract without changing routes or assertions.

- test: src/app/i18n/i18n.config.spec.ts :: Runtime translation URLs recognizes an explicitly pinned Hindi page without promoting Hindi in production
  reason: replaced
  now: src/app/i18n/i18n.config.spec.ts :: Runtime translation URLs makes Hindi available to both pinned pages and the production interface
  why: Hindi is already supported in production; the existing replacement checks availability and browser-language negotiation instead of the obsolete preview-only expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: TranslocoLocaleSync switches Arabic direction live and respects a public page language
  reason: renamed
  now: src/app/i18n/locale.spec.ts :: TranslocoLocaleSync switches ar direction live and respects a public page language
  why: The same RTL and pinned-page assertions now run parametrically for Arabic, Persian, Hebrew and Urdu; Arabic remains covered as ar.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers ar-EG for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers ar-EG on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers ar-SA for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers ar-SA on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers cs-CZ for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers cs-CZ on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers da-DK for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers da-DK on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers el-GR for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers el-GR on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers et-EE for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers et-EE on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers fi-FI for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers fi-FI on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers fil-PH for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers fil-PH on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers hu-HU for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers hu-HU on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers lt-LT for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers lt-LT on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers lv-LV for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers lv-LV on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers nb-NO for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers nb-NO on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers no-NO for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers no-NO on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers ro-RO for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers ro-RO on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers th-TH for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers th-TH on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/i18n/locale.spec.ts :: supportedLocales offers tl-PH for review while preserving the production fallback
  reason: replaced
  now: src/app/i18n/locale.spec.ts :: supportedLocales offers tl-PH on production and preview builds
  why: This locale is already shipped in production. The existing replacement asserts its negotiated language in both production and preview, replacing the obsolete production-English fallback expectation. This audit changes no locale policy.

- test: src/app/language/status-language.spec.ts :: reader language assessment covers every production and canary locale
  reason: replaced
  now: src/app/language/status-language.spec.ts :: reader language assessment identifies sample prose for every production and canary locale
  why: The existing test checks a corpus sample and successful language detection for each shipped/review locale, strengthening the former coverage check. This audit changes no language assertions.

## 2026-11-29: Urdu support audit

- test: src/lib/language-detection/language-analysis.spec.ts :: language analysis and explanations diagnoses unsupported writing: یہ اردو زبان کا متن ہے
  reason: replaced
  now: src/lib/language-detection/language-analysis.spec.ts :: language analysis and explanations explains established 'ur' prose: 'یہ اردو زبان کا متن ہے'
  why: The current detector and corpus support Urdu; this audit records the existing affirmative Urdu coverage in place of the obsolete unsupported-language case. No assertions were removed or weakened in this integration.
- test: src/lib/language-detection/language-detect-adversarial.spec.ts :: conservative language detection 'und': 'یہ اردو زبان کا متن ہے'
  reason: replaced
  now: src/lib/language-detection/language-detect-adversarial.spec.ts :: conservative language detection 'ur': 'یہ اردو زبان کا متن ہے'
  why: The corpus now expects Urdu rather than unknown for this text; the same adversarial test still runs and verifies the supported language. No assertions were removed or weakened in this integration.

## 2026-11-29: Apps menu label

- test: src/app/shell/shell.spec.ts :: Shell app-mode nav the switcher offers RSS from Mastodon and Mastodon from elsewhere
  reason: renamed
  now: src/app/shell/shell.spec.ts :: Shell app-mode nav the switcher is labelled Apps in every app mode
  why: The owner requested Apps as the menu label; the same mode-switching scenario checks the new label.

## 2026-11-27: Post ••• menu budget 11, Build filter for post, Private like by mode

- test: src/app/accounts/profile/menu-budget.spec.ts :: profile ••• menu budget stays within 10 options: someone you don't follow
  reason: renamed
  now: src/app/accounts/profile/menu-budget.spec.ts :: profile ••• menu budget stays within 11 options: someone you don't follow
  why: The owner raised the ••• menu budget from 10 to 11 options (2026-11-27); the count is in the test name.
- test: src/app/accounts/profile/menu-budget.spec.ts :: profile ••• menu budget stays within 10 options: someone you follow who follows you
  reason: renamed
  now: src/app/accounts/profile/menu-budget.spec.ts :: profile ••• menu budget stays within 11 options: someone you follow who follows you
  why: The owner raised the ••• menu budget from 10 to 11 options (2026-11-27); the count is in the test name.
- test: src/app/accounts/profile/menu-budget.spec.ts :: profile ••• menu budget stays within 10 options: your own profile
  reason: renamed
  now: src/app/accounts/profile/menu-budget.spec.ts :: profile ••• menu budget stays within 11 options: your own profile
  why: The owner raised the ••• menu budget from 10 to 11 options (2026-11-27); the count is in the test name.
- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 10 options: someone else's post
  reason: renamed
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options: someone else's post
  why: The owner raised the ••• menu budget from 10 to 11 options (2026-11-27); the count is in the test name.
- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 10 options: someone else's post with a recording
  reason: renamed
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options: someone else's post with a recording
  why: The owner raised the ••• menu budget from 10 to 11 options (2026-11-27); the count is in the test name.
- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 10 options: your own post
  reason: renamed
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options: your own post
  why: The owner raised the ••• menu budget from 10 to 11 options (2026-11-27); the count is in the test name.
- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 10 options: your own post with a recording
  reason: renamed
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options: your own post with a recording
  why: The owner raised the ••• menu budget from 10 to 11 options (2026-11-27); the count is in the test name.
- test: src/app/moderation/tag-filter-dialog/tag-mute-menu.spec.ts :: TagMuteMenu offers a single Mute tags row however many tags the post has
  reason: replaced
  now: src/app/moderation/tag-filter-dialog/post-filter-menu.spec.ts :: PostFilterMenu offers a single Build filter row however many tags the post has
  why: The owner asked (2026-11-27) to merge Mute tags and Filter this post into one Build filter for post row with Simple and Advanced modes.
- test: src/app/moderation/tag-filter-dialog/tag-mute-menu.spec.ts :: TagMuteMenu hands the picker each valid tag once, ignoring case
  reason: renamed
  now: src/app/moderation/tag-filter-dialog/post-filter-menu.spec.ts :: PostFilterMenu hands the Simple picker each valid tag once, ignoring case
  why: The tag picker is now the Simple mode of the merged filter row.
- test: src/app/posts/status-card/status-card.spec.ts :: StatusCard keeps private likes in the post menu and out of the toolbar with PA both off and on
  reason: replaced
  now: src/app/posts/status-card/status-card.spec.ts :: StatusCard puts Private like in the post menu in Pseudonymity mode and in More tools otherwise
  why: The owner asked (2026-11-27) for Private like in the ••• menu only in Pseudonymity mode, and in More tools otherwise.

## 2026-11-27: Video search sides, Bookmarks tabs, Watch header

- test: src/app/reading/bookmarks/bookmarks.spec.ts :: Bookmarks switches views with a toolbar, not a row of tabs
  reason: replaced
  now: src/app/reading/bookmarks/bookmarks.spec.ts :: Bookmarks switches sections with the underline tab strip, like All | By author below
  why: The owner asked (2026-11-27) for Bookmarks · Likes · History · Read Later to use the same tab strip as the views under it; toolbars are for actions inside a section.
- test: src/app/reading/videos/video-search-page.spec.ts :: VideoSearchPage searches fediverse posts from ?q= and points to the app for YouTube search
  reason: replaced
  now: src/app/reading/videos/video-search-page.spec.ts :: VideoSearchPage shows fediverse results alone, with a way to the YouTube ones
  now: src/app/reading/videos/video-search-page.spec.ts :: VideoSearchPage gives the YouTube side to the app on the web, saying so where the results go
  why: The owner asked (2026-11-27) for two search boxes and one result set at a time, so YouTube results are no longer stacked below the fold under the posts.
- test: src/app/reading/watch/watch.spec.ts :: Watch post access and reveal gates holds the full viewport while open and releases the app chrome on leaving
  reason: replaced
  now: src/app/reading/watch/watch.spec.ts :: Watch post access and reveal gates hides the rails while open, keeps the header and its menu, and lets go on leaving
  why: The owner asked (2026-11-27) for Watch to show its video app's top menu.

## 2026-11-27: YouTube and Fedi Video apps; watch-party replies

- test: src/app/platform/build/app-mode.spec.ts :: modeForUrl puts Watch in Video, wherever it was opened from
  reason: renamed
  now: src/app/platform/build/app-mode.spec.ts :: modeForUrl puts Watch in a video app, wherever it was opened from
  why: Video is now two apps, YouTube and Fedi Video.
- test: src/app/shell/mode-nav.spec.ts :: MODE_NAV marks exactly one Video tab current
  reason: renamed
  now: src/app/shell/mode-nav.spec.ts :: MODE_NAV marks exactly one YouTube tab current
  now: src/app/shell/mode-nav.spec.ts :: MODE_NAV marks exactly one Fedi Video tab current, sharing Search with YouTube
  why: Video's tabs are split between the two apps.
- test: src/app/shell/shell.spec.ts :: Shell app-mode nav adds Watch parties to the ... menu and drops Manage RSS feeds and Drafts
  reason: replaced
  now: src/app/shell/shell.spec.ts :: Shell app-mode nav leaves Videos, Watch parties, Manage RSS feeds and Drafts out of the ... menu
  why: The owner asked (2026-11-27) for Videos and Watch parties to leave the … menu; they are the YouTube and Fedi Video apps in the switcher.
- test: src/app/reading/watch/party-conversation.spec.ts :: Temporary party conversations chat room controls posts chat publicly with the show hashtag, and as a reply when replies are shown
  reason: replaced
  now: src/app/reading/watch/party-conversation.spec.ts :: Temporary party conversations chat room controls replies unlisted without the tag, and posts hashtag chat publicly with it
  why: The owner decided (2026-11-27) that party replies stay unlisted and untagged, since the post they answer gives the context.

## 2026-11-27: The sidebar panel follows pages by message, with actions on empty tabs

- test: src/app/shell/page-panel/page-panel.spec.ts :: PagePanel asks for a web page when given none, and makes no request
  reason: replaced
  now: src/app/shell/page-panel/page-panel.spec.ts :: PagePanel offers actions, not a sentence, beside a tab with no web page
  why: The owner asked (2026-11-27) for actions instead of the "Open a web page" sentence.

- test: src/app/shell/page-panel/page-panel.spec.ts :: PagePanel reads the page from the #fragment, which never reaches the server
  reason: replaced
  now: src/app/shell/page-panel/page-panel.spec.ts :: PagePanel in the Firefox extension sidebar follows each page in place, searching once per page
  why: GitHub Pages' 404 redirect turns the #fragment into ?spa=, so it did reach the server; the sidebar now sends the page by postMessage (owner approved 2026-11-27).

## 2026-11-27: Cancelling a shared post discards it

- test: src/app/shell/app-install/app-install.spec.ts :: ShareTarget closed unsent, hands what was in the box to Home so nothing is lost
  reason: replaced
  now: src/app/shell/app-install/app-install.spec.ts :: ShareTarget cancel discards the shared post, leaving Home's composer empty
  why: The owner decided (2026-11-27) that cancel means cancel; autosave is only for an accidental browser close.

## 2026-11-26: Shared pages open the composer in a dialog

- test: src/app/shell/app-install/app-install.spec.ts :: ShareTarget parks the shared link in an unsent post and goes Home without posting
  reason: replaced
  now: src/app/shell/app-install/app-install.spec.ts :: ShareTarget opens the shared text in a composer dialog, focused at the top, without posting
  now: src/app/shell/app-install/app-install.spec.ts :: ShareTarget closed unsent, hands what was in the box to Home so nothing is lost
  why: The owner asked (2026-11-26) for a shared page to open a focused composer dialog instead of Home's composer wherever Home was scrolled; closing unsent still parks the text in Home.

## 2026-11-26: Posts about a link searches when the link isn't trending

- test: src/app/feeds/link-timeline/link-timeline.spec.ts :: LinkTimeline explains a link the server is not trending instead of showing an error
  reason: replaced
  now: src/app/feeds/link-timeline/link-timeline.spec.ts :: LinkTimeline explains a link nobody found and offers a search for the site
  now: src/app/feeds/link-timeline/link-timeline.spec.ts :: LinkTimeline falls back to searching for the link when it is not trending
  why: A not-trending 404 now falls back to post search (owner request, 2026-11-26); the sentence shows only when search also finds nothing.

## 2026-11-26: Video Subscriptions are YouTube only

- test: src/app/reading/videos/video-items.spec.ts :: mergeFollowedPosts adds who shared an upload, and posts about other videos as their own items
  reason: dead-code
  why: The owner made Video's Subscriptions YouTube only (2026-11-26); fediverse video posts are the Posts tab's, so the merge that folded them in was removed.

- test: src/app/reading/videos/video-items.spec.ts :: mergeFollowedPosts reads a boost as the booster sharing the boosted video
  reason: dead-code
  why: Same removal: no fediverse posts are merged into Subscriptions any more.

- test: src/app/reading/videos/video-items.spec.ts :: mergeFollowedPosts marks Shorts from the feed
  reason: renamed
  now: src/app/reading/videos/video-items.spec.ts :: feedVideos marks Shorts from the feed
  why: It tests feedVideos, not the merge; it moved to a describe named for what it tests.

## 2026-11-26: Inbox views

- test: src/app/feeds/notifications/notifications.spec.ts :: Notifications collapses every like and boost into one row, with +N since the inbox was last read
  reason: replaced
  now: src/app/feeds/notifications/notifications.spec.ts :: Notifications shows likes and boosts in Stats post by post, with faces and +N since last read
  why: The owner split the Inbox into Conversations | Stats | Who | Stream (2026-11-26); likes and boosts are their own always-open Stats view with faces instead of one collapsed row.

## 2026-11-26: legacy starter kits and /follow/ retired

- test: src/app/discovery/starter-collection.spec.ts :: STARTER_COLLECTION ships ten themed kits whose account ids came from their home instances
  reason: replaced
  now: src/app/discovery/starter-collection.spec.ts :: STARTER_COLLECTION ships the Universal kit as the only one outside the catalogue
  why: The owner retired the ten hand-picked legacy kits (2026-11-26); the catalogue from mawkingbird_starters replaces them.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages describes a kit as an ordered list of only the people its page shows
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages keeps search descriptions within the snippet length
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages leaves out an account that has not consented to search listing: { discoverable: false }
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages leaves out an account that has not consented to search listing: { discoverable: null }
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages leaves out an account that has not consented to search listing: { discoverable: undefined }
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages leaves out an account that has not consented to search listing: { indexable: false }
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages leaves out an account that has not consented to search listing: { noindex: true }
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages lists an account that is discoverable and has not opted out of indexing
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages omits opted-out people from a published kit
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages publishes every bundled kit today, each with only consenting people
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages publishes no page for a kit that consent filtering leaves too small
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

- test: src/app/public-pages/features/follow-kits.spec.ts :: public starter-kit pages turns profile HTML into a short plain-text bio
  reason: dead-code
  why: The public /follow/ starter-kit pages were retired with the legacy kits (owner, 2026-11-26); their addresses now redirect.

## 2026-11-26: Even more and a locked … menu

- test: src/app/shell/shell.spec.ts :: Shell account switching opens onboarding from the More menu and closes the menu
  reason: replaced
  now: src/app/shell/shell.spec.ts :: Shell account switching opens Even more from the … menu, closing the menu, and onboarding from there
  why: The owner moved Onboarding, Screen share and Observability out of the … menu into the Even more dialog (spec/sprint/explore-2026-11.md, Sprint 5); the test follows Onboarding there.

## 2026-11-25: podcast pages speak German

- test: src/app/public-pages/podcasts/podcast-pages.spec.ts :: Podcast pages routes the hub and every kit, each indexable
  reason: renamed
  now: src/app/public-pages/podcasts/podcast-pages.spec.ts :: Podcast pages routes every hub and topic, each indexable in its language
  why: There are two hubs now, and the test also checks each route's language and alternates.

- test: src/app/public-pages/podcasts/podcast-pages.spec.ts :: Podcast pages lists every kit on the hub, and every show on its kit, with room for search results
  reason: renamed
  now: src/app/public-pages/podcasts/podcast-pages.spec.ts :: Podcast pages lists every topic on its hub, and every show on its topic, with room for search results
  why: Same checks, run for each language instead of English alone.

- test: src/app/public-pages/podcasts/podcast-pages.spec.ts :: Podcast pages links every topic from the hub
  reason: renamed
  now: src/app/public-pages/podcasts/podcast-pages.spec.ts :: Podcast pages links every topic from the hub, and the YouTubers in its language
  why: The hub's footer link now depends on the language, so the test covers it too.

## Accepted before this check existed (2026-11-25)

Traced by hand when the manifest was refreshed: 23 tests removed by changes from
2026-11-21 to 2026-11-24. Listed in prose, because the manifest no longer has them.

- Renamed or rewritten with the behavior (8): the Watch queue entry, Watch's channel and
  creator links, share destinations, the repost and quote events of StatusCard, where a
  thread puts a new reply, the photo viewer's load-more arrow, and the diagnostics Back link.
- Chinese locales (7): `zh`, `zh-CN` and kin now select Simplified; `zh-Latn-TW` and
  nonsense fall back to English. The old tests said only "not Traditional".
- Profile archive paging (3): removed with the feature when Native profiles became live.
- Reply-guy thread walking (2): replaced by the owner's definition of 2026-11-21.
- Listen and Watch refusing another server's post (2): they open it now. Links with
  credentials, and non-https servers, are still refused.
- Search's media-only query (1): Mastodon refuses it, so Home is scanned instead.

## 2026-11-25: Mastodon content-warning guide

- test: src/app/moderation/mastodon-content-warnings/mastodon-content-warnings.spec.ts :: MastodonContentWarnings signed in, shows the switches instead of the pitch
  reason: replaced
  now: src/app/moderation/mastodon-content-warnings/mastodon-content-warnings.spec.ts :: MastodonContentWarnings signed in, keeps the Mastodon guide before the optional client switches
  why: The owner requested that sign-in keep the Mastodon website instructions first, with Mawkingbird controls explicitly optional below them.

- test: src/app/accounts/sign-in/login-bluesky/login-bluesky.spec.ts :: LoginBluesky sends an already signed-in visitor to Home
  reason: replaced
  now: src/app/accounts/sign-in/login-bluesky/login-bluesky.spec.ts :: LoginBluesky sends an already signed-in Bluesky visitor to Home
  why: Only a Bluesky identity satisfies an explicit Bluesky sign-in request. Mastodon and Anonymous visitors now get the form, with separate regression tests preserving their current identity until they choose to sign in.

## 2026-11-26: Native picture uploads

- test: src/app/platform/http/native-public-http.spec.ts :: says plainly that file uploads are not supported, and sends nothing
  reason: replaced
  now: src/app/platform/http/native-public-http.spec.ts :: explains unsupported video uploads and sends nothing
  why: Picture uploads are now supported. The refusal check remains for unsupported video; a new test verifies picture bytes and alt text use the dedicated authenticated command.

## 2026-11-26: reconcile previously committed Watch mode coverage

- test: src/app/platform/build/app-mode.spec.ts :: modeForUrl /watch keeps the current mode
  reason: replaced
  now: src/app/platform/build/app-mode.spec.ts :: modeForUrl puts Watch in Video, wherever it was opened from
  why: Commit 9a272b53f4 intentionally made Watch enter Video mode. The replacement tests both the plain and query-bearing URL; this records the prior change without deleting coverage.

- test: src/app/platform/build/app-mode.spec.ts :: modeForUrl /watch?youtube=abc keeps the current mode
  reason: replaced
  now: src/app/platform/build/app-mode.spec.ts :: modeForUrl puts Watch in Video, wherever it was opened from
  why: Same already-committed behavior change: the replacement explicitly asserts /watch?youtube=abc selects Video mode.

## 2026-11-27: language coverage

- test: src/lib/language-detection/language-analysis.spec.ts :: ruling languages out by their letters never rules out a Latin language by spelling without its word table
  reason: replaced
  now: src/lib/language-detection/language-analysis.spec.ts :: ruling languages out by their letters uses Icelandic word support before excluding it by spelling
  why: Icelandic now has a word table. The replacement checks exclusion on foreign spelling and preservation of actual Icelandic prose; the old no-table premise no longer applies.

## 2026-12-02: Lite account chooser

- test: src/app/lite/lite-pages.spec.ts :: Lite pages The shell says Lite is Mastodon-only for other accounts
  reason: replaced
  now: src/app/lite/lite-pages.spec.ts :: Lite pages offers the account chooser for an unsupported identity
  why: Commit 4ead8751ee replaced the Mastodon-only message with a working account chooser. The replacement checks its destination for the same unsupported identity.

## 2026-12-05: post action dialog

- test: src/app/posts/status-card/status-card.spec.ts :: StatusCard puts Private like in the post menu in Pseudonymity mode and in More tools otherwise
  reason: replaced
  now: src/app/posts/status-card/status-card.spec.ts :: StatusCard offers one private like in the action dialog in either privacy mode
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/status-card.spec.ts :: StatusCard keeps Post analytics in the post menu and Hide for 30 days in More tools
  reason: replaced
  now: src/app/posts/status-card/status-card.spec.ts :: StatusCard groups Post analytics and Hide for 30 days in the action dialog
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/status-card.spec.ts :: StatusCard ends the post menu with a close row that shuts it and returns focus to •••
  reason: replaced
  now: src/app/posts/status-card/status-card.spec.ts :: StatusCard closes the action dialog and returns focus to •••
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options: someone else's post
  reason: replaced
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget opens grouped actions: someone else's post
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options in Pseudonymity mode: someone else's post
  reason: replaced
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget opens grouped actions in Pseudonymity mode: someone else's post
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options: someone else's post with a recording
  reason: replaced
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget opens grouped actions: someone else's post with a recording
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options in Pseudonymity mode: someone else's post with a recording
  reason: replaced
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget opens grouped actions in Pseudonymity mode: someone else's post with a recording
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options: your own post
  reason: replaced
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget opens grouped actions: your own post
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options in Pseudonymity mode: your own post
  reason: replaced
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget opens grouped actions in Pseudonymity mode: your own post
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options: your own post with a recording
  reason: replaced
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget opens grouped actions: your own post with a recording
  why: The ellipsis opens one grouped dialog directly.

- test: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget stays within 11 options in Pseudonymity mode: your own post with a recording
  reason: replaced
  now: src/app/posts/status-card/menu-budget.spec.ts :: post ••• menu budget opens grouped actions in Pseudonymity mode: your own post with a recording
  why: The ellipsis opens one grouped dialog directly.

- test: tests/bridge.test.mjs :: only matching public and quiet public original posts are projected
  reason: dead-code
  why: The private mirror projection was removed. Cache validation now checks owner and protection independently.

- test: tests/bridge.test.mjs :: one fixed host, no credentials or redirects, bounded responses and server cooldown
  reason: dead-code
  why: The private mirror HTTP client was withdrawn. A separate cache test still checks persistent cooldown across profiles.
