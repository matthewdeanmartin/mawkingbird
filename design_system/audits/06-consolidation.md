# Sprint 6 opening consolidation audit

## Built-in Twitter removed, 2026-12-18

The Twitter connection page and consent dialog are deleted. Home loses the Twitter setup and pause warnings (a connector error notice with a link replaces them), Profile loses the local follow and paid refresh controls, and StatusCard loses the Nitter link. Connector profiles and threads reuse existing Button and link patterns. The scan drops to 2,270 files and 761 candidates; the rest keep their dispositions.

## Generic connector pairing, 2026-12-18

Settings → Connections → Connectors pairs a local connector. Its page uses Field/Control for the address and token, Button to pair, Notice for results, an Item List for paired connectors, and an embedded compact Toolbar per row for Show in Home (pressed), Check and Remove. The scan grows to 2,292 files and 763 candidates. Every other candidate keeps its disposition; two offsets move in edited files.

## Twitter connection recovery, 2026-12-18

Home reuses the feed warning and connector link for enabled follows without a usable key. The reader adds one scanned file, bringing the total to 2,280. All 762 candidate files keep their existing dispositions.

## Home paging, 2026-12-18

The Mastodon pager brings the scan to 2,279 files. It adds no controls. All 762 candidate files keep their existing dispositions.

## Bookmark dialog loading, 2026-12-18

StatusCard loads the existing bookmark-provider dialog on demand. Only
line numbers moved. The scan still covers 2,278 files with 762 candidates.

## Provider actions, 2026-12-18

StatusCard adds one shared Post Action link for the network that needs
sign-in. Thread, Watch and the photo viewer reuse existing controls.
The Bluesky composers show the acting handle. Reviewed 2,278 files with
762 candidate files. The remaining changes are source offsets.

## Misskey post origin, 2026-12-18

StatusCard and Thread gate existing controls by the issuing server. The two
new reference and reader modules bring the scan to 2,277 files. Only source
offsets changed across the 762 candidate files.

## Watch conversation parity, 2026-12-18

The Bluesky reply box uses the same compact Field, Control and Button as
Mastodon chat. The hashtag dialog stays separate. The original-post link
uses Button when Native cannot play an HLS attachment. The author card flows
below the video. Reviewed 2,275 source files and 762 candidates.

## Home writing actions and Algo views, 2026-12-06

Home and Algo use the same Navigation strip as Notifications. Quick Post stays
selected during editing, and Write carries the post into the writing workspace.
Algo includes Relationships on eligible Native accounts.

## Language discovery, 2026-11-29

Added two control candidates: the discovery template and its public landing page.
They reuse Button, Language Select, Account Result Card, adult-content controls
and the existing People tab strip. Public language links remain crawlable inside
a native disclosure. The communities hub adds a Content Link. Reviewed inventory:
2,265 source files, 761 candidate files. Existing Danish changes are preserved.

## Danish language notables, 2026-11-29

Added the Danish people-only kit and hub using existing controls. Empty hashtag
sections are hidden. Refreshed the inventory; no new control candidates or
classifications were introduced.

## Localized tool indexes and language guides

The shared localized tools index uses the existing language picker, content
link and app entry. Language guides link to their tools index with MbContentLink.
Tool templates keep their workbenches and controls. The inventory lists 2,253
source files and 759 candidate files, including the shared tools index template.

## Interface languages, 2026-11-29

The production picker adds nineteen interface languages. Thirty-eight localized
tool pages use the existing Archive Tools and Find Interactions templates.
The inventory lists 2,239 source files and 751 candidate files. The existing
language picker finding moves from line 81 to line 100.

## Native update and archive controls, 2026-11-29

The startup notice adds a shared Button link to the release and a dismissal button.
Storage adds a shared danger Button for the selected Mastodon account and uses the
existing confirmation dialog. The inventory now lists 751 candidate files.

## Lite reading failures, 2026-11-29

Reviewed the regenerated inventory: 750 candidate files and all control types
remain unchanged. Lite thread failures use the existing status and Retry button;
removing the empty-conversation fallback moves two later source offsets only.
Lite reserves bottom space while the existing offline banner is present, keeping
Load more reachable on mobile. The Playwright offline pagination scenario passes.
The App dropdown now includes a Lite link to `/m/home`, using the existing
translated Lite label, shared Menu Item and a decorative lightning icon.

## Production locale promotion

Five new language names move the shared language menu's inventory line from
77 to 82. The archive and interaction tools use the shared direction helper.
The inventory still has 748 candidate files with the same controls.

## Shared archive and interaction tool pages

Twitter Archive Tools and Find Interactions each render every language through
one template. Two candidates disappear as the Greek templates fold into the
shared ones. App entry, sign-in, content links and workbenches use the same
controls.

## Language landing pages and Greek tools, 2026-11-28

The 30 landing pages reuse the existing language checklist and sign-in link.
The two Greek tool templates reuse MbContentLink, OpenApp and, on Find
Interactions, the shared sign-in buttons. The two templates account for the
new inventory candidates. Existing workbenches and controls are shared.

## OAuth isolation, 2026-11-26

Reviewed regenerated inventory: 2222 to 2224 scanned files, all 745 control
candidates unchanged. Two storage/ownership helpers added; no controls changed.

## Rescan when asked, 2026-11-24

Home > Profiles swaps "Refresh people" for Rescan (`mbPostAction`, with its call
count). Line shifts otherwise; dispositions unchanged.

## Live by default, 2026-11-23

Native profiles lose their two legacy "Fetch posts" pill buttons. Home > Profiles
gains Update and Stop (`mbPostAction`), the offline banner gains a saved-copy note
(`MbButton`), and Listen's failure state gains a text link to the original.
Line shifts otherwise; dispositions unchanged.

## Watch chat sign-in, 2026-11-23

Watch's "Sign in with Mastodon to chat here" text becomes a shared button link
to the login page. Line shifts otherwise; dispositions unchanged.

## New people to meet, 2026-11-23

Your own Followers tab opens with an opt-in "New people to meet" panel
(`accounts/new-people-panel`): a person list with three badge-and-reason rows
each, the shared follow button, and a progress bar for the post check. Built
from `MbBadge`, `MbButton`, `MbHelp` and `MbProgress`; own-account analytics
links to it. Profile and analytics lines shift; other dispositions unchanged.

## Discovery rate and top boosters, 2026-11-23

Own-account analytics gains "Discovery rate" (`accounts/discovery-panel`:
stat tiles, a progress bar for the follow check, two plain tables) and "Top
boosters" (`accounts/top-boosters-panel`: a sort button group and a person
list). Built from `MbButton`, `MbProgress`, `MbStatGrid` and `MbHelp`.
Analytics lines shift; other dispositions unchanged.

## Engaged audience panel, 2026-11-23

Own-account analytics gains "When your audience is around"
(`accounts/engaged-audience-panel`) under the decay panel, sharing its
notification read: stat tiles, busiest times, two weekday-by-hour grids
(people reacting, your posts), weekday and language `MbBarList`s. Built from
`MbButton`, `MbBarList`, `MbStatGrid` and `MbHelp`; the grid is bespoke CSS.
Analytics lines shift; other dispositions unchanged.

## Interaction decay and audience composition panels, 2026-11-23

The effective-audience section gains a composition block
(`accounts/audience-composition-panel`: servers, account size, age, cadence
and mutuals) built from `MbBarList`, `MbStatGrid` and `MbHelp`.
Own-account analytics gains an opt-in "When are your posts done?" panel
(`accounts/interaction-decay-panel`) built from `MbButton`, `MbProgress`,
`MbStatGrid` and `MbHelp`, plus a bespoke SVG line chart with a legend, end
labels, a hover crosshair and a table view. Analytics lines shift; other
dispositions unchanged.

## Bluesky sign-out messaging and hosting label, 2026-11-22

Home's Bluesky warning hides its retry button when the cause is a sign-out
(sign in again is the only fix) and the feed-end retry no longer repeats it.
The right rail labels Bluesky-run PDS hosts "hosted by Bluesky". Line shifts
otherwise; dispositions unchanged.

## Back on Network Doctor, viewer and share tidy-ups, 2026-11-22

Network Doctor opens with the shared `app-reading-back` control. The compact
composer's submit button is pushed to the end of its toolbar line. The photo
viewer drops both "Load more" buttons (the end-of-list › arrow loads the next
page) and shows "Show more" only when the clamped caption overflows; its
nested reply Cancel is inset 12px. The share dialog groups destinations into
social, Copy link, and blogs/paste, separated by dividers. Unbird archive
search adds a "Post this" link. Dispositions unchanged.

## Observability split into dashboard, API calls and Logs, 2026-11-22

`/observability` keeps charts and summaries; the per-endpoint table moves to
`/observability/api`, and the error log, diagnostic timeline, client errors
and route log to `/observability/logs` (same component, route data `view`).
These pages, Connection and Storage diagnostics are rails-off wide pages and
open with the shared `app-reading-back` control instead of a text link.
Section action buttons no longer wrap mid-word; diagnostic entries put the
details on their own wrapping line. Dispositions unchanged.

## Composer placeholder and "Show pictures", 2026-11-22

Compose binds its default placeholder through the transloco pipe (it showed
the raw key on Lite). The status card's held-pictures link now reads "Show
pictures". Line shifts only; dispositions unchanged.

## Language-only post search and people language filter, 2026-11-22

Search drops the "search with a common word" outline button (a
language-only post search now uses common words by itself) and adds two
muted status lines: the seeded-words note above post results and the
"N people left out" note under people. Line shifts otherwise; dispositions
unchanged.

## Post images reserve their shape; posts Advanced layout, 2026-11-22

`status-card.html`: post thumbnails get `aspect-ratio` from the attachment's
reported size, so lazy images no longer shift the feed as they load. Search's
posts Advanced panel puts exact phrase, exclude words, posted by and the two
dates in label-beside-field rows (stacked below 420px), keeps Content /
Replies / Sensitive / Search in as one row, and gives Language its own row.
`language-select.ts` styles its own native select to match the page's other
filter selects. Line shifts otherwise; dispositions unchanged.

## Sensitive video button, menu cleanup, 2026-11-22

`status-card.html`: the sensitive warning for a linked video is now the shared
outline MbButton (it used the absolutely positioned `.sensitive-reveal`
overlay outside any positioned parent, so it covered the page). The More
menu's Observability row lost its connection-speed suffix; the component
`shell/connection-chip/connection-speed.ts` was removed (the Observability
page's connection card shows the same figure). Remaining entries are line
shifts; dispositions unchanged.

## Adult filter shown only when relevant, 2026-11-22

The adult filter control in search, the Bluesky panel and the Directory now
renders only when a loaded result is adult, or while set to Only. Line shifts
only; dispositions unchanged.

## Notification digest layout, 2026-11-22

Digest rows now keep the ordinary 42px avatar column (faces stack downward,
each a profile link) instead of a horizontal stack that narrowed the text.
Expanded post lines render the post body as other notifications do, then
"likes · boosts · Open post" and the people as profile links. Remaining
entries are line shifts; dispositions unchanged.

## Notification digest, 2026-11-22

Reviewed the inventory delta (new: the pure `feeds/notifications/notification-digest.ts`
and the `InboxSeen` service). `notifications.html` gains two summary rows
(all likes and boosts; new followers), each a native disclosure button with
`aria-expanded` that lists posts or people. Remaining entries are line
shifts. Candidate membership and dispositions are unchanged.

## Search scroll and language group label, 2026-11-22

Reviewed the inventory delta: line shifts in `search.html` only. No control
was added or changed; Search now scrolls the results box into view when it
is off screen. Candidate membership and dispositions are unchanged.

## Adult badge and search feedback, 2026-11-22

Reviewed the inventory delta. `adult-explain.ts` (already reconciled) gains
the "Adult · reason (i)" badge above results kept by Only adult or revealed
under Hide, using MbHelp. Search's filters-only message gains an outline
MbButton offering a common word for the named language. Remaining entries
are line shifts. Candidate membership and dispositions are unchanged.

## Native evidence for adult and language filters, 2026-11-22

Reviewed 2,140 source files (new: the template-free
`moderation/adult-content/native-evidence.ts` service). Candidate membership
and dispositions are unchanged.

## People by language and Directory filters, 2026-11-22

Reviewed 2,139 source files (new: the pure `language/account-language.ts` and
`language/seed-words.ts`) and 724 candidate files. One candidate is added and
reconciled as backlog: `language/language-select/language-select.ts`, the
post-search language select moved into a shared component, now also used by
People search and the Directory. The Directory gains that select, the adult
filter control, collapsed adult rows, and an outline MbButton to check
unknown people's recent posts. People search gains a "More people" outline
MbButton. No shared widget implementation changed.

## Search failures, 2026-11-22

Reviewed 2,136 source files (new: the pure `discovery/search/search-query-check.ts`).
A failed or filters-only post search now shows an alert in the existing
`search-unavailable` style with the shared outline MbButton "Try again", as the
timeout state already did. Remaining entries are line shifts in `search.html`.
Candidate membership and dispositions are unchanged.

## Adult content filter, 2026-11-22

Reviewed 2,135 source files (new: the pure
`moderation/adult-content/adult-lexicon.ts`, `adult-classifier.ts` and the
`AdultResults` helper) and 723 candidate files. One candidate is
added and reconciled as backlog: `moderation/adult-content/adult-explain.ts`
(a native labelled select with MbHelp, and the collapsed adult row with an
MbHelp explainer and a link-style Show button). Mastodon search and the
Bluesky search panel place that control above their people and post lists
and swap a result card for the collapsed row when it is hidden. No shared
widget implementation changed.

## Language finder and report gate, 2026-11-22

Reviewed 2,131 source files (new: the pure `language/language-catalog.ts` and
`moderation/jurisdiction/jurisdiction.ts`) and 722 candidate files. Two
candidates are added and reconciled as backlog:
`language/language-finder/language-finder.ts` (a native combobox input with a
listbox of at most 12 options, in a Dialog with an outline MbButton) and
`moderation/report-gate/report-gate.ts` (MbNotice, plain links and a
link-style rules toggle inside the report Dialog). The report dialog's
category select became triage choice buttons and MbButton alternatives; the
post search language select gained option groups and an "All languages…"
entry. No shared widget implementation changed.

## Hashtag analytics and account names, 2026-11-21

Reviewed all 710 candidate files against the previous inventory. Candidate
membership and control counts stayed the same. The timing charts share a
baseline and tick row. Member previews use the compact account card, and
account name labels reuse the custom emoji renderer.

## Bluesky signup footer, 2026-11-21

The prerendered signup page uses the shared content-link directive for its
Instagram, creator and power-user guides, matching the Mastodon signup page.
The inventory still has 710 candidate files.

## Home handoff and Watch chat, 2026-11-21

Reviewed the inventory delta across 710 candidate files. Home reuses the
existing Compose button. Watch chat uses a multiline native control in its
existing labelled field. Candidate membership and dispositions are unchanged.

## Poll editing and reader typography, 2026-11-21

Reviewed 2,089 app files and 710 existing candidates. The Compose and Write
poll controls now consult the same option limits. The inventory records one
shifted Compose source line. All candidate dispositions still apply.

## Wellness check-in, breaks and fade, 2026-11-20

Reviewed 2,051 source files (new: the pure `wellness/usage-clock-model.ts`,
the `UsageClock` and `BreakReminders` services) and 700 candidate files. One
candidate is added and reconciled as adopted scope:
`wellness/wellness-time.ts` composes the shared Dialog and MbButton for the
check-in (intent buttons plus a native budget select) and MbButton for the
break suggestion. The Wellness settings page regroups its protection
switches under one labelled row (the rows had no label cell and fell into the
label column). Remaining entries are line shifts. No shared widget
implementation changed.

## Catch-up, Algo view picker and discovery windows, 2026-11-20

Reviewed 2,047 source files (new: the pure `feeds/catch-up/catch-up-model.ts`
and `wellness/discovery-window-model.ts`, the `DiscoveryWindow` service and
guard) and 699 candidate files. Four candidates are added and reconciled as
backlog: `feeds/catch-up/catch-up.html` (native range/kind/sort selects,
expandable person rows, Finish/Start buttons), `feeds/algo/algo-view-tabs.ts`
(the two route tabs became one native select, because three translated view
names no longer fit a phone row), `wellness/discovery-closed/discovery-closed.ts`
(four one-tap length buttons and plain links) and
`wellness/discovery-banner.ts` (a status line with a link-style Close button).
The Feeds landing list gains a Good Stuff row in the existing `list-row`
style. Remaining entries are line shifts. No shared widget implementation
changed.

## Wellness settings and quiet counts, 2026-11-20

Reviewed 2,038 source files (new: the pure `wellness/wellness-model.ts`, the
`wellness/wellness.ts` service and the settings page component) and 695
candidate files. The new candidate `settings/wellness/settings-wellness.html`
uses the same native `ssection`/`srow`/`checkline` checkbox and radio rows as
Writing's Home composer section and is reconciled as backlog with the other
native settings forms. Existing analytics tabs (list, tag, starter
collection), the Home command bar's Analytics button, the post menu's
analytics item, the Algo Calm toggle and the hover-card mounts are now wrapped
in Wellness conditions; their controls are unchanged and the entries are line
shifts. No shared widget implementation changed.

## Bot labels, style and people who react, 2026-11-20

Reviewed 2,034 source files (new: the pure `accounts/account-signals.ts`) and
694 candidate files. The new candidate `accounts/bot-signals/bot-signals.ts`
replaces the profile header's unstyled `.badge` "Bot" span with MbBadge, adds
a rhythm MbBadge and an MbHelp explainer, and is reconciled as adopted scope.
Account analytics adds a "Style and signals" tile section, a native "People
who react" section (tiles and the existing counted list), and a "Different
boosters" tile, all with MbHelp. The remaining entries are line shifts. No
shared widget implementation changed.

## Analytics history and explainers everywhere, 2026-11-20

Reviewed 2,032 source files (new: the pure `accounts/analytics-history.ts`) and
693 candidate files, with no new candidate files. Feed analytics adds shared
`MbHelp` (?) explainers to its ten headline tiles. Account analytics adds them
to its remaining seven tiles, plus a native-only history section: period
tiles, a single-series month bar chart with a matching table, a Download CSV
MbButton and a follower table. The post page adds a native-only arrival table.
The other changes are line shifts. No shared widget implementation changed.

## Post analytics page and native archive analytics, 2026-11-20

Reviewed 2,031 source files and 693 candidate files. New candidate
`posts/post-analytics/post-analytics.html` (the `/statuses/:id/analytics`
page) uses MbPageHeader, MbHelp explainers, one MbButton for the booster
lookup and native links; it is reconciled as adopted scope. The status card's
More tools dialog gains a "Post analytics" mbMenuItem link. Account analytics
adds a native-only Continue MbButton for an unfinished archive catch-up, and
the remaining changes are line shifts. No shared widget implementation changed.

## Analytics stat explainers, 2026-11-20

Reviewed 2,026 source files (new: the pure `accounts/reach-model.ts`, which has
no controls) and 692 candidate files. Account analytics adds shared `MbHelp`
(?) explainers to nine stat tiles: favourites, boosts, replies received,
engagements per post, followers, following, Est. reach, Est. reach / thread
and Could have reached. Its added `shared` findings are those MbHelp adoptions,
and the remaining entries are line shifts. A `.tile-head` row uses negative
margins so the 32px help trigger (44px on coarse pointers) does not make
explained tiles taller; check tile alignment on touch in owner acceptance. No
shared widget implementation changed.

## Shared pack-language picker, 2026-11-19

Reviewed 2,025 source files and 692 candidate files after extracting the
Pack languages select into one component used by curated starter packs and
Radio podcast kits. The new picker is a native labelled select with the
existing pack-control styling; the Radio page now keeps it visible while a
kit loads. The new component is an adopted candidate in reconciliation.
Bundled starter-pack controls retain their known/all choices and existing
behavior. Other inventory changes are source-line shifts; no design-system
widget changed.

## Chat with suggestions, 2026-11-16

Reviewed the regenerated inventory after the Chat with box gained a native
`<datalist>` of suggested handles. A datalist suggests without restricting
input and adds no control candidate; `conversations.html` findings only shifted
lines. No shared widget implementation changed.

## Shared-link failure states and nav fit, 2026-11-16

Reviewed the regenerated inventory after making shared-link failures actionable.
`profile.html` gains one `.btn btn-outline` link ("Open the profile on {host}")
inside the existing profile-error block, matching its neighbouring Retry and
Search actions; the block's legacy-button disposition stands. `tag.html` gains a
`mbButton variant="link"` Try again for a failed timeline, distinct from the
empty-tag message. A failed Bluesky starter pack adds an `mbContentLink` to the
pack on bsky.app beside its Retry, and a failed Bluesky feed adds an
`mbButton variant="link"` Try again plus a plain link to bsky.app; both sit in
the existing error states, whose dispositions stand. Watch's unavailable state
gains two plain links (original post, browse videos). The primary nav's labels now carry full/short spans and
aria-labels for NavFit; the shell nav is not a design-system widget and its
inventory findings only shifted lines. No shared widget implementation changed.

## One Add account entry and web-free Relationships, 2026-11-16

Reviewed the regenerated inventory after replacing the per-network add-account
buttons with one entry that opens `add-account-dialog.ts` (MbDialog around the
login chooser's network doors, now the shared `LoginDoors` component). The shell
menu and account picker each lose one or two native/shared button findings; the
first-run modal gains one native network button for Misskey, matching its
existing Bluesky and Mastodon buttons. The browser-only `algo-people.ts` is
deleted (web no longer has Relationships), and `algo-people-native.ts` drops its
member rail and profile links. Other entries are line shifts. No shared widget
implementation changed.

## Native Profiles three-sprint correction, 2026-11-15

Reviewed the correction that puts the blogroll in the left rail and restores the usual right rail. The per-post Mark read button is removed; Profiles reuses RSS's observed-scroll directive and auto-loads cached pages when the accessible More control approaches the viewport. `home-profiles.ts` retains MbPostAction for toolbar and paging actions and MbDialog for collection status. The new load-more directive is behavior-only and adds no candidate styling. Tablet focus and long-session scrolling need owner review. No shared design widget implementation changed.

## Native Profiles data dialog, 2026-11-15

Reviewed the regenerated inventory after adding a Native-only Data activity button and shared MbDialog to the Profiles reader. Its extra shared findings are MbDialog/MbPostAction adoption and line shifts; the native read checkbox is unchanged. The new right-rail candidate and shell line shift remain reconciled below. The dialog contains a read-only status table and a compact Refresh action; review tablet table scrolling in owner acceptance. No shared widget implementation changed.

## Earlier Native Profiles right-rail pass, superseded 2026-11-15

Reviewed the regenerated inventory after moving the Native Profiles queue from the middle column into a dedicated right rail. The new `home-profiles-rail.ts` candidate contains native row buttons with selected state and cached counts; its reconciliation entry records the desktop/tablet keyboard and contrast review. The reader's removed selector shifts its remaining candidate line numbers. The shell change shifts line numbers only. No shared widget implementation changed.

## Stable public legal page, 2026-11-15

Reviewed the regenerated inventory after separating the public legal document
from its in-app hub. The public article's shared-link findings decreased from
16 to 10 as its legal link list moved into one repeated template row. The
component still uses the same shared content links; its reconciliation
disposition is unchanged. The in-app hub adds no control candidates.

## Native Algo People split, 2026-11-15

Reviewed the regenerated inventory after adding Native-only People group and post-bin controls plus a member rail. The new `algo-people-native.ts` candidate uses MbPostAction for compact actions and native links for profile navigation. Its reconciliation entry retains narrow-screen and keyboard review. The shared profile and post-embed findings moved with concurrent source edits; their dispositions remain unchanged. No shared widget implementation changed.

## Post embed validation, 2026-11-15

Reviewed the inventory after validating media dimensions and poll counts in
copied post HTML. Its existing disclosure candidate moved from line 151 to 166;
there are no new controls or changed reconciliation dispositions.

## Shared profile content rail, 2026-11-15

Reviewed the regenerated inventory after adding the person-page content rail.
One new candidate uses MbPostAction for accessible post-type controls. The
reconciliation entry records its adopted scope and the sampled-count and
narrow-screen behavior to retain. Existing profile findings shifted line numbers.

## Native profile reader, 2026-11-15

Reviewed the regenerated inventory after adding the Native Profiles reader and
Home dropdown. The reader adds one candidate file with shared compact actions,
profile selection buttons and a read checkbox; its partial-adoption entry in
11-reconciliation.json records the remaining control and narrow-screen review.
The existing browser Algo People candidate remains in the inventory. Shell
navigation findings move with the new Native-only dropdown; web navigation is
unchanged.

## Native connector cleanup, 2026-11-15

Reviewed the regenerated inventory after the native connector changes. Three
non-candidate UI files were removed, reducing scanned files from 1,850 to 1,847.
The 639 candidate files and their dispositions are unchanged. The paste
connection template loses its feed subscription controls, reducing its lexical
findings from 14 to 10. The Twitter connection template keeps 83 findings;
wrapping proxy controls for web-only use shifts their source lines. No
reconciliation entry is added or removed.

## Chat emoji response shortcut, 2026-11-14

The emoji response action is now an accessible icon immediately after Like.
It anchors a shared roomy Popover with lazy EmojiPicker content, light dismissal,
Escape/focus restoration and a close control. Selecting an emoji posts a reply
with the target visibility and recipients. Emoji-only replies render as reaction
buttons with distinct-person counts and a pressed state for the reader; clicking
your reaction removes it. Replies containing words remain ordinary messages. Touch actions stay visible and meet 44px targets. The chat
browser fixture exercises picking, sending and grouping at desktop/mobile widths.
Reviewed the regenerated inventory: candidate membership remains unchanged.

## Chat menus and conversation boundaries, 2026-11-14

Reviewed the regenerated inventory: 639 candidate files remain, with no candidates
added or removed. Chat replaces its bespoke horizontal moderation menu with
PostMenu/MenuItem rows and a separate Dialog for deliberate moderation choices.
New Chat with, private-chat, sound and emoji controls use shared Buttons. Block,
report and remove use danger tokens; menu items share typography and row layout.
The recipient field stays outside the narrow-screen drawer. Existing conversation
filters and transcript actions remain partial adoption. The reconciliation entry
records that scope; chat.browser.mjs exercises desktop/mobile menus and dialogs.

## Native build policy, 2026-11-13

Reviewed the regenerated inventory: two new build-policy source modules increase
the scanned-file count only. No controls or candidate files were added/removed;
all 639 existing dispositions in 11-reconciliation.json remain applicable.
The native index uses the same app-root and introduces no shared widget changes.

## Compact content links and translation-source correction, 2026-11-13

Reviewed post, Chat and Inbox link rendering together. URL labels now retain the
host plus twenty trailing characters; full hrefs and authored labels remain intact.
Native links in Inbox/Chat excerpts keep their own navigation rather than activating
the containing row. AI/chat text still uses Angular text interpolation, with native
anchors only for parsed HTTP(S) URLs. No trusted-HTML bypass is introduced.
The generated inventory adds/removes no candidates; existing post, conversation and
notification controls shift by line number. Their adoption classifications remain.
Browser fixtures now include 4 KB URLs and assert label length, narrow layout and
navigation to the entire destination; unit tests cover the mislabeled Japanese post.

## Profile Back placement correction, 2026-11-13

Back now leads each platform's profile action row, beside the account menu when
available. The banner remains directly below app navigation; Back never consumes
a profile tab. Narrow action rows wrap below the banner without moving the avatar.
Loading/error states retain their Back control when no banner is displayed.
Reviewed the regenerated inventory: no added or removed candidates; only profile
HTML findings shift by source line number. The real Profile browser story covers
Mastodon, Bluesky, Misskey, RSS, Twitter, self and OpenRouter at desktop/mobile widths.

## Reading history and consistent Back, 2026-11-13

Reviewed the regenerated inventory: one added candidate, `shell/reading-back.ts`,
uses the shared link-variant MbButton and translated Back label with a decorative
arrow. Profile removes its platform-specific outline button, tab-row Back and
error-state duplicates. Thread supplies the same header during loading, success
and errors; Forum removes its separate link to the discussion list. Removed
profile Back CSS is no longer needed. Other findings in StatusCard and Thread
shift only by source line number. No candidate files were removed.

The navigation story exercises ten loaded pages, nested browser/internal Back,
Forward, desktop/mobile layout, focus return and delayed content resizing using
the production history service, outlet directive and Back control.

## Focus points, federated feed filters, admin hashtags and metrics, 2026-11-11

Two candidates are added, both adopted scope: `focal-point/focal-point-dialog.ts` (Dialog,
two-axis slider, MbButton) and `admin/tags/admin-tags.ts` (MbCheckbox switches, MbButton).
`compose/compose.html` and `status-edit/status-edit-dialog.html` gain an outline 🎯 MbButton
per image beside the existing ones; `pages/server-feed/server-feed.html` gains an
MbToolbar with two MbToolbarButton toggles (Other servers only, Media only);
`admin/admin-shell/admin-shell.html` gains a Hashtags tab link; `admin/metrics/admin-metrics.html`
gains breakdown rows and a native retention table. No shared widget changed.

## Bio globe, server suggestions, posting defaults, follow languages, admin triage, 2026-11-11

Three candidates are added, all adopted scope: `pages/find-friends/server-suggestions.ts`
(AccountResultCard rows, link-variant MbButton), `pages/profile/follow-languages-dialog.ts`
(Dialog, MbCheckbox, MbButton, MbNotice) and `pages/settings/posting-defaults/posting-defaults.ts`
(summary sentence, link-variant MbButton opening PostPermissions, MbSaveFeedback). The
default-visibility dropdown on Settings → Privacy and Settings → Writing is replaced by
that row; `post-permissions/post-permissions.ts` gains a defaults mode (no new controls).
`pages/profile/bio-translation/bio-translation.ts` replaces its outline "Translate bio" and
"Hide" buttons with one MbPostAction 🌐 toggle after the bio and link-variant language
choices. `pages/settings/privacy/settings-privacy.html` gains three MbCheckbox rows;
`pages/settings/profile/settings-profile.html` gains MbCheckbox tab switches and a
Field/Control textarea with an outline MbButton; `admin/reports/admin-reports.html` gains a
compact Field/Control category select and a link-variant Unassign;
`admin/trends/admin-trends.html` gains links and publishers rows with the existing
approve/reject MbButtons; `admin/announcements/admin-announcements.html` shows an MbNotice
link on real servers. No shared widget changed.

## ••• menu budget, filter a post, conversations, domain block, server policies, 2026-11-11

Two candidates are added: `filter-post-dialog/filter-post-dialog.html` (adopted
scope: Dialog, Field/Control select and input, MbButton, MbNotice) and
`menu-budget.ts` (lexical only: it counts menu controls, renders none). The ••• menus
are consolidated to stay within ten options (`menu-budget.spec.ts` files):
`status-card/status-card.html` moves Radio, Listen, code copy/save, Embed, Read aloud,
Download media and Save as to-do from all three post menus into one MbDialog "More
tools" (MbMenuItem rows), adds a "More tools…" and a "Filter this post…" MbMenuItem,
and mounts the filter dialog; `pages/profile/profile.html` moves Radio, Slide show,
QR, Download media, Feature, Copy account, both Trust toggles and Remove follower from
the Mastodon account menu into an MbDialog "More options" with three headed groups
(MbMenuItem rows), adding Block domain there. `pages/conversations/conversations.html`
gains two native rows (Mark as unread, Remove from this list) matching its existing
••• panel. `pages/server-announcements/server-announcements.html` gains two
MbDisclosure sections (privacy policy, moderated servers).
`pages/settings/filters/settings-filter-edit.html` gains a list of filtered posts with
native links and link-variant MbButton Remove. No shared widget changed.

## Mastodon parity: full post editing and poll refresh, 2026-11-11

One candidate is added, adopted scope: `status-edit/status-edit-dialog.html`
(wide Dialog, Field/Control, MbCheckbox, MbButton outline and link variants,
MbNotice; native fieldsets and a hidden file input behind an MbButton).
`status-card/status-card.html` gains a link-variant MbButton "Refresh" in the
poll footer and mounts the edit dialog; its inline editor remains for Bluesky
replace only. No shared widget changed.

## Mastodon parity: link posts, Home origin, hashtag refine, featured hashtags, 2026-11-10

Reviewed 1,794 source files and 623 candidate files. One candidate is added,
adopted scope: `pages/link-timeline/link-timeline.html` (page head, MbContentState,
MbButton, StatusCard). Existing candidates: `pages/home/home.html` gains a compact
Field/Control select (🌐 which servers) beside the existing 📅 select, no new
toolbar buttons (stays partial adoption); `pages/tag/tag.html` gains an
MbDisclosure "Refine" panel with compact Field/Control inputs, an MbCheckbox and
MbButton Apply / link-variant Clear (the file stays backlog for its older tabs and
buttons); `pages/server-feed/server-feed.html` gains a native text link under each
News card; `pages/profile/profile.html` gains a line of native hashtag links in the
header and a status line with a native "Show all posts" link (no new buttons in
the four-button filter row); `compose/compose.html` replaces the red draft-save
alert and its Download button with a muted status line. No shared widget changed.

## Install app and share target, 2026-11-10

Reviewed 1,790 source files and 622 candidate files. One candidate is added:
`pages/settings/app/settings-app.ts` (MbSettingsRow, one MbButton), adopted
scope. `shell/app-footer/app-footer.ts` gains one plain footer link matching its
existing rows. `app-install/share-target.ts` has no template and
`app-install/app-install.ts` is a service. No shared widget changed.

## Phanpy parity: bio translation, camera, read aloud, AI alt text, 2026-11-10

Reviewed 1,787 source files and 621 candidate files. One candidate is added:
`pages/profile/bio-translation/bio-translation.ts` (small outline MbButtons),
adopted scope. `compose/compose.html` gains an MbPostAction camera button with
a hidden capture input beside the existing 📎 pair, and a small outline MbButton
(✨) per image attachment. `status-card/status-card.html` gains an MbMenuItem
(Read aloud) in each ••• menu. `lightbox/lightbox.html` gains native pill
buttons for AI description and reading the description, styled for the dark
overlay like its existing close and navigation buttons (stays as classified).
`speech/speech-reader.ts` and `image-describer/image-describer.ts` are services
with no controls. No shared widget changed.

## Phanpy parity: profile images, collections, annual reports, 2026-11-10

Reviewed 1,784 source files and 620 candidate files. Two candidates are added,
both adopted scope: `collection-settings-dialog/collection-settings-dialog.html`
(Dialog, Field/Control name, description and language select, MbCheckbox for
sensitive and discoverable, MbButton, MbNotice) and
`pages/annual-report/annual-report.html` (MbPageHeader, MbSection, MbContentState,
MbButton, MbNotice, native report tables). Existing candidates:
`pages/settings/profile/settings-profile.html` gains current-image previews,
Field/Control image descriptions, small outline MbButtons to remove an image and
an app-confirm-dialog (stays as classified); `pages/collection/collection.html`
gains native Edit collection and Report collection buttons matching its existing
action row and a sensitivity badge; `pages/lists/lists.html` gains a native
"More options…" button beside the existing native create row (stays backlog);
`report-dialog/report-dialog.html` gains one text line; `pages/profile/profile.html`
gains one native menu link. No shared widget changed.

## Phanpy parity: featuring, familiar followers, image metadata, 2026-11-10

Reviewed 1,778 source files and 618 candidate files; none added or removed.
`pages/profile/familiar-followers/familiar-followers.ts` and
`compose/image-description.ts` have no control candidates (links and a
parser). `pages/profile/profile.html` gains a native ••• menu button (feature
or stop featuring) matching its existing panel and a native Remove button per
featured row on your own profile, styled like the existing featured follow
buttons. `compose/compose.html` gains a status note under a prefilled alt-text
field. Existing candidates otherwise shift lines only. No shared widget changed.

## Phanpy parity: notes, reports, lists, QR, embed, 2026-11-10

Reviewed 1,776 source files and 618 candidate files. Five candidates are
added: `account-note-dialog/account-note-dialog.ts` (Dialog, Field/Control
textarea, MbButton, MbNotice), `list-settings-dialog/list-settings-dialog.ts`
(Dialog, Field/Control, MbRadioGroup for the list reply policy, MbButton,
MbNotice), `post-embed/post-embed-dialog.html` (wide Dialog, read-only
Field/Control, MbButton, sandboxed preview iframe) and
`profile-qr/profile-qr-dialog.html` (Dialog, MbButton, MbNotice, native camera
video) are adopted scope. `post-embed/post-embed.ts` is lexical only: its
`<details>` and `<figure>` are strings in the exported HTML. Existing
candidates: `report-dialog/report-dialog.html` gains MbCheckbox rows for server
rules and remote forwarding (stays partial adoption);
`pages/list-timeline/list-timeline.html` gains one MbButton;
`pages/lists/lists.html` gains a native reply-policy select beside the existing
native create input (stays backlog); `pages/profile/profile.html` gains native
menu buttons matching its existing ••• panel and a private-note edit button;
`status-card/status-card.html` gains an MbMenuItem in each ••• menu. No shared
widget changed.

## Misskey search and hashtag pages (M3), 2026-11-10

Reviewed 1,754 source files and 611 candidate files. Two candidates are added:
`pages/misskey-search/misskey-search.html` (Field/Control, MbButton, and an
MbToolbar of MbToolbarButtons for Notes, People and Hashtags) and
`pages/misskey-tag/misskey-tag.ts` (MbButton load more). Both are adopted scope.
Routing picks them over the shared search and tag pages only for Misskey
accounts. No shared widget changed.

## Tap a word (L1), 2026-11-10

Reviewed 1,766 source files and 613 candidate files. One candidate is added:
`learn/word-lookup-panel.ts`: MbButton for the AI explanation, and the post's
words as native buttons styled as inline text, a new inline control with no
shared equivalent. Adopted scope. `status-card/status-card.html` gains one
MbPostAction (📖) beside 🌐 and a lazily created panel. No shared widget changed.

## Misskey feeds (M3 part 2), 2026-11-10

Reviewed 1,758 source files and 612 candidate files. One candidate is added:
`pages/misskey-feed/misskey-feed.ts` (MbButton to follow a channel, to approve
channel following and to load more). Adopted scope. The Feeds page's Misskey
sections (`pages/lists/misskey-feed-sections.ts`) are links only and are not a
candidate; `pages/lists/lists.html` gains one host element and stays backlog.
No shared widget changed.

## Misskey visitor (MA), 2026-11-10

Reviewed 1,755 source files and 611 candidate files; none added or removed.
Three existing candidates gain controls, all shared components: the Misskey
sign-in page adds an outline MbButton ("Look around without an account"), the
profile page adds the visitor's browser-local Follow MbButton, and Home adds an
MbNotice for the visitor. No shared widget changed.

## Misskey writing (M2), 2026-11-09

Reviewed 1,744 source files and 608 candidate files. Two candidates are added:
`providers/misskey/misskey-compose.html` (adopted scope: Field/Control,
MbCheckbox and MbButton throughout; the file input is a hidden native input
opened by an MbButton) and `status-card/status-reactions.ts` (backlog: the
reaction chips become native buttons when the reader can react, plus a "+"
button for the emoji picker). Home gains the Misskey composer and a one-time
write-approval `mb-notice` with an MbButton; the Misskey profile gains
Follow, Mute and Block MbButtons; the status card gains a Delete post action
for the reader's own Misskey notes. No shared widget changed.

## Misskey profiles and notifications, 2026-11-09

Reviewed 1,741 source files and 606 candidate files; no candidate is added.
The profile page gains an `MbButton` link, "Open on Misskey", in the
read-only Misskey branch (no follow, tabs or analytics, like Twitter
profiles). The notifications page gains one native source button,
"Misskey", in its existing segmented source row, matching its Mastodon and
Bluesky neighbours. No shared widget changed.

## Translation footnotes behind help; no-translator notice, 2026-11-09

Reviewed 1,741 source files and 606 candidate files; no candidate is added.
The status card's three translation footnotes (server, AI, fallback chain)
move into the shared `mb-help` popover instead of a line under every
translated post. Home gains an `mb-notice` for Misskey accounts when
automatic translation is on but no engine can run, with one `MbButton`
(turn on MyMemory) and a settings link. No shared widget changed.

## Misskey translation offer and wrong-door hint, 2026-11-09

Reviewed 1,741 source files and 606 candidate files; no candidate is added.
Home gains a one-time `mb-notice` for Misskey accounts offering
translate-as-you-scroll, with two `MbButton`s (accept, decline). The Mastodon
sign-in page gains an `mb-notice` that links to the Misskey sign-in when the
typed server turns out to be Misskey, shown in place of the connection help.
The Misskey sign-in field gains a native `datalist` of suggested servers.
Existing candidates shift lines only. No shared widget changed.

## Misskey sign-in and Home timelines, 2026-11-09

Reviewed 1,740 source files and 606 candidate files. One candidate is
added: `pages/login-misskey/login-misskey.html`, the MiAuth sign-in page, with
one shared `MbButton` submit in the same card layout as the Bluesky page.
Home gains a `mb-toolbar` of `mbToolbarButton`s for the Misskey timeline
(Home, Social, Local, Global) and an `MbButton` Retry on the Misskey error
notice; the shell account menu gains one `menu-action` item like its
neighbours. The status card gains a read-only reaction list in its own
`status-reactions` component (no controls, so not a candidate).
Existing candidates shift lines only. No shared widget changed.

## Polish tool pages, 2026-11-01

Reviewed 1,485 source files and 449 candidate files. Seventeen candidates are
added: the Polish twins of the tool pages (`<page>.pl.html`, and
`tools/tools-index.pl.html` for /pl/), each with its German twin's
disposition. They use the same controls with Polish words; the Bluesky ⇄
Mastodon twin writes each direction out because Polish declines the network
names. Existing candidates shift lines only. No shared widget changed.

## Italian tool pages, 2026-11-01

Reviewed 1,468 source files and 432 candidate files. Seventeen candidates are
added: the Italian twins of the tool pages (`<page>.it.html`, and
`tools/tools-index.it.html` for /it/), each with its German twin's
disposition. They use the same controls with Italian words. The language menu
picks the new version up from the registry; no other template changed.
Existing candidates shift lines only. No shared widget changed.

## Portuguese tool pages and the language menu, 2026-11-01

Reviewed 1,451 source files and 415 candidate files. Eighteen candidates are
added. Seventeen are the Portuguese (Brazil) twins of the tool pages
(`<page>.pt.html`, and `tools/tools-index.pt.html` for /pt/), each with its
German twin's disposition. The eighteenth is `focused-apps/language-versions.ts`:
the language switch, which was a row of plain links, is now one shared
`MbPopover` (list layout) naming the current language, with every version as
a link inside (adopted scope). The tool index templates use the same
component instead of their hand-written header links, and `focused-page.css`
drops the unused `.language-switch` rules. No shared widget changed.

## Korean tool pages, 2026-11-01

Reviewed 1,434 source files and 397 candidate files. Seventeen candidates are
added: the Korean twins of the tool pages (`<page>.ko.html`, and
`tools/tools-index.ko.html` for /ko/), each with its German twin's
disposition. They use the same controls with Korean words. The other index
headers gain a plain 한국어 link; `focused-page.css` adds
`word-break: keep-all` under `:lang(ko)`. Existing candidates shift lines
only. No shared widget changed.

## Traditional Chinese tool pages, 2026-10-31

Reviewed 1,417 source files and 380 candidate files. Seventeen candidates are
added: the Traditional Chinese twins of the tool pages
(`<page>.zh-hant.html`, and `tools/tools-index.zh-hant.html` for /zh-hant/),
each with its German twin's disposition. They use the same controls with
Chinese words. The other index headers gain a plain 繁體中文 link;
`focused-page.css` adds strict line breaking under `:lang(zh)`. Existing
candidates shift lines only. No shared widget changed.

## Spanish tool pages and the lighter registry, 2026-10-31

Reviewed 1,400 source files and 363 candidate files. Seventeen candidates are
added: the Spanish twins of the tool pages (`<page>.es.html`, and
`tools/tools-index.es.html` for /es/), each with its German twin's
disposition. They use the same controls with Spanish words. The other index
headers gain a plain Español link. The registry split (translations out of
`focused-tools.json`) and the derived page tables touch TypeScript only; the
bridge and search pages' language subclasses lost their root overrides.
Existing candidates shift lines only. No shared widget changed.

## French tool pages, 2026-10-31

Reviewed 1,381 source files and 346 candidate files. Seventeen candidates are
added: the French twins of the tool pages (`<page>.fr.html`, and
`tools/tools-index.fr.html` for /fr/), each with its German twin's
disposition. They use the same controls with French words. The other index
headers gain a plain Français link. Existing candidates shift lines only. No
shared widget changed.

## Japanese tool pages, 2026-10-31

Reviewed 1,364 source files and 329 candidate files. Seventeen candidates are
added: the Japanese twins of the tool pages (`<page>.ja.html`, and
`tools/tools-index.ja.html` for /ja/), each with its German twin's
disposition. They use the same controls with Japanese words. The language
switch now lists every version; `focused-page.css` adds Japanese line
breaking under `:lang(ja)`. Existing candidates shift lines only. No shared
widget changed.

## German tool pages, 2026-10-31

Reviewed 1,347 source files and 312 candidate files. Seventeen candidates are
added: the German twins of the tool pages (`<page>.de.html`, and
`tools/tools-index.de.html` for /de/), each with its English twin's
disposition. They use the same controls with German words. The tool pages'
headers gain `LanguageVersions` (a plain link to the other language), and
the tools' own strings moved to translation keys; their dispositions stand,
line shifts only. No shared widget changed.

## German and English language pages, 2026-10-31

Reviewed 1,329 source files and 295 candidate files. Two candidates are added,
both adopted scope: `pages/language-landing/language-landing.html`
(MbContentLink, MbButton) and `language-checklist.ts` (MbCheckbox, MbButton,
MbNotice). The media download page, workbench and dialog now render their
words from a per-language copy file and translation keys; same controls, line
shifts only. No shared widget changed.

## Blogs no longer shown on your own profile, 2026-10-31

Reviewed 1,323 source files and 293 candidate files; none added or removed.
The "include in my profile" checkbox is removed from the Blogger, Hugo and
Mataroa connection pages (and its explanation and CORS-proxy link from
Blogger's), so each page has fewer control findings. Their adopted-scope
dispositions stand. No shared widget changed.

## Similar hashtags in Search and as a tool page, 2026-10-31

Reviewed 1,323 source files and 293 candidate files. Three candidates are added:
`similar-hashtags/similar-hashtags-panel.html` (partial adoption: MbButton,
MbField, MbControl and TagActions, with native remove buttons on the hashtag
chips), and the tool page `pages/mastodon-similar-hashtags/` (page and
`similar-hashtags-workbench.html`, adopted scope). `tag-actions.html` gains
optional + Add and Similar buttons in its existing btn-sm style; its backlog
disposition stands with an updated next step. `search.html` and `search.ts`
only shift lines. No shared widget changed.

## Media download tool page, 2026-10-31

Reviewed 1,315 source files and 290 candidate files. Two candidates are added:
`pages/download-mastodon-images/download-mastodon-images.html` (adopted scope:
MbContentLink and MbButton) and `media-download-workbench.html` (partial
adoption: MbField, MbControl, MbButton, MbNotice, MbDialog and ProfileMediaGrid,
with native buttons for the account picker's rows). No shared widget changed.

## Mute tags and Download media, 2026-10-31

Reviewed 1,310 source files and 288 candidate files. Two candidates are added:
`media-download/media-download-dialog.ts` (adopted scope: Dialog, Checkbox,
RadioGroup, Button; native progress and failure-link list) and
`media-download/media-download-menu-item.ts` (partial adoption: a native menu
row like `tag-mute-menu.ts`). `tag-mute-menu.ts` is now one "Mute tags…" row and
`tag-filter-dialog.ts` picks hashtags with Checkbox; their dispositions stand
with updated next steps. Post and profile ••• menus gain the download row. No
shared widget changed.

## Handle generator as a wizard, 2026-10-30

Reviewed 1,307 source files and 286 candidate files; none added or removed.
`mastodon-handle-generator/handle-workbench.html` becomes a four-step wizard
(one step on screen, Back/Next/Done as MbButton, a plain step-indicator list).
Its adopted-scope disposition stands. No shared widget changed.

## Search tool pages, 2026-10-30

Reviewed 1,307 source files and 286 candidate files. Two candidates are added,
both adopted scope: `pages/network-search/network-search.html` (two URLs; its
prerendered stand-in form submits with MbButton) and `search-launcher.html`
(MbField, MbControl, MbButton). `pages/search/search.ts` only gains a run for
Bluesky searches named in the URL; its disposition stands. No shared widget
changed.

## Bookmark export tool page, 2026-10-30

Reviewed 1,301 source files and 284 candidate files. Two candidates are added,
both adopted scope: `pages/export-mastodon-bookmarks/` (page and
`bookmarks-export-workbench.html`, built from MbButton, MbRadioGroup and
MbNotice). `firstExternalLink` moved from the Raindrop session to
`external-link.ts` unchanged. No shared widget changed.

## Content warnings tool page, 2026-10-30

Reviewed 1,295 source files and 282 candidate files. Two candidates are added,
both adopted scope: `pages/mastodon-content-warnings/` (page and
`content-warnings-workbench.html`, two MbCheckbox switches over
TrustedAccounts). No shared widget changed.

## Handle generator and /tools index, 2026-10-30

Reviewed 1,291 source files and 280 candidate files. Three candidates are
added, all adopted scope: `pages/mastodon-handle-generator/` (page and
`handle-workbench.html`, built from MbField, MbControl, MbButton and MbNotice)
and `pages/tools/tools-index.html` (cards as plain links, like
FocusedNextSteps). `pages/docs/docs.html` gains a Tools row and
`features/public-article.html` and `features.html` gain /tools links; their
dispositions stand. No shared widget changed.

## Tool pages: amnesty and pseudonymity, 2026-10-30

Reviewed 1,281 source files and 277 candidate files. Four candidates are added,
all adopted scope: `pages/mastodon-mute-block-amnesty/` (page and
`amnesty-workbench.ts`, opening the shared BulkActionsDialog) and
`pages/anonymous-on-mastodon/` (page and `pseudonymity-workbench.html`, built
from MbCheckbox, MbButton and MbNotice). No shared widget changed.

## Tool pages, sprint 2: contacts and friends' feeds, 2026-10-30

Reviewed 1,273 source files and 273 candidate files. Four candidates are added.
`settings/import-export/contact-friends-import.html` is the contacts finder
moved out of `settings-import-export.html` unchanged (partial adoption, as its
origin). `pages/find-contacts-on-mastodon/find-contacts-on-mastodon.html`,
`pages/mastodon-friends-rss-feeds/mastodon-friends-rss-feeds.html` and its
`friend-feeds-workbench.ts` are adopted scope: MbButton and MbContentLink
around the shared finder and the existing friend-feeds dialog, whose own
disposition stands. No shared widget changed.

## Tool pages, sprint 1: Bluesky ⇄ Mastodon and boosts, 2026-10-30

Reviewed 1,265 source files and 269 candidate files. Four candidates are added.
`settings/import-export/bridge-friends-import.html` is the bridge finder moved
out of `settings-import-export.html` unchanged (partial adoption, as its origin).
`pages/friend-bridge/friend-bridge.html`,
`pages/turn-off-boosts-mastodon/turn-off-boosts-mastodon.html` and its
`boosts-workbench.ts` are adopted scope: MbButton and MbContentLink, the shared
connectors, BulkActionsDialog and BulkProgress. `pages/features/features.html`
now lists tool pages from `focused-tools.json`. No shared widget changed.

## Mastodon scheduler mini-app, 2026-10-30

Reviewed 1,255 source files and 265 candidate files. Two candidates are added,
both adopted scope: `pages/schedule-mastodon-posts/schedule-mastodon-posts.html`
(the public page, same header and sign-in row as the other mini-apps) and
`schedule-workbench.html` (the signed-in scheduler, built only from MbField,
MbControl, MbButton, MbHelp, MbNotice and ConfirmDialog). `shell/shell.html`
gains a "Scheduled posts" row in the … menu and `pages/drafts/drafts-page.html`
a plain link to the scheduler; their existing dispositions stand. No shared
widget changed.

## Fail whale: switch account, 2026-10-30

Reviewed 1,249 source files and 263 candidate files; none added or removed.
`fail-whale/fail-whale.html` gains a "Switch account" button beside Try again
(one native button / legacy pill finding added), matching the whale's existing
`.btn` actions; its existing disposition stands. `pages/account-picker` adds only a plain
back link for its new standalone `/choose-account` mount. No shared widget changed.

## Analytics load failure: reason and Retry, 2026-10-28

Reviewed 1,249 source files and 263 candidate files; none added or removed.
`account-analytics/account-analytics.html` replaces "Couldn't load posts — try
again later" with the failure's reason and a Retry MbButton (one shared finding
added). Its partial-adoption disposition stands. No shared widget changed.

## Crosspost, analytics and GitHub mini-apps, 2026-10-28

Reviewed 1,247 source files and 263 candidate files. Four candidates are added.
`pages/settings/import-export/github-friends-import.html` is the GitHub section
moved out of `settings-import-export.html` unchanged (its 22 findings move with
it; Settings drops from 109 to 87) so Settings and `/github-to-mastodon` share
it. `pages/crosspost/crosspost.html`, `pages/mastodon-analytics/
mastodon-analytics.html` and `pages/github-to-mastodon/github-to-mastodon.html`
are public entry pages: MbContentLink and MbButton in the feature-page header and
sign-in row, no new pattern. Their signed-in bodies embed existing components
(Compose, AccountAnalytics, the Bluesky, Mastodon and GitHub connectors), which
gain an `embedded` input that only hides their Settings back link and page
header (line shifts, no new findings). `features.html` gains three MbContentLinks.
No shared widget changed.

## Topic pages: Buddhism, 2026-11-08

Added one lazy English copy source. Sources increased from 1,693 to 1,694;
all 602 candidate entries are unchanged. No reconciliation edits are needed.

## Topic pages: War in Ukraine, 2026-11-08

Added one lazy English copy source and approved data edition under Society.
Sources increased from 1,692 to 1,693. Compared with the pre-topic inventory,
all 602 candidate entries are identical; no reconciliation changes are needed.
No template or shared widget changed.

## Twitter importer mini-app, 2026-10-28

Reviewed 1,236 source files and 259 candidate files. Two candidates are added.
`pages/settings/import-export/twitter-archive-import.html` is the Twitter
archive section moved out of `settings-import-export.html` unchanged (its 25
findings move with it; Settings drops from 134 to 109) so Settings and the new
`/twitter-to-mastodon` page share one component. Its only new control is the
signed-out "Sign in with Mastodon" MbButton. `pages/twitter-to-mastodon/
twitter-to-mastodon.html` is the public page: MbContentLink and MbButton in the
feature-page header, no new pattern. `features.html` gains one MbContentLink.
The shell's focused nav (Home · Import · Invite) is data in `shell/mode-nav.ts`
reusing the mode-tab markup, so `shell.html` changes by line shifts only. No
shared widget changed.

## Button weights: compact and link, 2026-10-27

Reviewed 1,228 source files and 257 candidate files. MbButton gains
two weights (owner: pills were drowning the UI). `compact` is a small, square-
cornered action with no box until hover or pressed, in PostAction's
proportions, keeping 44px touch targets. `link` is a word in the action colour,
underlined on hover, on a button or a link, keeping its line height (inline
exception). Both inherit MbButton's focus, disabled and danger treatment; the
library's own findings grow with the new rules. Forum adopts them: sort, Scan
deeper, Stop, re-sort and the Members group actions become compact, and "Back to
discussions" becomes a link weight. No candidate files are added or removed.
Stories: Actions / Button / Weights, Compact, Link; contrast and hover are
covered by the Consistency matrix, and shape and touch rules by new browser
tests. The contrast matrix caught compact danger's hover tint (6.2:1 against
the 7:1 policy); its hover is a border instead. Guidance is in components.md,
"Button weights".

## Forum mode, sprint 4: data as rows, 2026-10-27

Reviewed 1,228 source files and 257 candidate files, after owner review
of the rails: pill buttons were being used for data. One candidate is removed:
`pages/forum/forum-facets.ts` now renders facet values as rail rows (links with
`aria-current`, in the default rails' trend-row shape) and has no controls left.
`pages/forum/forum-members.ts` replaces pill name buttons with compact two-line
rows: a native row button (aria-pressed) for the People facet and a native avatar
link to the profile; FollowButton and the group-action MbButtons stay. The list's
"Open discussion" pill becomes the footer's stats link, and its badges move into
that footer. Its progress line later gains other servers' call counts (text
only, so findings move by lines). No shared widget changed.

## Forum: posts opened from Forum stay in Forum, 2026-10-27

Reviewed 1,228 source files and 258 candidate files. One source file is added
with no candidates: `forum-thread.guard.ts`, a route guard that sends
`/statuses/:id` to `/forum/d/:id` while Forum is the current mode. No control,
candidate file or shared widget changed.

## Forum mode, sprint 3: rails, 2026-10-27

Reviewed 1,227 source files and 258 candidate files. Three
candidates are added, all built from shared components: `pages/forum/forum-facets.ts`
(Rail Card, MbButton toggle chips), `pages/forum/forum-members.ts` (Rail Card,
MbButton toggles, Badge, the shared FollowButton, the bulk-actions dialog and
progress) and `pages/forum/forum-list-dialog.ts` (Dialog, Field and Control,
MbButton). The shell's rails gain a page-owned outlet branch (`RailOutlet`), so
`shell/shell.html` findings move by lines with no new control. The forum list
gains Filters and People disclosures for narrow screens. The bulk-actions dialog
gains a "discussion" noun in TypeScript only. No shared widget changed.

## Forum mode, sprint 2, 2026-10-27

Reviewed 1,220 source files and 255 candidate files. One candidate
is added: `pages/forum/forum-discussion-page.ts`, whose one finding is Notice.
It wraps the unchanged thread page with a back link. The Forum list gains a
Me option in its existing source select, so its findings move by a line. No
control type or shared widget changed.

## Forum mode, sprint 1, 2026-10-27

Reviewed 1,218 source files and 254 candidate files. One candidate
is added: `pages/forum/forum-page.html`, the Forum discussion list. Its 21
lexical findings are all shared components: Page Header, Field and Control for
the source picker, MbButton for Scan, the sort toggle, Stop and Scan deeper,
Badge for question and partial markers, and Content State for empty states.
Roots reuse StatusCard. The mode nav gains five Forum tabs and a switcher entry
as data in `shell/mode-nav.ts`, with no new control type. No shared widget
changed.

## Audience copy and power-user page, 2026-10-26

Reviewed 1,191 source files and 249 candidate files; no candidate file added or
removed. `audience-page.html` gains a "Read next" list of help guides and both it
and `features.html` link the new `/for/power-users` page. All four new findings are
MbContentLink anchors (plain `href` for the static help site), so the existing
dispositions stand.

## Public starter-kit pages and help links, 2026-10-26

Reviewed 1,191 source files and 249 candidate files. Added two candidates:
`pages/features/follow-hub.html` and `follow-kit.html`, the prerendered `/follow/`
pages. Both use MbButton and MbContentLink over the feature-page layout plus a
small list stylesheet; no control is restyled. The footer gains a plain Help link
(line shifts only, no new pattern). The welcome modal's two new-tab links are
native anchors styled like the footer's, not buttons, so the two answers remain
its only controls. The More menu's Help row reuses the existing menu link style.

## Prerendered project pages, 2026-10-26

The prerendered project pages (About, Funding, Blog) add one candidate template:
1,184 scanned files and 247 candidate files. `pages/features/public-article.html` is
build-time only, uses MbButton and MbContentLink, and reuses the feature-page
stylesheet without control restyling. In the browser the same URLs still render
the in-app virtual tweets, so no shell control changes. Static and client SEO
browser checks cover all three URLs, including a fresh visitor staying on the
article rather than being dispatched to Home.

## Home and Algo Settings, 2026-10-24

Reviewed 1,159 source files and 240 candidate files. Added one candidate:
`pages/settings/home-algo/settings-home-algo.html`, composed from the Profile
header/body/section pattern with SettingsRow, Field/Control, Checkbox and Button.
Home adds a shared retry action and source-line shifts. Storage truncates labels
while keeping full-key titles and accessible delete labels; its actions cannot
shrink or wrap mid-word. Follows retains a 22px outer inset around its note.
No candidates were removed and no shared widget internals changed. The ledger
records the new page; the Settings recipe makes page composition explicit.

## Post lifecycle regression tests and delete failure handling, 2026-10-24

Reviewed 1,151 source files and 239 candidate files. The delete failure handler
in `status-card/status-card.ts` shifts one disclosure source line. It reuses the
existing action error display; no control or shared widget changed. No candidate
files were added or removed, so `11-reconciliation.json` keeps its dispositions.

## Preserve attachments when editing posts, 2026-10-24

Reviewed 1,151 source files and 239 candidate files. The only inventory change
is a disclosure source-line shift in `status-card/status-card.ts` after retaining
media IDs on Mastodon edits. No controls or shared widgets changed, and no
candidate files were added or removed. The dispositions in
`11-reconciliation.json` remain unchanged.

## Video search, watch parties and menu cleanup, 2026-10-18

Reviewed 1,147 source files and 238 candidate files. One candidate is added:
`pages/videos/watch-parties-page.ts`, a hashtag finder built from Field,
Control, MbButton and Content State that reuses StatusCard for results. The
video search page replaces its stub with real fediverse and YouTube results,
reusing StatusCard and the video player controls. The mode-nav flag is gone, so
the shell keeps one nav. The RSS header loses its Customize link (now the Manage
tab), and Write gains a Manage link beside New in the drafts pane. Remaining
inventory changes are source line shifts. No shared widget changed.

## Five-tab app modes and video search, 2026-10-18

Reviewed 1,144 source files and 237 candidate files. One candidate is added:
`pages/videos/video-search-page.ts` uses Field and Control for its search input
and MbButton for the Google hand-off and post-search link. The mode switcher
drops its MenuSeparator and Manage feeds row because feed management is now an
RSS tab. Bookmarks gains a With video view on its existing native tab buttons,
with no new control type. The YouTube page moves onto the header tracks used by
/rss. Remaining inventory changes are source line shifts. No shared widget changed.

## Fedi videos and watch queue, 2026-10-18

Reviewed 1,143 source files and 236 candidate files for Sprint 2 of
spec/top_level_menu.md. Two candidates are added. `video-player/queue-button.ts`
is one MbButton toggle with aria-pressed, used beside Open Watch on inline
players and in the Watch header. `pages/videos/watch-queue-page.ts` uses Page
Header, Content State for the empty queue and MbButton for Watch, reorder,
remove and clear; clearing confirms through AppDialogs. Watch adds a wrapping
header group of MbButton controls. Fedi videos reuses Home and hides its view
toggles and default picker there. `/videos` adds two MbButton links that
appear only while mode-nav is off. Remaining inventory changes are source line
shifts. No shared widget changed.

## App-mode top menu, 2026-10-18

Reviewed 1,140 source files and 234 candidate files. The flagged app-mode nav
(spec/top_level_menu.md) adds one candidate, `shell/mode-switch.ts`: the mode
menu is an anchored Popover of MenuItem links with a MenuSeparator before feed
management, so the surface, Escape, light dismissal and viewport flipping
(upward from the phone bottom bar) are shared. Its trigger stays a native
button styled as a peer of the primary-nav tab links, as the shell More summary
is, because MbButton presentation would not read as a nav tab. With the flag off
the shell renders its original nav unchanged. The RSS Videos link is wrapped in
a flag check. Remaining inventory changes are source line shifts; no shared
widget changed, so design-verify is not required for this change.

## Video and media usability, 2026-10-18

Reviewed 1,137 source files and 233 candidate files. Subscription diagnostics and
video customization reuse Dialog and Button; video responses select the new wide
Dialog size. Video sorting uses regular Field styling and a native dropdown
indicator. The YouTube preview image is inside its activation button, using the
shared Button's new rounded shape with outline styling. Party post actions replace
repeated buttons with one labeled select; the party tag input uses compact Field
and Button with a horizontally scrollable tag list. RSS adds a settings link.
Remaining inventory changes are source line shifts. No candidate files were added
or removed, so 11-reconciliation.json retains the same dispositions. Shared Dialog,
Button and Field changes require complete design verification and browser assertions.

## Recovery and profile usability, 2026-10-18

The update recovery panel replaces its report button with a native external link
to the production homepage in a new tab, retaining the existing button styling
and retry action. Profile follows-you badges now share the name row with bot
badges, and the self-profile menu uses the existing accessible ellipsis pattern.
Reviewed the regenerated inventory: 1,137 source files and 233 candidate files;
one fewer native button in UpdateOverlay and profile source line shifts. No
candidate files were added or removed, so 11-reconciliation.json needs no changes.
No shared widget implementations changed.

## Compact bio Edit and Preview tabs, 2026-10-18

The bio dialog reuses the Bookmarks tabs/tab/active styling for mutually exclusive
Edit and Preview panels. The native tabs expose selected state, panel associations,
roving focus and arrow/Home/End keyboard handling. Keeping the textarea mounted
preserves its draft, selection and undo history. Both panel heights are bounded;
long previews and the emoji picker scroll within the panel. Dialog, Field/Control
and Button remain unchanged shared widgets. Reviewed the regenerated inventory:
two added native tab buttons and source line shifts, still 1,137 source files and
233 candidates, with no candidate additions or removals.

Production-browser checks used a 14,000+ character bio at 1,366×768, 1,280×720
and 390×844. Edit and Preview both fit without outer dialog scrolling, long preview
content scrolls internally, and Apply stays in view. Keyboard tab changes preserve
the edited draft; Escape dismisses the dialog. Screenshots were reviewed for both
desktop panels.

## Bookmarks Read Later destination, 2026-10-18

Bookmarks adds Read Later beside the existing provider tabs, available without a
Raindrop connection. It reuses the Reader Library panel and its existing ReaderLibrary
and PostAction widgets. Embedded mode removes Close, fills the available width and
uses normal history navigation so Back returns to Bookmarks; Reader mode retains
replaceUrl navigation. Reviewed 1,137 source files and 233 candidates: one added
native tab and line shifts in the two existing templates, with no new or removed
candidate files. No shared widget implementations changed.

Production-browser checks passed at 1,440px and 390px: all three tabs with Raindrop
connected, existing shelves, direct access without a Native bookmarks request,
opening an article and returning to Read Later with Back, and removal surviving a
reload. The existing Reader panel's history behavior remains covered by its specs.

## Notification parity and profile controls, 2026-10-18

Reviewed the regenerated inventory: 1,137 maintained source files and 233 candidate
files. The sole new candidate, ProfileBioDialog, reuses Dialog, Field/Control and
Button for an isolated plain-text editor, emoji insertion, preview and Apply/Cancel.
The profile settings bio now renders its content and opens that dialog with Button.
Notification audience filters retain the existing segmented control layout across
networks, adding Mutuals and Not following. Profile retweet-trust actions retain the
existing menu-row pattern. The server summary is one native external link, and the
mutual-post background uses a darker theme-specific token mix. Remaining inventory
changes are source line shifts; no candidate files were removed. Reconciled the new
dialog in 11-reconciliation.json. No shared widget implementations changed.

Production-browser checks passed at desktop and 390px widths for bio source text,
preview, Cancel/Escape, focus return and overflow. The notification audience controls
fit the phone viewport. The server summary links to the configured homepage. Profile
menu checks confirmed account-only trust leaves retweets collapsed, explicit retweet
trust opens CWs and reveals media, reload preserves it, and account-only trust revokes
that extension. Dark mutual-card contrast measured 13.23:1 for text and 6.87:1 for
muted text with the default dark palette.

## Reachable profile previews and internal destinations, 2026-10-17

AccountPreview uses the existing profile summary as an external anchor for the
shared Popover, with no additional visible trigger. Pointer entry opens the card;
leaving starts a cancellable 400 ms dismissal delay so the card can be reached
across its gap. Keyboard focus opens it, Escape returns focus and moving away
closes it. Window scrolling/resizing dismisses without stealing focus. Browser
checks cover pointer traversal, departure, keyboard access and follow actions.
RSS profile headers use the shared Button for Open in Reader with the original
feed URL in query parameters. Supported Bluesky trend/profile links use existing
Router destinations; unsupported external links keep their existing behavior.
Reviewed 1,133 source files and 231 candidates: line shifts plus shared Button/NavLink
usage; no candidate additions or removals, so reconciliation remains unchanged.

## Video feed actions and My tags default, 2026-10-17

Home and Appearance reuse their existing default-view selects for My tags. Video
feeds use the shared compact Field/Control select for chronological, title and
channel sorting; the existing Button rows contain Refresh, Main feed and Saved
videos. Subscription documentation moves into Help beside its heading. Post
Response uses Dialog and the existing compact Compose with an isolated video
draft, editable title/link/channel hashtag and the Mastodon/Bluesky target picker.
Watch Party links reuse the existing direct-video Watch route; the player retains
the single Open on YouTube link. More and the Feeds landing list expose /videos.
Reviewed all inventory changes: source line shifts, existing shared controls and
new shared Button/Field/Dialog usage in Videos; no candidate files added or
removed (1,132 scanned, 231 candidates). Reconciliation dispositions are unchanged.
Browser checks exercise the real video page, compact help, sorting, saved/main
navigation and editable response dialog at phone width in light and dark themes.

## Reports, profile previews and Home filters, 2026-10-17

My reports now sits within the standard settings body and section, sharing the
heading scale and padding used by What this app counts. Help popover content
explicitly uses body typography instead of inheriting a surrounding heading.
Home adds a My tags toggle using ToolbarButton, with Button controls for retry,
turning the filter off and loading more. Reader and visual feed views are mutually
exclusive. Profile preview lookups begin at the existing hover/focus anchor.
Reviewed 1,132 sources and 231 candidates: existing source line shifts and shared
controls only; no candidate additions or reconciliation changes. Browser checks
cover report alignment/help typography, feed toggles and the hover follow label.
Reader feed posts now use the existing paper foreground/background pairs as a
local palette, including links, metadata, focus and action colors. Mutual tint
uses that same palette; light papers strengthen mutual-post ink to preserve
contrast. Match app continues to inherit the application theme. Browser coverage
checks every reader paper on both light and dark app backgrounds.

## Compact actions and mutual posts, 2026-10-17

Notification dismissal now uses small outline Buttons within the existing wrapping
action row. Composer permissions uses the existing PostAction icon toolbar.
Permission dialog buttons project directly into the shared Dialog footer to inherit
its 8px gap. Mutual posts blend 10% theme text into the application background.
Reviewed inventory changes: existing candidate line positions and shared-control
counts only; no new candidate sources or reconciliation dispositions. Browser
checks cover compact notification actions, composer trigger geometry and footer
spacing at phone width, plus the real mutual status card.

## Post permissions and moderation, 2026-10-17

Reviewed 1,132 maintained sources and 231 candidate files. Two new app
components reuse the existing widgets: PostPermissions uses Dialog, Field/Control,
Button, Help and Notice; report history uses Help and ordinary navigation.
Both have explicit ledger entries. Composer and Write replace their audience
pickers with the same dialog. StatusCard replaces its quote popup with that
dialog and adds MenuItem commands; its remaining legacy menu remains partial
adoption. Notification dismissal uses Button. Neutral post-menu commands and
private likes no longer inherit danger coloring; report and block retain it.
Unused quote-popup CSS was removed, keeping StatusCard below its CSS budget.
Existing candidate line changes were reviewed; no scanner exemptions changed.
Storybook and browser assertions cover cancellation, focus restoration, narrow
layout and the immutable audience of a published post.

## Observability timing and scope, 2026-10-16

Reviewed the inventory after observability changes: still 1,130 sources and 229
candidates, with no additions or removals. Observability retains its existing
controls and reconciliation disposition; unavailable latency values display as
dashes, and the changed findings only move line numbers. Timing sample validation,
server selection and stored route normalization introduce no new controls.

## Composer help and Bluesky media, 2026-10-16

Reviewed the regenerated inventory: 1,130 maintained source files and 229
candidate files, with no added or removed candidates. Compose replaces its
inline Bluesky audience explanation with the shared Help popover; its remaining
controls retain their existing reconciliation disposition. The compact editor
now offers four rows. List conversion uses the existing AppDialogs confirmation
with an explicit notification warning. VideoPlayer retains its existing controls
and shared Help; its findings only move by one line as media source assignment
moves into the playback lifecycle. No shared widget implementations, scanner
patterns, exemptions or reconciliation dispositions changed.

## Profile actions and Bluesky parity, 2026-10-16

Reviewed the regenerated inventory: 1,130 maintained source files and 229
candidate files. Profile adds the shared Dialog for its compact Reply composer;
Reply, Chat and retry actions retain the surrounding native button styling.
Lists and the external Bluesky profile link move into the existing disclosure
menus. Profile remains partial adoption; the native actions and menu focus and
dismissal behavior remain explicit migration work.

Conversations adds a native retry action for starting a private chat and retains
its backlog disposition. StatusCard adds two shared ActionCount placements for
Bluesky engagement and retains partial adoption. The Bluesky reply component now
delegates to the shared app Compose component and owns no lexical control/style
candidates; remove its stale reconciliation entry. This is reuse of the app
composer, not a claim that the composer has completed design-system adoption.
The remaining changed candidates (Compose, import/export and StatusCard
TypeScript) only move finding line numbers. No scanner patterns or exemptions
changed.

The local `make test` gate now runs `design:inventory-check` first, and the
contributor instructions document the regeneration, semantic review and ledger
steps so this CI check is also encountered during ordinary local validation.

## Sprint 19 checkpoint A: post menu widgets, 2026-10-13

Refreshed inventory: 1,130 maintained source files and 230 candidate files.
The two new candidates are shared implementations: `menu/menu-item.ts` and
`menu/post-menu.ts`, whose native Close button implements the widget. The
shared-control pattern now recognizes `mbMenuItem`, `mb-post-menu`,
`mb-menu-group` and `mb-menu-separator`. Popover's line numbers moved for its
`more` trigger and `list` layout. No app consumer changed; StatusCard
integration waits for review. See [Sprint 19](19-post-menu.md).

## Post menu close row and long tag lists, 2026-10-13

Refreshed inventory: 1,123 maintained source files and the same 228 candidate
files. StatusCard's three legacy ••• panels gain a final native "Close menu"
row, because the phone bottom sheet can cover its own trigger. TagMuteMenu keeps
one row per tag up to four; five or more collapse behind a native toggle row
(`aria-expanded`/`aria-controls`) that reveals a scroll-bounded list. Both are
new native buttons in already partial-adoption files; they follow the menu's
existing row styling and wait for the same shared menu-item control. The
remaining inventory diff is moved line numbers. The previous entry's ••• glyph,
saved as Windows-1252 bytes in this file and the reconciliation ledger, is
re-encoded as UTF-8. No other changes.

## Post menu tag-mute rows, 2026-10-13

Refreshed inventory: 1,123 maintained source files and the same 228 candidate
files. The popup-menu fix replaced Button in `tag-mute-menu.ts` with native
buttons styled as ••• menu entries, so its shared-control finding is gone and
the native-button line moved. The ledger entry changes from adopted scope to
partial adoption until a shared menu-item control exists. No other changes.

## Feeds, notifications, writing and server emoji, 2026-10-12

Reviewed the refreshed inventory: 1,123 maintained source files and the same
228 candidate files. Feed categories retain their existing navigation and now
reflect configured connectors. Notification reply stars use PostAction with
pressed and disabled states. PostActions owns an opt-in narrow alignment;
StatusCard selects end alignment at 480px while wider layouts retain start
alignment. The Write workspace uses its own container width to collapse side
panes without losing their toggles. Custom emoji rendering preserves text-sized
inline images and keeps the picker lazy. Existing candidate dispositions remain
unchanged.

## Search, media pagination and exclusive lists, 2026-10-11

Refreshed the inventory after reviewing the changed search, media viewer and
list templates. List only uses Button with pressed state; its explanation uses
Help, and both add-to-list dialogs use Badge and Help to surface exclusive lists.
The media viewer reuses its existing Next arrow geometry for end-of-page loading,
retaining the counter control and adding a disabled loading state. Search keeps
the existing tag actions beside a short empty-result label. Existing candidate
dispositions remain unchanged; no new component family or styling escape was added.

## Account traffic rollout, 2026-10-11

Regenerated the inventory for MawkingbirdAccess and RequestCooldown: 1,122
maintained source files scanned, with the same 228 candidate files. These two
service modules introduce no controls or styling. Candidate findings and all
existing dispositions remain unchanged; the inventory gate remains enforced.

## Compact feed selects, 2026-10-10

Field now offers an opt-in compact density for native selects outside button-only
toolbars. Home Default and Everything share the existing Everything presentation:
content-sized width, small text, transparent borderless control, compact padding,
hover and visible keyboard focus. The shared compact style removes the native
chevron; regular form selects keep their existing appearance and dimensions.
My languages keeps its existing shared PostAction trigger. Home owns only the
narrow-screen visibility rule; its former select styling and fixed default-control
width are removed. The Field story and browser cases cover geometry, labels,
keyboard selection, Tab order, themes and RTL. Refreshed the source inventory;
existing candidate dispositions remain unchanged.

## Feed browsing and bug-fix reconciliation, 2026-10-10

Regenerated the inventory after Other Servers, feed pinning, profile previews,
image-view pagination, follow-request actions and Home/Appearance controls:
1,112 maintained source files scanned, 226 candidate files. Reviewed the 15
changed candidate files; most findings move with template lines. Other Servers
is the sole new candidate and is recorded as partial adoption: Field/Control
owns search and domain inputs, Button owns browsing, and directory navigation
retains the existing Feeds row pattern. Server-feed pin/retry buttons also move
that template to partial adoption; remaining navigation controls stay explicit
review work.

AccountPreview now uses the shared Popover and embedded AccountHoverCard with
up to three pinned posts. Its ledger reflects top-layer placement, pointer
transfer, dismissal and focus return rather than an inline expanding preview.
Existing dispositions for the remaining touched surfaces are preserved.
Appearance's account-scoped Home Default select retains native semantics and
an explicit label; AI controls move below Analytics. The toolbar browser checks
use the requested Text and Doctor names while retaining their reversible-state,
keyboard and destination assertions. No scanner or reconciliation gate was
relaxed, and this refresh does not claim full control migration.

The full browser run also found that the identity story API fixture lacked the
new pinned-post read used by AccountPreview. The fixture now supplies three
pinned posts, and the existing profile/follow/dialog cases assert they render
while retaining their console-error, focus-return and interaction checks. The
desktop hover check targets the current suggestion-name link rather than the
removed hover-anchor wrapper. The narrow story finishes scrolling its trigger
into view before opening the scroll-dismissed popover; interaction assertions
remain unchanged.

## Optional help and video playback, 2026-10-07

Added `mb-help` to the shared-control scanner and regenerated the inventory:
1,106 source files scanned, 225 candidate files. The new help component composes
the existing popover; the video player, lazy player host, and Watch page use
shared actions and retain native media/select semantics. The reconciliation
ledger now covers these four new candidate files. Existing dispositions stay
unchanged; shifted findings reflect the video-player integration and help copy
moving into a popover. This refresh does not claim all controls are migrated.

Temporary Watch hashtags adopt Field/Control, Button and Help; the post menu
lazily opens a filter dialog using Dialog, Field/Control, Checkbox and Button.
The ledger includes all three new surfaces, preserving existing dispositions.
Home's default dropdown retains native select semantics and an explicit label.

## Home diagnostics and maintenance reconciliation, 2026-10-07

Regenerated the control inventory after Home stopping-state and retry controls,
Feed Doctor provenance, and the recent compose, RSS, proxy-notice, footer and
shell changes. It scans 1,090 maintained source files with 218 candidate files.
Home keeps its existing controls and migration disposition; this refresh does
not claim additional shared-widget adoption. Removed only the reconciliation
entries for the deleted anonymous settings and starter-kit-post templates from
the dead-code cleanup. All remaining candidate files retain their dispositions.

## Public SEO pages and footer follow-up

The feature-reference navigation now resolves fragments against its own pathname
so the root base tag cannot send section links into the app. Its footer adds the
six shared public-page links using MbContentLink. The inventory diff contains
only these adopted links and their shifted template lines; no custom controls
or styling exceptions were introduced. SEO browser checks require section links
to scroll within the same document with JavaScript enabled and disabled.

The five audience landing pages add four source files and one candidate template:
1,097 scanned files and 220 candidate files. The shared audience template uses
MbButton and MbContentLink, reuses the existing feature-page layout without
control restyling, and keeps discovery in public pages and footers. Route
metadata is shared between browser and prerender builds; copy is lazy-loaded.
Desktop/mobile and JavaScript/no-JavaScript SEO checks cover every audience URL,
while the root regression continues to require an empty client-entry body.

The root-entry correction removes the signed-out summary component and its
reconciliation entry: 1,093 source files scanned, 219 candidate files. Public
feature content remains at `/features`; social metadata stays in the document
head. Neither prerendered root HTML nor preview startup shows a marketing page.
The inventory change is the deleted summary's shared controls, not an exemption
or a change to the remaining public page's design-system contracts.

The October 4 SEO follow-up reconciles five additional source files and updated
footer line numbers: 1,094 source files scanned, 220 candidate files. The public
feature reference and signed-out summary now use MbButton for call-to-action
links, MbContentLink for ordinary links, and MbNavigation/MbNavLink for the
feature-area fragment navigation. Native href/routerLink semantics, public
content, and machine-only identity metadata remain intact. Page CSS owns layout
and spacing; it no longer duplicates button colors, padding, typography, radii,
or link treatment. The illustration surface uses the existing theme token.

The footer's new feature link uses MbContentLink; other legacy footer controls
remain explicitly partial adoption in the reconciliation ledger. Legacy footer
color/hover selectors exclude the adopted link, preserving shared contrast and
focus treatment. No whole-page
or directory exemption was added. Refreshing the inventory alone would fix the
reported stale-source gate, but would leave the public pages' custom pill style
outside the approved button contract.

The complete browser gate also exposed fixture drift outside the SEO pages.
Server selection's isolated story disables initial router navigation to avoid
matching Storybook's iframe URL against an empty route table. Narrow settings
checks open the real mobile drawer before inspecting navigation, and verify
Escape dismissal and focus return. Picker checks cover both local-network and
community suggestions, their active-descendant/selection states, and keyboard
selection of the intended community server. The original browser cases and
assertions remain; no error filtering, test removal or retries were added.

## Navigation and identity follow-up

Nine rail/identity/server-selection consumers adopt shared presentation and
existing DS controls. The scanner visits Angular switch-case groups as well as
branches/loops/deferred alternatives; current usage is 797 placements in 88
templates, 37 of 40 widget types. The inventory scans 1,084 source files and
lists 216 candidate files. The profile-stack CSS candidate is removed because
its `::ng-deep` escape was replaced with namespaced projected styles; the
template remains accounted for. These numbers include corrected source counting,
not only new adoption. See [review and scope](navigation-identity.md).

## Reader presentation follow-up

Preferences, library chrome/rows, Find fields/results and notes/selection surfaces
now use four reader-specific presentation components. Five consumers retain their
native markup and reader-owned behavior/placement. The inventory scans 1,067
source files with 217 candidates; adoption is 735 placements in 79 templates,
using 29 of 32 widget types. The three partial reader templates are reconciled
for this presentation scope, not for reader-core or all reading experiences.
See [preservation evidence](reader-preservation.md); earlier counts below are
historical checkpoints.

## Pixel and reader control follow-up

Mobile post density now covers the 720px app breakpoint with explicit compact
target geometry. Five reader control templates adopt shared compact commands;
their layout, storage, pagination and selection behavior remain intact. Source
adoption is 730 placements in 79 templates, using 25 of 28 widget types. The
refreshed inventory still covers 1,062 source files and 217 candidate files;
the reader ledger distinguishes adopted action scope from remaining specialized
fields, library rows, search results and reader-core controls.

## Phone post toolbar follow-up

The October 2 compact-count batch scans 1,062 source files and retains 217
candidate files. StatusCard uses shared compact metrics and narrow-screen action
labels, without changing provider capabilities or removing commands. Exact count
text, account-list actions and touch targets remain. The refreshed source report
records 702 placements in 74 templates, using 25 of 28 widget types. These are
source-adoption counts, not a claim that all candidate files are migrated.

## Button consistency follow-up

The October 1 button batch refreshes the inventory to 1,058 source files and
215 candidate files. MbButton and legacy action classes now share one canonical
stylesheet; component CSS no longer owns pill colors or sizing. Import/export
direction selection uses RadioGroup; compact Algo, Thread, Drafts and Write
actions use PostAction. Additional login, onboarding, follow and analytics
actions adopt MbButton. See [button review](../REVIEW-buttons.md) for scope and
verification. Historical sprint counts below describe their original checkpoints.

## Scope and accounting

`npm run design:audit-controls` scans all maintained `ui/src/app` HTML, non-spec
TypeScript and CSS, including public entry points and admin. The checked-in
[control inventory](06-control-inventory.json) records source paths and line
numbers: 1,051 files scanned, 205 with lexical control/style candidates.
Comments and inline templates can produce candidates. These numbers are neither
violations nor adoption percentages. Every non-library candidate remains marked
**needs semantic review** until its behavior is inspected. No blanket exception
or invented migration count is assigned to the remaining files.

The following reconciles known patterns; it does not pretend the entire source
inventory has already received a semantic audit.

| Evidence                                                                                   | Status / risk                                                                               | Next step / owner                                                                  |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `command-bar`, Home filter controls, reader size controls; `audits/03-toolbar-adoption.md` | Adopted toolbar batch; retain compact density correction                                    | Keep existing browser coverage; DS maintainer                                      |
| Analytics checkbox in chooser/Login/Privacy; `audits/03-compact-correction.md`             | Adopted alignment correction                                                                | Preserve actual save ownership; DS maintainer                                      |
| `pages/login/login.html:330`, `.css:318` registration agreement                            | Pending checkbox migration; text and registration semantics distinct from analytics consent | Sprint 1 backlog; preserve ngModel and consent behavior                            |
| `pages/settings/privacy/settings-privacy.html:15,35,59,118`                                | Remaining native checkbox candidates; page save behavior must survive                       | Sprint 1/2 backlog; inspect each before migration                                  |
| `admin/announcements/admin-announcements.html:10`, `.css:25`                               | Publish toggle has local flex/gap layout                                                    | Candidate for approved checkbox; admin maintainer reviews submit/publish semantics |
| `admin/ip-blocks/admin-ip-blocks.html:8`, `admin/domains/admin-domains.html:9`             | Native selects and add forms                                                                | Candidate for field/control contracts; preserve labels and server failure state    |
| Existing dialogs and popup consumers; `audits/04-overlays.md`                              | Approved preview, app integration pending                                                   | Sprint 4 backlog; focus/async parity before deletion of legacy CSS                 |
| Metadata and content states; `audits/05-content.md`                                        | Ordinary preview accepted; integration pending                                              | Sprint 5 backlog; preserve media/HTML, translations and scroll stability           |
| `status-card/status-card.html:448` reader links commented out; `:493` unified-share menu   | New full-tools preview closes a known mixed-action gap                                      | Review `MbPostActions`; no production preference/behavior changed                  |
| Structured compose errors, verified badges, provider/ownership-specific commands           | Specialized contracts; not safe to flatten                                                  | Retain pending explicit parity review, not a permanent blanket exception           |

## Enforcement begun

- Existing Angular template lint now rejects pill styling in `mb-post-actions`
  as well as `mb-toolbar`, with replacement guidance and positive/negative tests.
- Scoped CSS rules cover new post-action/count styles; raw palette literals and
  styling escape hatches remain forbidden in shared widgets.
- `design:verify` checks that the source inventory matches, then checks types,
  formatting, CSS contracts, builds Storybook and runs browser assertions.
- The client-build workflow has a separate design-system job using existing
  pinned checkout/setup actions, Node 22, `npm ci`, pinned Playwright and Chromium.
  It runs lint and `design:verify`. No deployment configuration changed.
- Browser layout/interaction/contrast checks become a CI gate. Screenshots remain
  review artifacts rather than pixel-diff baselines. Local commands were tested;
  the new hosted job still needs its first GitHub run.

## Ownership and remaining work

Each change to an adopted widget belongs to its author and reviewer: update
stories, run `make design-verify`, run affected app tests, and reconcile the audit.
Run the LLM protocol after shared-widget changes and at each sprint boundary;
review the inventory monthly during active UI work. The repository maintainer
owns assigning a human reviewer; no person has been silently assigned here.

Sprint 6 remains in progress. Finish the semantic inventory, review this new
mixed-action variant, migrate eligible consumers in small tested batches, then
remove duplicate CSS. Earlier preview approvals are retained; outstanding app
integration is not hidden by the sprint number. Completion requires recorded
consumer counts and parity evidence, not just a green catalogue.

## Subsequent adoption

[Sprint 7](07-checkbox-adoption.md) resolves the four listed Privacy checkbox
candidates and Admin Announcements' publish toggle: five production controls now
use the approved widget. Registration consent and the other opening findings
remain pending. See Sprints 8–11 for the next bounded adoption batches.

[Sprint 8](08-forms-adoption.md) subsequently resolves registration consent and
17 admin form controls. The seven-screen batch now uses the approved checkbox,
field/control and button widgets. Remaining row actions, other Login fields and
list states remain open inventory findings; this is not whole-screen completion.

[Sprint 9](09-dialog-adoption.md) adopts three production dialog implementations:
shared confirmation/prompt, Leave and Translate. Its audit lists service/direct
consumers and the individually deferred Effective Audience layout, destructive
button and consequence-card variants. Legacy overlays are not globally exempted.

[Sprint 10](10-navigation-and-states.md) adopts 18 template consumers in Settings
navigation, Public Timeline and List Timeline. Shared states now distinguish
failed reads from empty results, retain posts through refresh/pagination retry,
and preserve current-route marking with query parameters. Search's richer
results and remaining list controls stay explicit migration debt.

[Sprint 11](11-post-tools-and-enforcement.md) adopts 40 post-row/count/notice and
nested-library consumers. Its ledger accounts for all 209 current candidates,
including 165 explicit backlog files. Candidate patterns now include navigation
and remaining shared widget names; counts are not adoption percentages. Lint
protects adopted post actions, and the gate rejects missing ledger entries.
Deep semantic reconciliation of the backlog remains work, not an exception.

[Sprint 12](12-post-dialogs.md) adopts 16 modal/state/action consumers in the
account-list, history and sign-in dialogs. Three candidate templates move from
backlog to adopted scope; the ledger retains 162 explicit backlog files. The
obsolete sign-in stylesheet is removed, accounting for the source-file decrease.
Native link actions now reuse the approved solid/outline button appearance.

[Sprint 13](13-bookmark-and-report.md) adopts eight consumers in bookmark/report
forms. Their two templates become partial adoption, with specialized choice cards
and destructive action styling retained as explicit work. The ledger now has 160
backlog files. Native dialog and retained-report behavior have browser coverage.

[Sprint 14](14-list-membership.md) adopts 22 shared placements in ListDialog.
The ledger moves its template to partial adoption: 159 backlog files remain.
Read-state recovery stays explicit debt. Badge gains its first app consumer;
source usage is 17/27 widget types and 183 placements in 26 templates.

[Sprint 15](15-settings-forms.md) adopts 13 placements in Privacy and Trust settings.
The ledger now has 19 partial and 158 backlog files. RadioGroup and SettingsRow
gain app consumers; source usage reaches 19/27 types and 196 placements in 27 templates.

[Sprint 16](16-post-menus-and-disclosure.md) adopts four placements in RSS feed
actions and post poll statistics. Both scoped templates are adopted: 10 adopted,
19 partial and 156 backlog files remain. Source usage reaches 21/27 types and
200 placements in 29 templates. Privacy's compact-column correction changes
inventory line positions, not adoption counts. Mixed-content post menus remain
explicit backlog; specialized poll charts remain purpose-specific content.

[Sprints 17–18 combined](17-18-final-batch.md) add eight placements and replace
three RSS popup/action placements with direct compact actions. Source usage is
24/27 types and 208 placements in 30 templates. Ledger: 10 adopted, 20 partial,
155 backlog, plus 15 shared and 9 lexical-only candidates. Shared local-tab lint
is enabled for the migrated client-list template. Zero sprints remain in this
plan; the explicit app migration backlog is not complete.

Notification preferences now live under Content → Notifications, outside the
Appearance/Blue controls. The new page adopts PageHeader, three SettingsRows,
and four Field/Control pairs, with shared labels, hints and validation feedback.
The inventory and reconciliation ledger include this adopted scope; existing
preference storage and delivery behavior remain unchanged.

Profile link helpers adopt Dialog, Field/Control and Button for both website and
other-profile forms. The metadata rows also adopt labelled shared fields and
buttons, while the rest of the Profile form remains partial adoption. Helpers
reuse blank rows, preserve existing details and defer publishing to Save changes.

Profile rows now use Field's opt-in visually hidden labels to retain compact
editing and accessible names. The two helper buttons remain available at the
four-row limit; each dialog explains the limit and blocks adding, including form
submission, until a row is removed. Guided dialog labels remain visible.

Writing's publish wizard and vocabulary fields adopt shared two-column settings
rows. Wizard checkboxes, vocabulary inputs, actions and saved feedback use the
design system; preference semantics and the upper sections remain unchanged.

Privacy's posting defaults now use full-width SettingsRows for visibility,
media and language. Only the select fields retain a width cap, so the containing
rows no longer trigger the narrow-screen stacked layout on a wide page.

Write's posting-language question adopts Dialog, Field/Control and Button,
including an Other language field for custom tags. Both schedule controls use
the shared Button for Now, which clears the scheduled timestamp.

## Settings bug fixes, 2026-09-29

Connections uses shared local tabs for Basic and Advanced. The filter wizard uses shared buttons and fields; suggested hashtag selection uses shared checkboxes and buttons with results in place. Removed the network outage report action. Regenerated the control inventory, preserving existing classifications and recording the new wizard.

## Recent feeds and tour choices, 2026-10-04

The Feeds directory's five recent slots reuse Navigation/NavLink for individual
feed shortcuts and Button for pin toggles. Empty recents are hidden; category
shortcuts, a visible heading and explanatory copy are excluded. The catalogue
below retains its existing rows. The tour reuses its existing
choice tiles for Zen mode. Regenerated the control inventory; all existing
candidate dispositions remain in place.

Settings adds a phone-only trigger at 600px and below, reusing its existing
navigation template inside Dialog's bounded drawer presentation. Tablet and
desktop layouts keep their existing breakpoints and sidebar. The shared drawer
retains native modality, focus restoration, Escape/backdrop dismissal and scroll
locking; the caller closes it on navigation and when the viewport widens.

## Video feeds

The video reader and shared subscription panel use MbButton for actions and the
existing VideoPlayer for explicit embed playback. Labelled native channel/search
fields, checkbox, result-type select and navigation links remain partial adoption
backlog. Regenerated the inventory for the release and classified both new
control-bearing files, preserving all existing dispositions.

## Notification reply actions

Reply favourites reuse the small PostAction at the end of the existing mention
toolbar, with a visible Star/Like label and the configured star/heart icon.
No count is rendered. Regenerated the control inventory while retaining the
existing notification-page disposition.

## Profile slideshow and bot identity, 2026-10-17

The profile slideshow uses shared Button controls for playback, speed, full screen,
history loading and content-warning reveal. Profile overflow entries retain the
existing native menu pattern. Public profile settings use Checkbox for the server
bot flag; the profile heading renders the existing badge class. Reviewed the
regenerated inventory: the slideshow template is the only new candidate file;
profile and settings changes otherwise shift existing source locations. No shared
widget implementation changed. Preserve keyboard navigation, Zen hold cleanup,
readable overflow and the sensitive-content boundary during subsequent changes.

## Profile automation layout and account labels, 2026-10-17

Moved the bot checkbox into the final Account type section, using SettingsRow
for the Automation heading and the shared Checkbox in its control column.
Reviewed the regenerated inventory: only profile-settings control locations and
the added SettingsRow finding changed; no candidate files were added or removed.
The account menu now prefers display names and then handles, with an explicit
unavailable label only when neither is known. Shared widget code is unchanged.

## Thread warnings and profile overflow, 2026-10-19

Thread cards share the viewer's CW fold choice across ancestors and replies,
including other authors. Profile overflow panels anchor to the full profile-top
row and wrap within its width. Reviewed the regenerated control inventory: only
existing thread template and status-card source locations moved. All 238 candidate
files retain their existing dispositions; no reconciliation entries were added or
removed. Shared design-system widgets are unchanged.

## Account picker and scrolling account menu, 2026-10-21

The shell account menu caps its height to the viewport and scrolls the switch
list alone, keeping the current account and add/log-out actions in view. With
six or more saved choices it adds a compact Field/Control (label visually hidden)
filter and a link to the new full-page picker at `/switch-account`. The picker
uses Page Header, Field/Control and Button; account rows stay native buttons like
the menu's switch rows. Reviewed the regenerated inventory: the picker template is
the only new candidate file (reconciled as partial adoption); shell findings gain
the filter field and otherwise shift source locations. Shared design-system widget
code is unchanged.

## Radio discovery and synthetic media search, 2026-10-25

Radio uses the existing mode switcher and primary navigation for Player and
Studio. Its source form uses Field/Control, actions use Button, and loading,
empty and failure messages use Content State. Results reuse StatusCard, including
audio previews and content-warning handling. Synthetic search adds a shared
Button for scan cancellation, a retry action for an interrupted first page, and
live progress text.

Reviewed the regenerated inventory: Radio's template is the sole new candidate
file; no candidate files were removed. Search gains cancel and retry actions; remaining
changes shift search and syntax-help source locations. Reconciled Radio as
adopted scope. Shared design-system widget implementations are unchanged.

## Continuous Radio playback and formatting, 2026-10-25

The full Radio player and persistent dock reuse Button; seek and volume use
native ranges within Field/Control. Fullscreen follows the slideshow's viewport
fallback and ReadingZen hold, released when the view closes while audio remains
owned by the session. Transport keyboard shortcuts apply within the player;
native controls retain their own keyboard handling. The compact dock wraps at
phone width and clears the bottom navigation; the shell reserves content space.

Reviewed the regenerated inventory: the controls template and dock are the two
new candidate files, both reconciled as adopted scope. Radio discovery adds the
play action and shell template findings only shift source locations. No files
were removed. The authorized formatting cleanup has no further inventory
changes. Shared design-system widget implementations are unchanged.

## Radio Studio and source alignment, 2026-10-25

Studio uses Field/Control for local audio selection, post text, description,
content warning and visibility; Button for scanning, refreshing, previews and
publication; and Content State for errors. Native audio provides seekable local
preview. Saved post references form a bounded scrolling list, and post previews
reuse StatusCard. Radio source fields now align at their labels so account help
text does not push the adjacent source label down.

Reviewed the regenerated control inventory: Studio's template is the sole new
candidate file, reconciled as adopted scope. The Radio page removes its Studio
placeholder and otherwise shifts source locations. No candidates were removed.
Shared design-system widget implementations are unchanged.

## External audio discovery and players, 2026-10-25

Provider activation and close actions reuse Button. External frames remain
labelled, responsive and explicitly loaded, with original-link fallbacks and
visible errors. StatusCard preserves content-warning and sensitive-media gates;
Radio offers provider choices using Button and keeps active controllable widgets
visible in its persistent dock. The dock measures its height to reserve content
space. Search adds provider and delivery facets through existing facet controls.
Radio discovery defaults to external players as well as native audio; the shared
Checkbox offers an explicit native-only filter and clears previous scan results.

Reviewed the regenerated inventory: external-player-host.ts and external-player.ts
are the two new candidate files, reconciled as adopted scope. Radio gains provider
choices, StatusCard gains reveal controls, and other findings move with source
lines. No candidates were removed. Shared design-system widget code is unchanged.

## Shareable Radio and additional players, 2026-10-25

Radio sharing reuses Button with a live status message. Public audio post menus
reuse MenuItem router links, preserving keyboard and normal link behavior.
Author again leads search facets; provider and delivery follow Media. Amazon
Music, Deezer and Internet Archive reuse the existing explicit-load player.

Reviewed the regenerated inventory: the Radio page adds one shared copy action;
StatusCard adds three menu links and remaining findings shift with source lines.
No candidate files were added or removed; reconciliation remains complete.
The new pure URL helper adds one scanned file without controls. Shared widget
implementations are unchanged.

## Discoverable Radio entry actions, 2026-10-25

Profile account menus use MenuItem for a qualified-account Radio link. Eligibility
excludes non-Mastodon profiles. Posts now also expose a visible Button link beside
media, preserving content-warning and sensitive-media boundaries and the existing
menu entry. Both routes remain shareable and preserve the deployment base.

Reviewed the control inventory: profile menu links and the visible post link are
the added controls; other findings shift source locations in those components.
No candidate files were added or removed, so reconciliation remains complete.
Shared design widgets are unchanged.

## Compact audio toolbars and aligned dock, 2026-10-25

Post audio actions now use the same compact Toolbar/ToolbarButton as Home,
between content/media and Post Actions. Radio passes queue commands into that
row; lazy external players expose load/close/open commands without duplicating
pill buttons. Content-warning and sensitive gates remain intact. Scan continuation
precedes its progress count. The dock and full player use compact transport
controls, with provider open/close in the dock row; close follows Stop Radio.
The fixed dock measures the centre column across rail and viewport changes.

Reviewed the regenerated inventory: control replacements and location shifts
are confined to the audio/player surfaces, plus the preceding profile/post entry
changes. No candidate files were added or removed; reconciliation stays complete.
Shared design-widget implementations are unchanged. Browser checks cover toolbar
placement, dock bounds on desktop/tablet/mobile, control order and continued playback.

## Radio discovery, saved playlists and player views, 2026-10-25

Radio now uses Navigation/NavLink text tabs for Search, Playlist, Radio and Studio.
Playlist editing reuses Field, Button, compact Toolbar and ToolbarButton; source
eligibility uses Checkbox and the existing Help popover. Post actions separate
adding from playing. The Copy Radio Link button is removed in favor of the URL.
The persistent dock remains mounted inside the centre column and becomes an
ordinary in-flow full player on the Radio tab, preserving the provider iframe.
Full-player queue choices and transport actions use the compact toolbar style.

Reviewed the regenerated inventory: the added controls are the playlist forms,
navigation, help/filter controls and post Add action. Other findings are source
line shifts in these same audio surfaces. There are still 246 candidate files;
none were added or removed, so 11-reconciliation.json needs no candidate changes.
The new playlist service has no controls. Shared widget implementations remain
unchanged. Browser checks exercise the tabs, help/filter, saved playlists, URL
sharing, centre-column bounds and playback continuity without a duplicate overlay.

## Radio listening flow, 2026-10-26

The persistent dock is now an opaque, sticky now-playing bar at the bottom of
the centre column, in normal flow. The fixed overlay, its ResizeObserver
alignment, the `--radio-dock-space` padding and its `!important` width override
are removed; the dock's former styling escape disappears from the inventory.
Transport and playlist-row actions remain compact ToolbarButtons, now holding a
local decorative SVG icon (`radio-icon.ts`), with the accessible name in
`aria-label` and a matching tooltip. Provider consent uses Button. The text-only
page-level Radio toolbars are unchanged and remain a follow-up.

Reviewed the regenerated inventory: apart from line shifts in the audio, status
card and shell surfaces, the only change is the removed dock styling escape.
There are 249 candidate files, as before; the new icon, title, and handoff files
have no candidates, so 11-reconciliation.json needs no candidate changes. Shared
design-widget implementations are unchanged. Browser checks cover dock bounds on
desktop, tablet, and mobile; provider consent and autoplay; the folded frame; and
control order.

## Radio settings and Studio composer, 2026-10-26

Radio gains a Settings tab that reuses Settings Row, Checkbox, Button and a
Field/Control range. Page-level playlist actions use Button, with drafting moved
into the existing post-menu overflow. Saved playlists use the same icon-row
treatment as playlist tracks. Studio leaves the Radio tabs for its own
top-level page. That page has Navigation tabs for the new post and the
catalogue, a recording panel (Field/Control, Button, Content State), and the
shared Compose component in place of Studio's own text, warning and visibility
fields.

Reviewed the regenerated inventory. `radio-studio.html` loses the publication
fields now owned by Compose, and `radio-page.html` loses the Studio tab and the
text toolbar. `studio-page.html` and `radio-settings.ts` are new candidate files
(251 in total), each reconciled as adopted scope in `11-reconciliation.json`.
Shared design-widget implementations are unchanged; Compose gains only a public
method for attaching already-processed media.

## Linked audio files, 2026-10-26

Status cards play linked audio files (direct files, Wikimedia file pages and
Internet Archive downloads) through the same native `audio` markup as
attachments, with `preload="none"`. Radio resolves Library of Congress items
without new controls. Reviewed the regenerated inventory: only source-line
shifts in the status card and Radio surfaces. There are still 251 candidate
files, and shared widgets are unchanged.

## Playlist threads and the full-player gate, 2026-10-27

The full player covers its controls with an overlay while an external provider
player is not ready, offering one Button (allow or load) or a status line, and
makes the controls below `inert`. The Playlist tab adds a description
Field/Control, a Rename icon ToolbarButton per entry, a thread-publication
section (visibility select, plan text, publish/update Button, progress and alert
lines), and Find/Adopt Buttons for existing playlist threads. "Save as a new
playlist" joins the post-menu overflow.

Reviewed the regenerated inventory: the added candidates are these controls in
`radio-controls.html` and `radio-page.html`, with line shifts elsewhere. There
are still 251 candidate files, both entries are updated in
`11-reconciliation.json`, and shared widgets are unchanged.

## Listen page, 2026-10-27

The new single-recording page `listen-page.html` reuses Button, Field/Control
(the position range), StatusCard (the post and its indented comments) and the
lazy external-player host. Status cards add "Open in Listen" as menu items in
their three ••• menus, and as one compact ToolbarButton on audio posts that
Radio cannot play continuously.

Reviewed the regenerated inventory: the added candidates are those entries in
`status-card.html` and the new `listen-page.html` (now 252 candidate files),
reconciled as adopted scope in `11-reconciliation.json`. Shared widgets are
unchanged.

## Playlist navigation, 2026-10-27

Playlist and Radio Settings now have top-level navigation entries. Playlist
uses the existing Navigation/NavLink tabs for Search, Publish, Saved, and
My Playlists. Search adds a compact Toolbar with three ToolbarButtons;
the existing editor, saved list, and thread finder occupy separate tabs.
Reviewed the regenerated control inventory: radio-page.html gains these shared
controls and an anonymous ContentState, with source-line shifts for existing controls.
The 252 candidate files are unchanged, so reconciliation membership is unchanged.
No shared widget implementations changed.

## Hashtag search, saved searches and audio services, 2026-10-27

The Radio search form adds a Hashtag source with a Field/Control input, a Saved
searches optgroup in the existing source select, and an outline "Save this
search" Button (named through the AppDialogs prompt). Radio settings add an
Audio services Settings Row: one Checkbox per paid service to record a
subscription, one per service to hide its players, and a Show all Checkbox,
plus a Saved searches row with Remove Buttons.

Reviewed the regenerated inventory: the added candidates are these controls in
`radio-page.html` and `radio-settings.ts`. There are still 252 candidate files,
the settings entry is updated in `11-reconciliation.json`, and shared widgets
are unchanged.

## Catalogue search, sharing and Build Playlist, 2026-10-27

The new `catalogue-panel.ts` (Studio → Find Shareable, and Build Playlist's
Public catalogues source) reuses Field/Control, Checkbox, Button and the
post-menu overflow. Listen adds Share and an append menu, Build Playlist rows
add an icon Share ToolbarButton, and Studio adds a third Navigation tab. The
Radio tab's empty state gains a Build a playlist Button. Removing Radio's own
saved searches drops the "Save this search" Button and the Settings list.

Reviewed the regenerated inventory: the changes are in those files, with line
shifts elsewhere. `catalogue-panel.ts` is a new candidate (253 in total),
reconciled as adopted scope. Shared widget implementations are unchanged;
Compose gains only an `acceptHandoff` input.

## Ukrainian public tools, 2026-11-01

Reviewed all 17 new Ukrainian template candidates against their existing locale
twins: shared Button and Content Link actions, the shared language menu, and
the native search fallback retain their semantics. The inventory adds 17 files
(466 candidate files total); no candidates were removed. Reconciled each with
its Polish twin’s disposition in `11-reconciliation.json`. Source line numbers
were regenerated after formatting. Shared widget implementations are unchanged.

## Hindi public tools, 2026-11-01

Reviewed the 17 new Hindi template candidates against their locale twins.
Button, Content Link and the shared language menu keep their semantics;
the search fallback keeps its native form and translated accessible name.
The inventory now has 483 candidate files, with no removals. Each Hindi file
uses its Polish twin’s disposition in `11-reconciliation.json`. No shared
widget implementations changed.

Hindi follow-up review: restored whitespace around the Twitter archive filenames
to preserve mobile line breaks, corrected the Hindi Invite return path, and
regenerated the inventory after the translation-provider comment line shifts.
Candidate membership remains 483. No shared widgets changed.

## Dutch public tools, 2026-11-01

Reviewed all 17 Dutch template candidates against their translated twins.
Shared Button, Content Link and language menu semantics are unchanged.
The search fallback remains a native form with Dutch accessible names.
Inline archive filenames retain spaces for line wrapping. All 17 entries
use their Polish twin’s disposition in `11-reconciliation.json`; no
candidates were removed. The inventory now has 500 candidate files.
No shared widget implementations changed.

## Indonesian public tools, 2026-11-01

Reviewed the 17 new Indonesian templates against their translated twins.
Button, Content Link and language menu semantics stay intact. The search
fallback keeps its native form and Indonesian accessible names. Inline
archive filenames retain wrapping spaces. All 17 files use their Polish
twin’s disposition in `11-reconciliation.json`; no candidates were removed.
The inventory now has 517 candidate files. No shared widgets changed.

## Russian public tools, 2026-11-01

Reviewed the 17 Russian templates against their translated twins. Button,
Content Link and language menu semantics are unchanged. The search fallback
keeps its native form and Russian accessible names; archive filenames keep
wrapping spaces. All 17 candidates use their Polish twin’s disposition in
`11-reconciliation.json`, with no removals. The inventory now has 534
candidate files. No shared widget implementations changed.

## Swedish public tools, 2026-11-01

Reviewed all 17 Swedish templates against their translated twins. Button,
Content Link and language menu semantics are unchanged. The search fallback
keeps its native form and Swedish accessible names. Inline archive filenames
retain spaces for wrapping. Each new candidate uses its Polish twin’s
disposition in `11-reconciliation.json`; none were removed. The inventory
now contains 551 candidate files. No shared widget implementations changed.

## Vietnamese public tools, 2026-11-01

Reviewed the 17 Vietnamese templates against their translated twins. Button,
Content Link and language-menu controls retain their semantics. The native
search fallback has Vietnamese accessible names. Inline archive filenames
retain wrapping spaces; internal tool links and invite paths use Vietnamese
routes. Each candidate has its Polish twin's disposition in
`11-reconciliation.json`; no candidates were removed. The reviewed inventory
has 568 candidate files across 1,604 sources. No shared widgets changed.

## Turkish public tools, 2026-11-01

Reviewed all 17 Turkish templates against their translated twins. Button,
Content Link and language-menu semantics remain intact. The search fallback
retains its native form and Turkish accessible names; inline archive filenames
retain wrapping spaces. Internal tool links, invite paths and sign-in return
paths use the Turkish registry. Each new candidate uses its Polish twin's
disposition in `11-reconciliation.json`; none were removed. The inventory now
contains 585 candidate files across 1,621 sources. No shared widgets changed.

## Search titles and help snippets, 2026-11-02

Added `first-run/preview-state.ts`, a storage reader with no markup, so the
title strategy can detect the first-run preview. It adds no controls or style
candidates; `11-reconciliation.json` is unchanged. The help rail, compact topic
list and pager gained `data-nosnippet` wrappers in the static help builder,
outside the Angular inventory. The inventory now contains 585 candidate files
across 1,622 sources. No shared widgets changed.

## Bluesky action row and connector OAuth, 2026-11-02

`MbPostAction` gains `span[mbPostAction]`, a static count with the controls'
type, padding and height and no pointer or hover (`post-actions.ts`, one more
shared finding). StatusCard's read-only counts adopt it instead of an outer
`mbActionCount` plus local `.action-static` colour and size, and Bluesky's
boost and like counts move from a provider-only block to directly after their
icons, as on Mastodon. Finding counts in `status-card.html` are unchanged
(one shared selector swapped for another). The Bluesky connector now leads
with an OAuth `mbButton`, then two `mb-disclosure` panels (handle-specific
OAuth, and the app password as a last resort) using the existing Field and
Control (`connection-bluesky.html`: 9→15 shared, 2→4 native buttons, all
shared widgets). No candidate files were added or removed;
`11-reconciliation.json` is unchanged. The inventory contains 585 candidate
files across 1,622 sources.

## Bluesky video posts, 2026-11-02

Added `providers/bluesky/bluesky-video.ts` and `bluesky-pds.ts` (services, no
markup) and Bluesky video handling in the composer.
No candidate findings changed; only source line numbers moved in
`compose.ts`. `11-reconciliation.json` is unchanged. The inventory contains
585 candidate files across 1,624 sources. No shared widgets changed.

## Bluesky engagement lists, labels and link cards, 2026-11-02

`status-card.html` gains one native button: the Bluesky likes count is now a
`button[mbPostAction].count-link` opening the shared AccountListDialog, as
Mastodon's does (the reposts count reuses the existing count-link template).
`compose.html` gains one native select for the Bluesky content label, in the
existing `.compose-selects` row beside the composer's eight other selects, so
it keeps that row's current disposition. `bluesky-link-card.ts` is a service
with no markup. No candidate files were added or removed;
`11-reconciliation.json` is unchanged. The inventory contains 585 candidate
files across 1,625 sources. No shared widgets changed.

## Bluesky author controls and quotes, 2026-11-02

Two new candidate files, both composed of shared widgets and reconciled as
adopted scope: `quotes-dialog.ts` (Dialog, ContentState, Button; rows keep
native thread routes) and `bluesky-post-controls-dialog.ts` (Dialog,
Field/Control, Checkbox, Button, Help, Notice, like the Mastodon permissions
dialog). `status-card.html` gains shared controls only: the quote count as a
`button[mbPostAction].count-link`, the Bluesky controls and Hide reply as
`mbMenuItem`s, and the existing 📌 post action now shown for Bluesky.
`compose.html` gains one `mbPostAction` for the Bluesky controls. The inventory
contains 587 candidate files across 1,628 sources. No shared widgets changed.

## Bluesky moderation settings, 2026-11-03

New page `settings-bluesky-moderation.html`, reconciled as adopted scope: it
composes PageHeader, Section, Field/Control (inputs and three selects),
Checkbox, Button, Notice and ContentState, with layout-only page CSS.
`status-card.html` gains two `mbMenuItem`s (mute or unmute a Bluesky thread's
notifications, in the owner and reader menus). Services and the moderation
state store have no markup. The inventory contains 588 candidate files across
1,633 sources. No shared widgets changed.

## Bluesky starter packs and discovery, 2026-11-03

Four new candidate files, all reconciled as adopted scope and composed of
shared widgets: the starter packs hub and pack page (PageHeader, Section,
Field/Control, Button, Notice, ContentState, ContentLink), the profile
discovery block (Section, ContentLink) and the Bluesky people list (a shared
Button per row with `aria-pressed`). `status-card.html` gains two `mbMenuItem`s
for "show more / less like this" on posts from feeds that accept feedback. The
inventory contains 592 candidate files across 1,642 sources. No shared widgets
changed.
`bundled-starter-kits.html` and `find-friends.html` each gain one shared
`mbContentLink` pointing to Bluesky starter packs; their dispositions are
unchanged. The discovery registry (`discovery-ways.ts`) is untouched, so Home's
invitation-card rotation does not change.

## Bluesky chat: requests, reactions, leave, mute, delete for me, 2026-11-03

`conversations.html` gains eight native `<button>` elements, all of them
shared controls (the file now has ten shared findings): the "Requests (N)"
list toggle, Accept and Decline on a message request, each Bluesky message's
add-reaction button and reaction chips (all `mbButton` compact or small), and
three `mbMenuItem`s in two `mb-post-menu`s (mute or unmute and leave in the chat
header; "Delete for me" on each message). The reaction picker reuses the
composer's `app-emoji-picker`. The file's existing native buttons, legacy pills
and disclosures are unchanged, so its disposition stays "needs semantic
review". `settings-bluesky-moderation.html` gains a fourth section, "Who can
message you": one Field/Control select and the shared SaveFeedback. No
candidate files were added or removed, so `11-reconciliation.json` is
unchanged. The inventory contains 592 candidate files across 1,642 sources. No
shared widgets changed.

## Topic starter-kit pages (Feed Builder), 2026-11-04

Added two candidates: `pages/feed-builder/feed-builder-hub.html` (`/communities/`)
and `feed-builder-page.html` (one prerendered page per topic and language). Both
reuse the feature-page layout and the `/follow/` people-list stylesheet with
MbButton and MbContentLink; the topic page adds MbBadge for the English-tag,
future-tag, fame and presence labels, MbDisclosure for its questions and the
shared LanguageVersions menu. A small `feed-builder.css` lays out the tag list
and badge row; no control is restyled. `language-versions.ts` gains the topic
pages' alternates (logic only, no new pattern). `features.html` and
`follow-hub.html` each gain one shared `mbContentLink` to `/communities`; their
dispositions are unchanged. The inventory contains 594 candidate files across
1,654 sources. No shared widgets changed.

## Topic pages become mini-apps (Builder and Preview), 2026-11-04

`feed-builder-page.html` gains its signed-in Builder controls: an MbCheckbox for
every hashtag and person (ticked by default), native `<button mbButton>`s for
"Follow selected", select all/clear and per-hashtag Follow, and the shared
FollowButton per person; signed out, its standalone header gains Builder and
Preview links and a sign-in MbButton. Added one candidate:
`feed-builder/feed-preview.html`, the Preview tab, which renders posts with the
shared StatusCard and pages with an MbButton. `shell/mode-nav.ts` gains the
topic pages as focused apps (Home · Builder · Preview); logic only. No control
is restyled and no shared widget changed. The inventory contains 595 candidate
files across 1,660 sources.

## Topic pages: Flooding tab and YouTube subscribe, 2026-11-05

Added two candidates: `feed-builder/feed-flooding.html`, the Flooding tab (MbButton
for Check again and exactly two mute choices, 8 hours or permanent, through local
mutes; an Undo link button; the people list from follow.css), and
`feed-builder/youtube-subscribe.ts`, the Subscribe in Mawkingbird toggle and
Subscribe to all button (MbButton, MbContentLink to /videos). The preview and the
Flooding tab share a small `feed-progress.ts` bar, the friend finders' track and
fill, with role="progressbar". `feed-builder-page.html` and `feed-preview.html`
gain a Flooding link in their standalone headers, and the page gains the
deferred YouTube controls. No control is restyled and no shared widget changed.
The inventory contains 597 candidate files across 1,667 sources.

## Topic pages: convert to list, no-account step, future-tag hint, 2026-11-05

`feed-builder-page.html` gains, once the people batch has followed someone, an
outline MbButton "Put them in a list" and an MbCheckbox for hiding the list from
Home; the result links to the list with MbContentLink. Signed out, the sign-in
hint gains a short no-account line of MbContentLinks (mastodon.social, the
topic's servers, the handle generator). `compose.html` gains a future-tag hint
under the text box: link-variant MbButtons that add a suggested tag on click,
styled with the reply-mention hint's rule. No candidate file was added or
removed, no control is restyled and no shared widget changed. The inventory
contains 597 candidate files across 1,669 sources.

## Topic pages: space and astronomy, 2026-11-05

A second topic, `copy/space-and-astronomy.ts` (page copy only) and its data
files; no template or control changed. The inventory contains 597 candidate
files across 1,670 sources.

## Topic pages: people summary table and "Also on YouTube", 2026-11-05

`feed-builder-page.html` opens its people with a summary table (a native
`<table>`, one row per shelf and an Everyone total), each row with a small
MbButton that follows that shelf's ticked people; the old "Follow selected"
bar keeps only its select all/clear link buttons. The YouTube controls move
out of the YouTube shelf into an "Also on YouTube" section after the shelves:
an outline MbButton following the ticked creators on Mastodon, the existing
Subscribe to all and per-channel Subscribe toggles, and MbContentLinks to each
profile and channel. The hashtag bar gains a muted "already followed" count.
`feed-flooding.html` names each flooder with an MbContentLink to their profile
(new tab) and now loads follow.css for its people list. No candidate file was
added or removed, no control is restyled and no shared widget changed. The
inventory contains 597 candidate files across 1,670 sources.

## Topic pages: Plant Based Living, 2026-11-05

Added English and German topic data, lazy loaders and `copy/plant-based-living.ts`.
No template, shared widget or control changed for this integration. Compared the
regenerated inventory with the working-tree inventory before this change: all
597 candidate entries are identical, no candidates were added or removed, and
source count increased from 1,670 to 1,671. The reconciliation file needs no
entry changes.

## Topic pages: Math, 2026-11-06

Added approved English, German and French data, lazy loaders and `copy/math.ts`.
No template, shared widget or control changed. Reviewed the regenerated inventory
against HEAD: all 597 candidate entries are identical, no candidate files were
added or removed, and source count increased from 1,671 to 1,672. The existing
`11-reconciliation.json` entries still cover every candidate and need no changes.

## Topic pages: Gardening and Houseplants, 2026-11-06

Added approved English, German and French data, lazy loaders and topic copy.
The regenerated inventory has 1,673 source files (one more than the math working
tree) and the same 597 candidate files. Reviewed the diff: no candidate or source
line changed. No template or shared widget changed; reconciliation entries
remain complete and need no additions or removals.

## Topic pages: ESP32 and Single-board Computers, 2026-11-07

Added approved English and German data, lazy loaders and topic copy. Compared
against the gardening working-tree inventory: source files increased from 1,673
to 1,674; all 597 candidate entries are identical. No control or shared widget
changed. No candidate was added or removed; reconciliation remains complete.

## Public page links: trailing slashes and nofollow, 2026-11-07

Added `src/app/public-page-urls.ts` (URL serializer and the `AppOnlyLinkRel`
directive, imported beside `RouterLink` in public page components), plus
"Starter kits by interest" links on `/features`, the audience footers and
`/blog`. Source files increased from 1,674 to 1,675; still 597 candidate files,
none added or removed. Reviewed the diff: the new candidates are the added
`mbContentLink` footer and article links (`shared` pattern, no local styling);
the other changes are line shifts from the extra import line. No shared widget
changed. Reconciliation entries remain complete.

## Communities hubs per language, About & legal, 2026-11-07

Added a communities hub per language (`feed-builder-hub.html` now renders the
English hub and the language hubs; its candidates grew from 8 to 14, all
`shared` MbContentLink/MbButton uses), `communities-link.ts` (one MbContentLink,
new candidate file, reconciled as adopted scope), `copy/hub-copy.ts`,
`breadcrumbs.ts` and `feed-builder-registry.spec.ts`. Renamed /blog to About &
legal: one footer link added in `app-footer.ts`, one menu row removed from
`shell.html` (line shifts only). The /follow vs /communities link text changes
added one `shared` link each to the features and audience footers and two to
`public-article.html`. Source files 1,674 to 1,678; candidate files 597 to 598.
No shared widget changed.

## News footer link, 2026-11-07

Added a plain `href="news/"` link (and a separator) after Help in
`app-footer.ts`, for the static /news/ blog. Reviewed the diff: the footer's two
`nativeButtons` candidates moved from lines 90 and 102 to 91 and 106; there are
no new candidates. Source files stay at 1,678 and candidate files at 598, with
none added or removed. No shared widget changed. Reconciliation entries remain
complete.

## Site News menu row; Pastes and Links move to Write, 2026-11-07

The `...` menu (`shell.html`) dropped its Pastes and Links rows and gained a
plain `href="news/"` Site News row above Help. Write's header
(`write-page.html`) now links Pastes and Links beside "All drafts →", behind the
same feature flags. The Feeds landing list (`lists.html`) ends with a Mawkingbird
News row, styled like the other category rows. Reviewed the diff with a
per-file count comparison against HEAD. The only new candidates are 2
`legacyPills` in `write-page.html` (31 to 33): the two new header links use the
same `btn btn-outline btn-sm` link style as "All drafts →" beside them, and move
with it whenever that header adopts the shared button. Every other file has the
same candidates as before, apart from line shifts. Source files stay at 1,678
and candidate files at 598, with none added or removed. No shared widget
changed. Reconciliation entries remain complete.

## Community pages: followed people and the Follow all dialog, 2026-11-07

`feed-builder-page.html` now shows a "Follow all" progress dialog through the
shared `mb-dialog`, with a Stop or Close `mbButton`. It also picks each person's
Follow button from the reader's own account record, and adds an "already
followed" note for people beside the existing one for hashtags. Reviewed the
diff with a per-file count comparison against HEAD. That file went from
`shared` 41 and `nativeButtons` 8 to 44 and 10. The new shared items are the
dialog and its two buttons. The two new `nativeButtons` are those same
`<button mbButton>` elements, which the audit counts as native tags, as it
does for the page's existing `mbButton` buttons. The progress bar is a native
`<progress>` with one width rule in `feed-builder.css`. Every other file is
unchanged apart from line shifts. Source files stay at 1,678 and candidate
files at 598, with none added or removed. No shared widget changed.
Reconciliation entries remain complete.

## Write: autosave, version history and word count, 2026-11-07

Write (`write-page.html`) gained a Versions button in the editor header, a
version-history dialog, and a word count (plus reading time in the preview
bar). Reviewed the diff with a per-file count comparison against the previous
inventory. The only changes are in `write-page.html`: `nativeButtons` 47 to 50,
`legacyPills` 33 to 36 and `overlays` 2 to 3. The three new buttons (Versions,
each row's Restore, and Close) use the same `btn btn-outline btn-sm` / `btn`
classes as the editor's existing Save and unsaved-work dialog buttons, and the
new overlay is a copy of that page's own unsaved-work dialog pattern
(`overlay` + `dialog` + `appFocusTrap`). They move with those whenever Write
adopts `mbButton` and `mb-dialog`. The Write group added to `shortcut-help.ts`
is data only and adds no candidates. Every other file is unchanged apart from
line shifts. Source files stay at 1,678 and candidate files at 598, with none
added or removed. No shared widget changed. Reconciliation entries remain
complete.

## Topic pages: Retrocomputing, 2026-11-07

Added one lazy copy source and four approved data editions; source count is
1,679, up from 1,678. No topic template or shared widget changed. Reviewed the
inventory against the pre-topic snapshot: the same 598 candidate paths remain.
Concurrent draft/scheduling work shifts lines and adds reschedule/park controls
in drafts-page.html and write-page.html; these remain in their existing
reconciliation entries. No candidate files were added or removed. This refresh
records that working tree without modifying those unrelated source changes.

## Drafts and Write: reschedule, edit scheduled, park on server, 2026-11-07

Reviewed the per-file counts against HEAD. Two files change. In
`drafts-page.html`, `nativeButtons` went from 16 to 19, `legacyPills` from 12 to
16 and `overlays` from 3 to 4. The candidates are:

- the "Change time" button and the "Edit" link on each upcoming scheduled row;
- the reschedule dialog, with its Cancel and Move buttons;
- an "Edit on the server" link in the row ••• menu.

They copy the page's own `btn btn-outline btn-sm` buttons and its
`convert-backdrop`/`convert-dialog` pattern (the park dialog beside it), and the
menu link is styled like the menu's buttons. In `write-page.html`,
`nativeButtons` went from 50 to 52 and `legacyPills` from 36 to 38: a "Park on
server" button beside "Now" in both the editor bar and the wizard's "when"
step. These use the classes of the neighbouring Save draft button and wizard
buttons. All of them move with those controls when either page adopts
`mbButton` and `mb-dialog`. Candidate files are unchanged, with none added or
removed. No shared widget changed. Reconciliation entries remain complete.

## Quote posts: quote dialog, Fullscreen edit, quotes in Write, 2026-11-07

Quoting from a post now opens `app-quote-dialog`
(`compose/quote-dialog/quote-dialog.ts`) instead of the inline reply-style box.
The dialog is the shared `mb-dialog` around the existing composer, with a new
plain-text `app-quote-preview` (`compose/quote-preview/quote-preview.ts`) below
it. Source files go from 1,679 to 1,681 (those two), and candidate files from
598 to 599. The new candidate is `quote-dialog.ts` with one `shared` item, the
dialog itself, and it has a reconciliation entry. `quote-preview.ts` has no
candidates.

Reviewed the per-file counts against the previous inventory:

- `compose.html`: `shared` 33 to 34 and `nativeButtons` 33 to 34. This is the
  new "Fullscreen edit" `<button mbButton variant="outline">` beside Post,
  which the audit counts both as shared and as a native tag, like the Post
  button next to it.
- `write-page.html`: `nativeButtons` 52 to 53 and `legacyPills` 38 to 39. This
  is the "Remove quote" button under the quoted post, using the same
  `btn btn-outline btn-sm` as the editor's other buttons.
- `status-card.html` has the same candidates as before. Its inline quote
  `app-compose` became `app-quote-dialog`, and neither is a lexical candidate
  there.

No shared widget changed.

## Code blocks: fences, highlighting, ••• menu rows, code image, 2026-11-07

Fenced code now renders as `<pre class="mb-code">`, with lazily loaded syntax
colours, in posts and in Write's preview. A new `code-blocks/` folder adds seven
source files (1,681 to 1,688). Two of them are new candidate files (599 to
601), and both have reconciliation entries:

- `code-image-dialog.ts`: `shared` 3 (the `mb-dialog` and two `mbButton`s),
  `nativeButtons` 2 (those same buttons as native tags) and `selects` 1 (the
  language picker).
- `code-menu-items.ts`: `nativeButtons` 3. These are the Copy, Save and Open
  rows in a post's ••• menu, which copy the media-download row beside them
  exactly.

`write-page.html` went from `nativeButtons` 53 to 54. That is the "Code image"
tool button (`</>`), which uses the `write-tool` class of the poll, CW and
emoji buttons next to it. `status-card.html` gains only
`<app-code-menu-items>` and the `appHighlightCode` binding, neither of which is
a candidate. The `pre.mb-code` and token styles live in `styles.css`, using new
`--code-*` tokens for light and dark. Every token colour is at least 6:1
against its code background. No shared widget changed.

## Communities hub categories, slide-show link, dialog action gaps, 2026-11-07

The communities hubs gained a categories rail and a language filter. Two new
source files (`feed-builder-categories.ts` and its spec) take the count from
1,688 to 1,690. There are no new candidate files (still 601).

- `feed-builder-hub.html`: `shared` 14 to 22, plus `nativeButtons` 1 and
  `selects` 1. The rail is `nav[mbNavigation]` with `a[mbNavLink]` rows, as in
  Settings. On phones it opens as an `mb-dialog` drawer from one outline
  `mbButton`, which is the native button counted. The language filter is a
  `select[mbControl]` in a compact `mb-field`. The topic links are still
  `mbContentLink` routerLinks.
- `profile-slideshow.html`: `shared` 11 to 12 and `nativeButtons` 11 to 12.
  This is the "Copy link" `mbButton` for the slide-show deep link
  (`?slideshow=1&posts=N&speed=S`).

The mute-tags (`tag-filter-dialog.ts`), code-image and media-download dialogs
wrapped their actions in `<div mbDialogActions>`. The dialog footer's 8px gap
then applied to that div rather than to the buttons, so the buttons touched.
They now use `<ng-container mbDialogActions>`, like `confirm-dialog.html`, and
their candidate counts are unchanged. No shared widget changed.

## Anonymous-only browser mutes and Anonymous fixes, 2026-11-08

Mutes and blocks now go through one service, `author-moderation.ts`, so
scanned files go from 1,698 to 1,699. Candidates stay at 602, and
`11-reconciliation.json` is unchanged.

- `profile-stack.html`: `shared` 1 to 2, `nativeButtons` 2 to 3 and
  `legacyPills` 1 to 2. This is one outline `mbButton`, "Reset Anonymous…",
  on the Anonymous card. It reuses the existing `switch-btn` class beside
  Switch, and confirms through AppDialogs.
- The post card, photo viewer, Search, Bluesky search, Feed Builder flooding
  and Feed Doctor wrap their existing mute/block controls in `@if` so the
  controls appear only where the reader can mute that author. The profile
  photo grid and viewer add a text `role="alert"` beside the existing Load
  more button. No control counts change in those files.

No shared widget changed.

## Watch party chat room, 2026-11-08

The party chat moves its template from `pages/watch/party-conversation.ts`
into `party-conversation.html`, so that candidate path is replaced in
`11-reconciliation.json` (602 candidates, unchanged). The new
`watch-party-prefs.ts` and the component stylesheet take the scanned count
from 1,694 to 1,697.

- `party-conversation.html`: `shared` 7 to 21, `nativeButtons` 4 to 12 and
  `selects` 0 to 2. A compact `mb-toolbar` (Compact toggle, Refresh, Add
  hashtag) follows the Home filter toolbar; mode and refresh cadence are
  compact Field/Control selects; the active-chatters list is an `mb-popover`;
  hashtags are added through `mb-dialog` instead of an inline input; and a
  Field/Control chat box with an `mbButton` Send sits under the log. Compact
  chat lines and nick rows are native full-width buttons (text rows that
  expand or highlight), and the "new messages" pill is an `mbButton`.
- `watch.html`: `disclosure` 0 to 1. In compact view the video post collapses
  into a native `<details>` topic line that opens to the existing StatusCard.

The same change makes Mastodon mutes and blocks server-only. The profile's
Unmute/Unblock conditions now also cover a leftover browser-local entry, which
shifts lines in `profile.html` and `status-card` without changing any control
counts.

No shared widget changed.

## Translation fallback chain, 2026-11-08

New candidate file
`pages/settings/connections/free-translator/connection-free-translator.html`
(MyMemory and Apertium connector page) built only from shared widgets:
MbPageHeader, MbNotice, MbCheckbox, MbField/MbControl, MbButton and
MbContentLink. The status card's "Translate from which language?" picker
reuses the existing translator-chooser overlay (`.tc-overlay`/`.tc-dialog`,
legacy `btn` classes and a native `<select>`), matching the chooser beside it;
both move to MbDialog together. The 🌐 button's condition changed, not its
control. Settings → Internationalization gains an ordered engine list and one
native checkbox, matching that page's existing `checkline` rows. Inventory:
1,716 sources, 604 candidates (one added, reconciled in
11-reconciliation.json). No shared widget changed.

## Likes, bookmarks, history; announcement reactions; My server, 2026-11-08

The Bookmarks page's provider row (pill `.tabs`) became an `MbToolbar` of
`MbToolbarButton [pressed]` view buttons: Bookmarks, Likes (hidden for
Anonymous), History, Read Later and Raindrop. New candidate file
`pages/bookmarks/history-panel/history-panel.html` uses MbToolbar for Clear
history, MbButton for Load more and the unavailable-post actions, and
MbContentState for empty states; its filter is a plain search field matching
the Bookmarks filter. The announcement banner and the server page dropped the
separate uncounted quick-pick buttons (`.picker`/`.add-reaction`): every
reaction is one counted `.reaction` chip. The server page gained a facts block
of links and a definition list, no new controls. The Privacy page adds one
MbCheckbox. Inventory: 1,706 sources, 603 candidates (one added, reconciled in
11-reconciliation.json). No shared widget changed.

## Topic pages: Literary Fiction, 2026-11-08

Added one lazy English copy source. The immediately preceding working-tree
inventory increases from 1,701 to 1,702 sources; all 602 candidate entries are
identical. No template or shared widget changed. Candidate paths are unchanged,
so reconciliation requires no additions or removals.

## Topic pages: Historical Fiction, 2026-11-08

Added one lazy English copy source. The immediately preceding working-tree
inventory increases from 1,700 to 1,701 sources; all 602 candidate entries are
identical. No template or shared widget changed. Candidate paths are unchanged,
so reconciliation requires no additions or removals.

## Topic pages: Mystery and Crime, 2026-11-08

Added one lazy native-copy source for English and German. The immediately
preceding working-tree inventory increases from 1,699 to 1,700 sources; all
602 candidate entries are identical. No template or shared widget changed.
Candidate paths are unchanged, so reconciliation requires no additions or
removals. Concurrent unrelated audit edits are preserved.

## Topic pages: Romance Books, 2026-11-08

Added one lazy copy source for approved English and German editions. Compared
with the immediately preceding working-tree inventory, sources increased from
1,697 to 1,698; all 602 candidate entries are identical. No template or shared
widget changed. Candidate paths are unchanged, so reconciliation requires no
additions or removals. Existing concurrent watch-party audit changes remain.

## Topic pages: DMV, 2026-11-08

Added one lazy English copy source and approved data edition. Compared with the
pre-DMV working-tree inventory: sources increased from 1,690 to 1,691; all 601
candidate entries are identical. The existing Society category now contains DMV.
No template or shared widget changed for this integration. Candidate paths are
unchanged, so reconciliation needs no additions or removals.

## Muted words: add many at once, quiet de-duplication, 2026-11-07

A new shared `bulk-words-dialog/bulk-words-dialog.ts` takes the scanned
count from 1,691 to 1,692. It is a new candidate file (601 to 602) with
a reconciliation entry: `shared` 5 (`mb-dialog`, `mb-field`, the
`mbControl` textarea and two `mbButton`s) and `nativeButtons` 2 (those same
buttons as native tags). It takes one word or phrase per line, and the page
projects its own rule controls, which apply to the whole list.

- `settings-bluesky-moderation.html`: `shared` 39 to 41 and `nativeButtons`
  7 to 8. These are the outline "Add many at once…" `mbButton` and the
  dialog. The where, duration and not-following controls moved into an
  `ng-template` shared by the form and the dialog, so the selects are still
  counted once each.
- `settings-filter-edit.html`: `shared` 0 to 1 (an `mb-checkbox` for whole
  word in the dialog), and `nativeButtons` 3 to 4 and `legacyPills` 4 to 5. The
  "Add many at once…" button uses the same `btn btn-outline btn-sm` as
  "+ Add keyword" beside it.

No shared widget changed.

## Hashtag search, profile photo, reader library, refresh check, tab account guard, 2026-11-08

Sources 1,716 to 1,719 (`pages/search/hashtag-activity.ts`,
`account-tab-guard/account-tab-guard.ts` and `account-tab-banner.ts`);
candidates 604 to 605, with the banner reconciled in 11-reconciliation.json.

- `account-tab-banner.ts` (new): `shared` 2 and `nativeButtons` 2, which are one
  `mbButton` per conflict reason (Reload as @x, or Continue as @x), shown in a
  sticky `role="alert"` notice above the routed page.
- `tag-actions.html`: `legacyPills` 6 to 7 and `nativeButtons` 6 to 7. The new
  "Mute" button uses the same `btn btn-sm btn-outline` as Similar and + Add
  beside it, and lazy-loads the existing tag filter `MbDialog`.
- `search.html`: `selects` 11 to 12. The hashtag results' sort is the same
  `.sort-by` native select as the people sort.
- `profile.html`: `nativeButtons` 66 to 68. The avatar and header banner are
  unstyled zoom buttons wrapping the existing image and banner. They open the
  shared lightbox.

The command bar's refresh check and the hidden one-source switcher change
conditions and labels on existing `mbToolbarButton`s, not controls. No shared
widget changed.

### US politics starter kit (2026-11-08)

Reviewed the regenerated control inventory after adding the English USPOL copy.
The source-file count increases by one; all 605 candidate files, control counts
and evidence lines are unchanged. The page uses the existing Feed Builder
components. No candidates were added or removed, so 11-reconciliation.json
requires no entry changes. No shared design widget changed.

### Canadian Politics copy registration — 2026-11-08

Inventory adds one topic-copy source (1721 files). All 605 control/style
candidates and their evidence remain unchanged; no candidate files were added
or removed, so 11-reconciliation.json needs no edits. No shared widget changed.

German Politics topic addition (2026-11-08): reviewed regenerated inventory,
1722 source files and the same 605 candidate files. Only the source count changed;
no control/style candidate or disposition changed, so 11-reconciliation.json
requires no edits. Native topic copy is not a shared design-widget change.

## Bookmarks, Likes and History: one "Load more"; Read Later shelf clears, 2026-11-08

Source and candidate counts are unchanged by this change (1,722 and 605).

- `bookmarks.html`: `legacyPills` 7 to 4, `nativeButtons` 15 to 13, `shared` 6
  to 7. The First / Previous / Page N / Next pager (three `btn btn-outline`
  buttons) is now one outline `mbButton` "Load more" that appends. It matches
  the History panel's existing `.more` footer.
- `favourites.html`: `legacyPills` 1 to 0, `shared` 0 to 1. Likes' "Load more"
  moved from `btn btn-outline` to the same outline `mbButton`, and is now
  offered for Mastodon as well as Bluesky.
- `library-panel.html`: `nativeButtons` 9 to 10, `shared` 8 to 9. A
  per-shelf "Clear intend to read / still reading / read" `mbPostAction` sits
  beside Clear all. It shows only when two or more shelves have rows, and uses
  the same two-press confirm.

No shared widget changed; 11-reconciliation.json needs no edits.

Running topic integration: reviewed regenerated inventory, 1723 source files and
605 candidate files. The sole inventory change is the new copy source; no
candidate findings changed. Reconciliation candidate set is unchanged, so
11-reconciliation.json needs no edit.

## Per-account search history; Home Video fill, 2026-11-08

Search's query box gains `autocomplete="off"`, so the browser's shared form
history no longer offers another account's searches. Only evidence line
numbers moved: 1,723 sources and 605 candidates, every count unchanged. No
candidates were added or removed; no shared widget changed.

## Bicycling topic integration, 2026-11-08

Reviewed the regenerated inventory: 1,724 source files and 605 candidate files.
Only the source-file count increased for the new topic copy. No control findings
or candidate paths changed; 11-reconciliation.json needs no edits. No shared
widget changed.

## Malaysia regional kit integration, 2026-11-09

Reviewed the regenerated inventory: 1,725 source files and 605 candidate files.
The Malaysia copy adds one source. The language menu and hub fallback-language
labels move existing control line references. No control counts or candidate paths changed, so
11-reconciliation.json needs no edit. No shared widget changed.

Vietnamese Feed Builder addition (2026-11-09): reviewed inventory refresh. Only filesScanned increases for new topic copy; candidate inventory and candidate files unchanged. No reconciliation entries needed.

### Dutch Culture integration (2026-11-09)

Reviewed the regenerated inventory after adding Dutch Culture copy and Dutch page
labels. Only filesScanned changed (1726 to 1727); all 605 candidate files and their
control records are unchanged. No additions/removals to reconcile in
11-reconciliation.json. No shared widget implementation changed.

### Dutch Politics integration (2026-11-09)

Reviewed the inventory after adding Dutch Politics copy. Source count increased
from 1727 to 1728; all 605 candidate files and control records remain unchanged.
No added/removed candidates require changes to 11-reconciliation.json. No shared
widget implementation changed.

### Ukrainian Technology — 2026-11-09

Reviewed inventory regeneration: 1744 to 1745 scanned source files from the new topic copy; 608 candidate files unchanged. Existing status-card candidates moved from lines 349/1545 to 350/1546 due to concurrent work outside this SIG. No controls or candidate files were added by the SIG; reconciliation membership remains unchanged.

Concurrent translation edits landed during the SIG check: final regeneration scans 1748 files / 609 candidate files. Reviewed added Home MbButton, Settings MbField/mbControl and shell prompt insertion; the new ai-budget-prompt uses MbDialog/MbButton with a native settings link. Added its reconciliation entry. These are separate translation changes; SIG tests do not validate their runtime behavior.

### Ukrainian Culture and Hobbies — 2026-11-09

Reviewed regeneration: 1748 to 1749 scanned source files for the new lazy topic copy. All 609 candidate records are identical to the pre-integration inventory. No added/removed candidate files or reconciliation edits required. Existing controls and Ukrainian hub reused.

### App namespace moves (2026-11-11)

Reviewed regeneration after spec/namespace_fixes.md steps 1-3. The `ui/src/app`
root modules and every `pages/*` route folder moved into domain folders
(`feeds/`, `publishing/`, `reading/`, `discovery/`, `accounts/`, `settings/`,
`public-pages/` and others), and `providers/` split into `connections/`,
`accounts/` and `reading/`. Paths in this log above are the paths at the time
of each entry. The inventory, reconciliation, legacy-colour and adoption-status
files were rewritten path-for-path. No candidate file was added or removed, and
no control or shared widget implementation changed. The other inventory edits
are line shifts from re-wrapped import paths.

### In-repo libraries (2026-11-11)

Reviewed regeneration after moving domain-neutral code (language detection,
RSS/OPML, dictionary, ELIZA, link cleaning, sentiment, webmention discovery)
out of `ui/src/app` into `ui/src/lib` (see ops/engineering/libraries.md). The audit scans
the app, so filesScanned falls from 1807 to 1799. None of the moved files had
control candidates: all 631 candidate files and their records are unchanged
apart from line numbers. No reconciliation entries needed and no shared widget
changed.

### Full-storage recovery (2026-11-11)

Reviewed regeneration after making a full `localStorage` recoverable (account
switching, the global error handler, the Anonymous feed corpus size budget). One
new non-UI source file (`platform/storage/storage-quota.ts`) takes filesScanned
from 1799 to 1800. All 631 candidate records are unchanged apart from line
shifts in `shell/shell.ts`. No reconciliation entries needed and no shared
widget changed.

### My Server and Just My Server (2026-11-11)

Reviewed regeneration: 1800 to 1809 scanned source files, 631 to 632 candidate
files. The Just My Server card and its confirm dialog moved out of
`shell/right-rail/right-rail.html` into the new
`feeds/just-my-server-card/just-my-server-card.html` unchanged: the rail lost
exactly the 8 records the card gained (MbRailCard, native Switch, MbButton,
MbDialog). The rail now shows it only on servers under 5,000 monthly actives or
while enabled, and the My Server page always does. `server-announcements.html`
dropped its two MbDisclosure records: privacy policy and moderated servers are
now the `/server-privacy` and `/server-moderated` pages (no control candidates),
linked from one server-links list. Added the card's reconciliation entry and
updated the rail and server-page entries. No shared widget implementation changed.

### Search modes and long results (2026-11-11)

Reviewed regeneration: 1809 to 1812 scanned files, 632 candidate files (one added, one removed).
`discovery/search/search.html`: the type select became an MbToolbar with three
MbToolbarButtons (Posts, People, Hashtags); the advanced fields and API budget
moved out of the sidebar `search-form-box` into a full-width `.advanced-search`
details above the grid (+1 disclosure), with the web engines as MbButtons there
instead of select options (-1 select). The idle cheat sheet, people-search help
and trending hashtags were removed. `bluesky-search-panel.html` gained the same
`.advanced-search` details (+1 disclosure); its controls are unchanged, only
moved. Added `posts/status-card/search-excerpt-view.html` (one MbButton to expand
a compacted long result) and its reconciliation entry; updated the search and
Bluesky panel entries. Removed `discovery/search/account-search-help/account-search-help.ts`
(1 native button), orphaned once the idle help went, and its reconciliation entry.
No shared widget implementation changed.

### Chat reliability (2026-11-11)

Reviewed regeneration: 1812 files, 632 candidates, one file changed.
`publishing/conversations/conversations.html` replaced the legacy-classed
"Refresh Bluesky chats" pill (-1 legacy pill) with an MbButton Refresh for every
network, and added an MbButton "Load older messages" at the top of Mastodon
transcripts (+2 shared, net +1 native button). A text live-state indicator and a
composer label were added (no controls). Updated its reconciliation entry. No
shared widget implementation changed.

### Copy link and translated replies (2026-11-11)

Reviewed regeneration: 1812 to 1817 scanned files, 634 candidate files (two added).
Added `posts/copy-link/copy-link-dialog.html` (Dialog, two Field/Controls holding
readonly links with hidden labels beside visible row labels, one MbButton Copy per
row) and `posts/copy-link/deep-link-page.ts` (one MbNotice with a link to the
original when a copied link cannot be resolved), with reconciliation entries.
`posts/status-card/status-card.html` gained a "Copy link" mbMenuItem in each of its
three ••• panels (+3 native buttons, +3 shared) and an MbNotice warning above the
inline reply when the post is shown in translation (+1 shared).
`accounts/profile/profile.html` gained the same mbMenuItem in its four ••• panels
(+4 native buttons, +4 shared). `reading/thread/thread.html` gained the
translated-reply MbNotice above its reply box (+1 shared). Menu budgets hold
(post ••• for someone else's post and own profile now at 10/10). No shared widget
implementation changed.

### Search server directory picker (2026-11-14)

Search server discovery opens an MbDialog and filters the shipped capability
snapshot with one native select. The post option appears only when the snapshot
contains a post-capable server. An MbButton checks the chosen host's reachability;
on failure, a sequential fallback stops at the first reachable host with the
selected capability and offers it for explicit adoption. The previous bulk
reachability action and second select were removed. Reconciliation records the
remaining select's shared styling review.

### Account switching and reply counts (2026-11-15)

Reviewed regeneration: 1850 scanned source files, 639 candidate files, none
added or removed. The shell's account menu and the full account picker now show
the same 24-hour likely unread reply count for each signed-in account. Native
account-row buttons and the existing filter remain; their source line numbers
changed in the inventory. Switcher avatars now load eagerly and use a local
fallback after an image error. Reconciliation retains both row presentations
for the shared identity-row review.

### Analytics lookup and Find interactions (2026-11-12)

Reviewed regeneration: 1817 to 1823 scanned files, 634 to 637 candidate files (three added).
Added `accounts/mastodon-analytics/analytics-lookup.ts` (one Field/Control handle
input, MbButton Show analytics and an outline MbButton My analytics when signed in,
MbNotice for failures), deferred into the signed-out branch of every
mastodon-analytics language template and into the signed-in panel (templates gained
no controls of their own). Added the Find interactions tool:
`discovery/find-interactions/find-interactions.html` (content link and outline
MbButtons for open-app and the Bluesky/Mastodon sign-ins) and
`interactions-workbench.ts` (two Field/Controls, MbButton Find interactions, outline
MbButton Me and…, MbNotice for failures; results are ordinary StatusCards).
Reconciliation entries added for all three. No shared widget implementation changed.

### Repost dialog (2026-11-12)

Reviewed regeneration: 637 candidate files, two changed, none added or removed.
`posts/status-card/status-card.html`: the per-audience Boost, ❝ Quote and Share
controls and the flagged unified dropdown (`.share-menu`, one overlay) became one
🔁 MbPostAction on every network that opens the share dialog (-8 native buttons,
-8 shared, -1 overlay). The `unified-share` feature flag was removed.
`posts/share-dialog/share-dialog.html` gained page 1 of the repost dialog (Boost or
Undo, Quote, Cross-platform…), a Back button and a "My blog" destination replacing
the "Also record this on my blog" checkbox (+5 native buttons, -1 checkbox), plus
a Twitter link-out in the existing destination list. No shared widget
implementation changed.

### Bluesky analytics lookup (2026-11-12)

Reviewed regeneration: no control counts changed, only source line positions.
`accounts/account-analytics/account-analytics.html` wraps the effective-audience
section in a Bluesky check (it walks Mastodon follower lists), and the analytics
lookup accepts Bluesky handles with no new controls. No shared widget
implementation changed.

### Cross-platform share destinations (2026-11-12)

Reviewed regeneration: 637 to 638 candidate files (one added). Added
`posts/share-dialog/share-compose-dialog.ts` (Dialog around the existing Compose):
a cross-platform share now opens there instead of the inline reply box under the
post. `share-dialog.html` merged its two destination sections into one list and
dropped both section headings and hint lines; its control counts are unchanged.
The post's own network is no longer offered as a destination. No shared widget
implementation changed.

### Chat live diagnostics and 1:1 mentions (2026-11-12)

Reviewed regeneration: 638 candidate files, one changed, none added or removed.
`publishing/conversations/conversations.html`: after five seconds of
Connecting…/Reconnecting…, the live indicator becomes a link-style `mbButton`
that opens an `mb-dialog` explaining the connection (server, failures, last
close code, next attempt) with Network Doctor (`a[mbButton]`) and Reconnect now
(`mbButton`). +4 shared, +2 native buttons; both counted native buttons are
`mbButton` hosts. The 1:1 mention rule lives in Compose and adds no controls. No
shared widget implementation changed.

### Client comparison pages (2026-11-12)

Reviewed regeneration: 638 candidate files, two changed, none added or removed.
`public-pages/features/audience-page.html` renders an optional, dated comparison
table (a plain `<table>`, no controls) for the new `/compare/` pages, and its
footer gains a "Mastodon clients compared" `mbContentLink` (+1 shared).
`public-pages/features/features.html` gains the same footer link (+1 shared). No
shared widget implementation changed.

### Mastodon and Bluesky explainer (2026-11-12)

Reviewed regeneration: 638 candidate files, none added or removed.
`public-pages/features/audience-page.html` adds a repeating source link using the
existing `mbContentLink` directive for the dated network comparison (+1 shared
control occurrence). Other inventory changes are source line positions. No shared widget implementation changed; the candidate
file list in `11-reconciliation.json` is unchanged.

### Composer server limits (2026-11-12)

Reviewed regeneration: 638 candidate files, none added or removed.
`publishing/compose/compose.html` displays the server's Mastodon text limit and
separate Mastodon and Bluesky counts for a post sent to both. It adds no control
elements; existing controls shifted source lines. The composer story's fake API
now supplies instance configuration. No shared widget implementation changed;
`11-reconciliation.json` needs no candidate-file changes.

### Native public reader transport (2026-11-13)

Reviewed regeneration: 639 candidate files, none added or removed. The native
HTTP adapter adds five scanned source files (1831 to 1836); no controls or
shared widget implementations changed. The candidate file list in
`11-reconciliation.json` is unchanged.

### Native Mastodon login and diagnostics (2026-11-13)

Reviewed regeneration: 1838 scanned source files and 639 candidate files. The two
platform-login modules change only the scanned count; no candidate files or
control occurrences were added/removed. Login retains the existing access-choice
control, with only read access offered in the native reader. No shared widget
implementation changed; the reconciliation candidate list is unchanged.

### Native favourite transport and permission parity (2026-11-13)

Reviewed inventory: 1838 scanned files, 639 candidates, no candidate/control
additions or removals. Native Login now uses the existing Full access / Read only
choices and default, matching the web flow; the same post action-error area shows
a localized reconnect instruction for legacy native read-only credentials. No
shared widget or template changed; reconciliation dispositions remain unchanged.

### Native discovery and reader controls (2026-11-13)

Reviewed regeneration: 1838 scanned files, 639 candidate files; no candidate files
or control-pattern counts added/removed. RSS settings, the RSS page and the friend
feed workbench/dialog have native-only conditions and shifted source lines. Native
omits proxy controls/upsells and uses direct-reading explanations; browser Plus,
proxy controls and consent/retry behavior remain unchanged. No shared widget
implementation changed; reconciliation candidate dispositions remain unchanged.

### Native Bluesky and Misskey account flows (2026-11-13)

Reviewed regeneration: 1840 scanned source files, 639 candidate files. No
candidate files or control-pattern counts changed relative to the previous
native reader batch. The Bluesky login and connection templates conditionally
omit app-password fallback in native; the existing browser OAuth and fallback
controls are preserved. Other changes move source positions. No shared widget
implementation changed; reconciliation dispositions remain unchanged.

### Native MiAuth approval and YouTube browser handoff (2026-11-13)

Reviewed inventory: 1840 scanned files, 639 candidates; no candidate files added
or removed. VideoPlayer adds one existing mbButton-styled anchor for native-only
YouTube browser opening (+1 shared occurrence); its web embed controls remain.
Misskey adds status text without a new control. Remaining differences move source
positions. No design-system widget implementation or reconciliation disposition
changed. Native player behavior is covered by component and built-app smoke tests.

### Restored native YouTube embeds (2026-11-13)

Reviewed regeneration: 1840 scanned files, 639 candidates, unchanged candidate
file list. Removed the native-only mbButton fallback anchor introduced in the
previous batch (-1 shared occurrence). Native now uses the existing shared
player controls and external link. Added iframe sandbox attributes; no new
widget implementation or reconciliation disposition changes.

### Native Mataroa and Raindrop connectors (2026-11-13)

Reviewed regeneration: 1841 scanned files and 639 candidate files. No candidate
files or control-pattern counts changed. Mataroa's proxy step/consent/error
controls remain for web and are omitted in native. Both native connection pages
show OS credential storage, disable duplicate actions while busy, and preserve
connection state on failed deletion. The catalog replaces Mataroa's proxy
requirement only in native. No design-system widget implementation changed;
reconciliation dispositions remain unchanged. Existing publishing/token story
checks and built native settings smoke cover the affected controls.

### 2026-11-14 — native anonymous publishing

Reviewed the regenerated inventory for the native link-shortener picker and transport additions. The picker keeps the shared controls, filters native choices to anonymous TinyURL/is.gd, and omits browser credential/proxy copy only in native builds. Candidate file count remains 639; no added/removed candidate files or shared widget changes. Web controls and defaults remain unchanged.

### 2026-11-14 — native account publishing

Reviewed regenerated inventory for the shared Gist and link-shortener pages. Native-only OS-store copy replaces browser storage badges; the complete shortener picker is restored. Web controls and storage copy remain. Candidate file set unchanged; no reconciliation additions/removals or shared widget edits. Compiled native settings smoke and token-connections browser tests cover the changed flows.

### 2026-11-14 — native GitHub and Hugo

Reviewed regenerated inventory: candidate file set remains unchanged. Shared connection forms retain web storage and validation behavior; native forms show OS credential storage, await disconnect failures, and hide deferred Hugo POSSE controls. No shared widget changes or reconciliation additions/removals. Targeted connection browser stories and compiled native smoke cover these flows.

### 2026-11-14 — share image preview page

Reviewed regenerated inventory: 1845 scanned files and 639 candidate files. The new preview component adds images and captions without controls. Candidate files and control counts remain unchanged, so 11-reconciliation.json needs no added or removed entries.

### 2026-11-14 — native translation and OpenRouter

Reviewed regenerated inventory: candidate file set remains unchanged. The OpenRouter page adds native API-key entry using shared field/control/button widgets, OS-store copy, and busy/error handling. Web OAuth, retention and vault controls stay supported. No shared widget implementation changed; no reconciliation file additions/removals. Native compiled settings smoke covers the new controls.

### 2026-11-15 — Native install and proxy guidance

Reviewed regenerated inventory: 1847 scanned files and 639 candidate files,
with no candidate files added or removed. The Install page adds six download
links and groups PWA controls in a disclosure (+7 shared findings). The proxy
paywall replaces its Plus purchase controls with a Native install link (+1
legacy anchor finding); other changes move source positions. No shared widget
implementation or reconciliation disposition changed. Focused install and
proxy-notice component tests cover the changed controls.

### 2026-11-15 — Local archive and browser People sample

Reviewed regenerated inventory: 1849 scanned files and 640 candidate files.
The new browser Algo People page adds two compact action buttons through
MbPostAction, recorded as one new candidate file in reconciliation. Shell
line shifts follow the native-only archive progress notice and browser Algo
dropdown. The dropdown adds one native disclosure with two navigation links;
the shell's existing partial-adoption entry covers its focus and dismissal
review. No shared design widget implementation changed.

The Bluesky-primary nav now points the existing Algo slot to Bluesky Discover
under the shorter “For you” label. Reply counts render only when positive.
The public Features page replaces its per-tool link list with three contextual
tool links, and the Bluesky feed heading varies by route. These changes shift
source line numbers in the inventory; they add no new control candidates or
shared design widget behavior.

The concurrent Native Profiles page adds one candidate file (1851 scanned,
641 candidates). It uses MbPostAction for compact actions; profile selection
buttons and the read checkbox remain a partial-adoption review in
`11-reconciliation.json`.

### 2026-11-16 — Algo and Profiles navigation correction

Reviewed regenerated inventory: 1857 scanned files, 644 candidate files.
Algo's top-level dropdown is now a direct destination with in-page Good Stuff /
Relationships route tabs matching the shared tab widget's visual treatment.
Native Profiles adds a category select at the top of the left rail; compact
post-type filters stay visible while scrolling. The browser Relationships
sample retains its bounded source. No new candidate files or shared widget
implementation changed; existing reconciliation entries now cover the new
filter and navigation controls.

### 2026-11-16 — Parity batch (items 1–10)

Reviewed regenerated inventory: 1873 scanned files, 647 candidate files. Three
new native-only settings pages (Network, About and updates, Local AI) are built
from shared widgets (MbSettingsRow, MbRadioGroup, MbField/MbControl,
MbCheckbox, MbButton) and are recorded as adopted scope in reconciliation. The
lightbox adds two native tool buttons (Copy image, native Save image) in its
existing bespoke tool row, which stays on its backlog entry. The composer adds
one outline MbButton (Read text from image) beside the AI describe button; the
profile photo view adds one menu row (Copy image) in its existing menu; Privacy
adds one MbCheckbox row (Fetch from the original server). The notification
safety notices and the thread origin label add no controls beyond links. No
shared design widget implementation changed.

Radio Singles sprint 1 (2026-11-16): reviewed regenerated inventory: 1874 scanned
files (new `playlist-draft.ts` has no candidates), 647 candidate files,
unchanged. `radio-page.html` gains one MbToolbarButton (Play all results) and an
MbContentState with one MbButton for the empty Saved list, and drops the
duplicate Saved heading. `catalogue-panel.ts` and `listen-page.html` only shift
lines. No shared design widget implementation changed; no reconciliation
entries needed.

Radio Singles sprints 2–3 (2026-11-17): reviewed regenerated inventory: 1885
scanned files, 652 candidate files. Five new candidate files, all adopted scope
in reconciliation: `singles-page.html`, `find-singles-page.html`,
`playlists-page.html`, `playlist-page.html` and `radio-header.ts`. They are built
from Radio Header, Button, Toolbar/ToolbarButton, Post Menu/Menu Item, Radio
Group, Field/Control, Checkbox and Content State. `radio-page.html` shrinks to
Now Playing and settings; its tabs, editor and search moved to those pages.
`listen-page.html` gains a Save single button and an add-to-playlist Post Menu;
`status-card.html` swaps its Add to playlist link for Save single. The design
system only gains a `radioAddLabel` input on StatusCard; no shared widget
implementation changed.

Radio Singles sprints 4–5 (2026-11-17): reviewed regenerated inventory: 1889
scanned files, 653 candidate files. One new candidate file, adopted scope in
reconciliation: `studio-playlists.html` (Button, Content State, links). Studio's
Find Shareable tab is replaced by Playlists; the catalogue panel drops its
share-first variant. `playlist-page.html` gains a Studio lead, a "Publish from
Studio" menu item and disabled Play for page-only tracks; `singles-page.html`
and `find-singles-page.html` change copy and targets only. No shared design
widget implementation changed.

Radio Singles owner feedback (2026-11-17): reviewed regenerated inventory: 1892
scanned files, 655 candidate files. New, adopted scope: `section-tabs.ts`
(Navigation tabs for Singles Saved/Find and Playlists Mine/Find) and
`track-result.ts` (compact result row of Buttons). Find singles replaces its
Radio Group with Tabs and its StatusCard results with track-result rows; the
playlist page's Add tracks toggle becomes an always-shown section; Saved
singles gains a Clear all Button. No shared widget implementation changed.

Radio Share (2026-11-17): reviewed regenerated inventory: 1895 scanned files,
655 candidate files. `studio-playlists.html` is removed (Studio is for your own
media only) and `share-page.html` is new, adopted scope in reconciliation:
Radio Header, Content State, Radio Group, Checkbox, Field/Control, Button, link
Buttons and the shared Compose. The playlist page loses its publish section and
gains a Share link Button; result rows and Saved singles gain Share. No shared
widget implementation changed.

Radio quotes and Back (2026-11-17): reviewed regenerated inventory: 1895
scanned, 655 candidate files, unchanged. The shared `app-reading-back` gains a
`fallback` input; Listen, a playlist and Find singles (for a playlist) use it in
place of their own outline Back buttons, so Radio has one "← Back". The
playlist page's serialized share link becomes the posted thread's link. No
design-system widget implementation changed.

Blog mode, sprints 1–10 (2026-11-17): reviewed regenerated inventory: 1922
scanned files, 664 candidate files. Nine new files, all adopted scope in
reconciliation: `blog-header.ts` (Blog Header and the gear Button to Settings ›
Blog, like Radio Header), `blog-landing.html` (dashboard: Blog Header, Button,
Field/Control; the handle form sits inside a native `<details>` on purpose),
`blog-page.html`, `blog-roll-page.html` and `blog-search-page.html` (Content
State, Button, Field/Control), `blog-post-page.html` (Content State, link
Buttons for Reply/Cancel, the shared Compose as the comment box),
`blog-rail-cards.ts` (Rail Card, link Button for Clear), `blog-write-panel.ts`
(Field/Control and Checkbox for the BLOG: mark and cross-post targets) and
`settings/blog/settings-blog.html` (Field/Control, Button). The left and right
rails gain mode-dependent `@if`s (`shell/rail-widgets.ts`) and the Blog
cards; Write gains the blog strip. No shared widget implementation changed.

Blog feedback and profile filters (2026-11-17): reviewed regenerated inventory:
1924 scanned, 664 candidate files, no new candidates. Blog: the rail cards use
`card-title` and a padded body like every other rail card; Desk loses the handle
form (now a `<details>` on Search) and gains a Radio Group (Long, Short, All
drafts); Settings › Blog has three Field/Control number inputs. The profile's
"Post types" filters move from a whole-rail takeover (`RailOutlet`) into a
left-rail widget under the profile card with richer kinds; the inline copy in
the profile body is removed. No shared widget implementation changed.

Unbird, sprints 1–2 (2026-11-17): reviewed regenerated inventory: 1953 scanned
files, 670 candidate files. Six new files, all adopted scope in reconciliation:
`unbird-drop.html` (a label-wrapped hidden file input as the drop target with a
Button span, two native `<details>` for the privacy list and "how to get it"),
`unbird-people.html` (Button, small Follow and outline View Buttons, local
account rows), `unbird-servers.html` (small Button links into sign-in),
`unbird-landing.ts` (composition; the classic importer is projected unchanged
into a native `<details>`), `unbird-archive-tools.html` (Tabs, Field/Control,
Checkbox, Button) and the public `twitter-archive-tools.html`. Login gains a
solid Button for sign-up-then-return (`prompt=create`) beside the existing
outline welcome-back link; the twitter-to-mastodon pages wrap the importer in
the Unbird landing. No shared widget implementation changed.

Unbird, sprints 3–4 and canary fixes (2026-11-18): reviewed regenerated
inventory: 1964 scanned files, 673 candidate files. Three new files, adopted
scope in reconciliation: `unbird-posts.html` (Checkbox per post unit,
Field/Control for schedule, Buttons; the suggestion row uses small
solid/outline Buttons with `aria-pressed`, the same pattern as the People
tab's new activity filter), `unbird-profile.html` (Checkbox, Field/Control
textareas, Buttons) and the Native-only `unbird-import-points.ts` (link
Buttons). The repeated toggle-row and card patterns are listed for Sprint 5,
which moves Unbird onto design-system widgets or promotes new ones into the
design system. No shared widget implementation changed.

Unbird, sprint 5 design system (2026-11-18): reviewed regenerated inventory:
1971 scanned files, 674 candidate files. Four new shared widgets:
`MbFileDrop` (a native file input as a drop target, target and link
presentations), `MbProgress` (labelled native progress), `MbStatGrid`
(`dl[mbStatGrid]`) and `MbBarList`, each with specs, the **Data / File drop,
progress and stats** stories, `unbird.browser.mjs` and a components.md
contract. Every Unbird surface now uses them or existing widgets: PageHeader,
Section, Navigation, Toolbar (pressed) for the activity filter and post
suggestions in place of solid/outline pill toggles, IdentityRow with Metadata,
Notice, Disclosure, SaveFeedback, RadioGroup, Checkbox hints, Spinner, and
`compact` Buttons in rows. The local cards, drop target, meter, chips, stat
tiles and bars are deleted. `unbird-page.html` joins the reconciliation.

YouTube client S1 (2026-11-18): reviewed inventory refresh. A new non-UI source
file (`reading/videos/youtube-details.ts`, chapter parsing) takes filesScanned
from 1971 to 1972; the search pages' Plus/Native gate moved three video-search
template lines by two. Candidate inventory, candidate files (674) and their
dispositions are unchanged. No reconciliation entries needed.

YouTube client S2 (2026-11-18): reviewed inventory refresh. Three new source
files (`reading/videos/video-post-finder.ts`, `reading/watch/watch-video-panel.ts`,
`reading/watch/youtube-comments.ts`) take filesScanned from 1972 to 1975; two
are new candidate files (674 to 676), reconciled as adopted scope. The panel uses
MbButton, Dialog around the shared Compose, and Disclosure for "About this
video". The comments list is local read-only text rows (YouTube comments are not
statuses), with MbButton actions. The party chat's conversation-mode `<select>`
became a compact Toolbar of pressed buttons, chosen per visit. Watch's
compact-view topic `<details>` is gone, because the source post's card now sits
under the player. Their reconciliation notes are updated to match.

YouTube client S2 follow-up and S3 (2026-11-18): reviewed inventory refresh.
Chapters moved out of "About this video" into a visible list in the Watch
panel, so only line numbers changed there. S3 adds `reading/videos/creator-links.ts`
(non-UI) and `reading/videos/channel-page.ts`, taking filesScanned from 1975 to
1977 and candidates from 676 to 677. The channel page uses PageHeader,
MbButton and the shared FollowButton, and is reconciled as adopted scope. The
Watch panel gains the FollowButton and a Channel link button. The
subscriptions panel's new Channel link is an MbButton link variant.

YouTube client S4 (2026-11-18): reviewed inventory refresh. Three non-UI files
(`reading/videos/peertube.ts`, `sponsor-block.ts`, `seen-videos.ts`) take
filesScanned from 1977 to 1980; candidates stay at 677.

- `/videos`: its header row of outline buttons (Customize, Refresh, Main,
  Saved) became one compact Toolbar (All videos, Saved, Shorts pressed;
  Refresh, Customize).
- The watch queue: adds Recently seen, which reuses queue rows with MbButtons.
- The Watch panel: its chapters are full-width text-row buttons that seek, and
  it gains a SponsorBlock strip with an MbButton Skip.
- The player: a PeerTube link shows its poster (local content) and keeps its
  existing link buttons.

Reconciliation notes are updated for all three files.

The feedback dialog uses the shared field and control for its category, destination and
message, checkboxes for optional recipients, diagnostics and polls, and a disclosure
for the report preview. The server error and diagnostics entry points use shared buttons.

YouTube client S5 (2026-11-18): reviewed inventory refresh. YouTuber creator
kits add `reading/videos/youtuber-kits.ts` (non-UI), `youtuber-kits-card.ts`
(the video-mode rail card: plain links in an MbRailCard, no control candidates)
and `youtuber-kits-page.ts`. That takes filesScanned from 1982 to 1985 and
candidates from 677 to 678. The page is reconciled as adopted scope:
PageHeader, ContentState, a Field/Control language select, MbButtons and the
shared FollowButton. The subscriptions panel gains one plain link to the kits.

YouTuber kit public pages (2026-11-18): reviewed inventory refresh. The public
pages in `public-pages/youtubers/` (routes, page model, copy, types, generated
loaders, hub and kit components) take filesScanned from 1985 to 1993 and
candidates from 678 to 680. The hub and kit components use MbButton and
MbContentLink on the /follow/ page styles and are reconciled as adopted scope.

Quote moderation (2026-11-18): moved quote revocation from the quote card into
the existing destructive post menu, with confirmation. Reviewed inventory line
shifts; candidate counts and reconciliation dispositions are unchanged.

Unbird public entry (2026-11-18): reviewed regenerated inventory: 1994 scanned
files, 681 candidate files (other files in the tree changed too). One new
Unbird file, `unbird-more.ts`, adopted scope: Section and Navigation rows
linking `/twitter-to-mastodon/` and `/twitter-archive-tools/` into
`/unbird/*`. No shared widget changed.

Unbird return visits (2026-11-18): reviewed the People and landing inventory
line shifts after adding activity-filter counts and internal profile links.
No candidate files or dispositions changed; reconciliation remains current.

Tool entry links (2026-11-18): reviewed inventory line shifts from wrapping
header links with sign-in return parameters. Candidate counts and dispositions
are unchanged. Unbird's folder picker and archive-help disclosure now occupy
separate grid rows so expansion does not move the disclosure sideways.

New account setup and /create-mastodon-account/ (2026-11-18): reviewed the
regenerated inventory: 2020 scanned files, 690 candidate files. Nine new
candidate files, all adopted scope: the full-page setup shell
(`accounts/setup/account-setup.html`), its step components (purpose, profile,
languages, findable, movers, follow, intro) and the public
`public-pages/create-account/create-account.html`. Each uses existing widgets
only: MbButton, MbProgress, MbNotice, MbField/MbControl, MbCheckbox,
MbRadioGroup, MbFileDrop, MbIdentityRow and MbDiscoveryCandidate. The
`nativeButtons` findings are `button[mbButton]`. No shared widget changed.

Handle generator return links (2026-11-18): the "Open the app" header link on
the English page and its 17 translations now carries `next` back to the page,
as the translated-pages spec requires. Reviewed inventory line shifts only;
candidate counts and dispositions are unchanged.

Create-account SEO fixes (2026-11-18): the public page gained the shared
public-page footer (MbContentLink to help, features, every /for/ page and
communities) and rel="nofollow" on its links into the app, as
check-seo-build requires. Reviewed: only create-account.html line numbers
moved. Candidate counts and dispositions are unchanged.

Copy review and compatibility help (2026-11-19): reviewed the regenerated
inventory after revising archive wording and adding a compatibility help link
to the language landing pages in all 18 available languages. The new FAQ link
uses the existing MbContentLink. The archive-tools content link moved one line. The inventory
still has 2020 scanned files and 690 candidate files; no candidate files,
dispositions, or shared widgets changed.

Podcast starter kits in Radio (2026-11-19): reviewed the regenerated inventory
after adding the kit page, its service and styles. The page is the one new
candidate and is reconciled as adopted scope: Radio Header, Navigation/NavLink,
Field/Control, Button and FollowButton. Three source files were added, taking
the inventory to 2023 scanned files and 691 candidate files. Existing Radio
and route line numbers shifted; no shared design widget changed.

Podcast media previews (2026-11-19): reviewed the regenerated inventory after
replacing bare evidence links with two cached post previews per show. The page
uses MbButton for reveal and video activation, native audio/video controls,
ExternalPlayerHost and VideoPlayerHost for inline providers, and local post
links. The shared language picker remains the only additional candidate from
the preceding follow-up. Inventory remains at 2025 scanned files and 692
candidate files; the kit page findings shifted line numbers and gained two
MbButton findings. No shared widget changed.

Bluesky sign-up and setup (2026-11-20, spec/bsky_parity.md sprint 2): reviewed
the regenerated inventory: 2059 scanned files, 704 candidate files. Four new
candidate files, all adopted scope: the Bluesky setup steps
(`setup-bluesky-profile.html`, `setup-bluesky-follow.ts`,
`setup-bluesky-intro.html`) and the public
`public-pages/create-account/create-bluesky-account.html`. They use existing
widgets only: MbButton, MbField/MbControl, MbFileDrop, MbNotice, MbContentLink
and the shared Bluesky people list. `login-bluesky.html` gains one outline
"Create a Bluesky account" button with the page's existing `bsky-btn` classes,
hence one more `nativeButtons` and `legacyPills` finding, the same as its
sibling buttons. `verified-badge.ts` (Bluesky verification check) changed
without adding candidates. No shared design widget changed.

Bluesky feeds, lists and preferences (2026-11-20, spec/bsky_parity.md sprints
3–4): reviewed the regenerated inventory: 2069 scanned files, 706 candidate
files. Two new candidate files, both adopted scope: the Bluesky "Add to lists"
dialog (`feeds/lists/bluesky-list-dialog/bluesky-list-dialog.html`) and
Settings → Bluesky preferences
(`settings/bluesky-preferences/settings-bluesky-preferences.html`), built from
MbDialog, MbCheckbox, MbBadge, MbField/MbControl, MbButton, MbSaveFeedback,
MbSection and MbContentState. Existing files gained shared-widget findings
only: Save/Pin/Like/Delete MbButtons on the Bluesky feed page, MbButton compact
reorder arrows on pinned Bluesky feeds in Lists, blocked/muted sections on
Bluesky moderation, a "Remove me from this pack" MbButton on starter packs,
and one profile ••• entry using the menu's existing plain-button pattern. No
shared design widget changed.

Bluesky app-password phase-out (2026-11-21): reviewed the regenerated
inventory: line shifts in `login-bluesky.html` and `connection-bluesky.html`
(the legacy app-password forms now sit behind the `bluesky-app-passwords`
flag) and one more MbButton, "Switch to Bluesky sign-in", inside an MbNotice on
the connection page. No candidate files added or removed; no shared widget
changed.

Bluesky moderation services and composer catch-up (2026-11-21,
spec/bsky_parity.md sprints 5–6): reviewed the regenerated inventory: 2073
scanned files, 706 candidate files, no candidate files added or removed.
Bluesky moderation gains a Content filters section (MbCheckbox for adult
content, MbField + select[mbControl] per label, MbSaveFeedback), Your reports
(the page's existing list rows, MbNotice, MbContentState, link MbButton) and an
Age verification MbContentLink; the report dialog gains two select[mbControl]
fields (reason with optgroups, send-to). The app-password upgrade MbButton on
the connection page is counted here too. No shared design widget changed.

Image-description translation and Bluesky profile fixes (2026-11-21): reviewed
the regenerated inventory: 2073 scanned files, 706 candidate files, unchanged.
The lightbox gains one `.lightbox-tool` button ("Translate description"), the
same native pattern as its Describe and Read tools. The Bluesky profile error
now reuses the page's `.profile-error` layout. No shared widget changed.

Bluesky group chats, find contacts and the end of app passwords (2026-11-21,
spec/bsky_parity.md sprints 7–8 and phase 2): reviewed the regenerated
inventory: 2085 scanned files, 710 candidate files. Four new candidate files,
all adopted scope: the group settings dialog, the new-group dialog, the
join-a-group page and the find-contacts page, each built from MbDialog,
MbField/MbControl, MbButton, MbCheckbox, MbNotice, MbSection, MbContentState and
MbContentLink. The conversations page gains a "New Bluesky group" MbButton and
a group-settings menu item; Bluesky preferences gains one MbContentLink. The
app-password forms left `login-bluesky.html` and `connection-bluesky.html`,
removing their findings. No shared design widget changed.

Reply-guy controls (2026-11-21, spec/reply-guy-controls.md): reviewed the
regenerated inventory: 2087 scanned files, 710 candidate files, no files added
or removed. The "you don't follow" chip is MbBadge with a local dashed border
(status card, notifications, quotes list); the warnings before replying to or
quoting someone who doesn't follow you reuse MbNotice beside the
translated-post notice (status card, thread, photo view, quote dialog). The
virtual content warning's Show control is MbButton in the status card,
notifications and quotes list; Settings → Wellness gains one native checkbox
row in the page's existing pattern. No shared design widget changed.

Reply-guy thread folding (2026-11-21): reviewed the refreshed inventory after
the fold control was added. The thread's new Show button uses MbButton; the
other changes are source line shifts in search and compose. The candidate file
set remains at 710, so 11-reconciliation.json needs no file changes.

Footer and feedback copy (2026-11-21): reviewed the refreshed inventory after
removing the footer locale separator and adding the feedback audience label.
The dialog still uses its existing MbDialog, MbField, MbControl, MbCheckbox,
MbDisclosure and MbButton controls. The footer keeps native links and buttons;
the inventory changes are source line shifts. The candidate file set remains
at 710, so 11-reconciliation.json needs no file changes.

Reply-guy controls, part 2 (2026-11-21): reviewed the regenerated inventory:
2091 scanned files (one new non-UI service, conversation-origins.ts), 710
candidate files, no findings added or removed. The status card and thread only
moved line numbers: guarding now follows the conversation's root (the reader's
own untagged post) instead of "anywhere below my post", and the pile-on fold
row added earlier in the day keeps its MbButton. No shared design widget changed.

Connection meter, low-bandwidth Sprint 1 (2026-11-21): reviewed the regenerated
inventory: 711 candidate files. One new candidate,
observability/connection/connection-page.html, the `/connection` diagnostics
page. It uses MbPageHeader, MbSection, MbStatGrid, MbButton and
MbToolbar/MbToolbarButton; its nativeButtons findings are those mbButton and
mbToolbarButton hosts. Added to 11-reconciliation.json as adopted scope. The new
header chip (shell/connection-chip, an inline-template link) and the shell's
one-line header change only shift line numbers. No shared design widget changed.

Low-bandwidth Sprints 2–3 (2026-11-21): reviewed the regenerated inventory:
2107 scanned files, 712 candidate files. New candidate
shell/offline-banner/offline-banner.ts (the calm offline banner that replaces
the whale when the reader's own connection is down) uses MbButton for Try now
and Details; added to 11-reconciliation.json as adopted scope. Changed
findings: status-card.html gains one shared MbButton (link, small) for "Show
pictures held back", used in the media and link-card branches;
blue-controls.html gains one native `select` for the data-saver choice beside
the existing images checkbox, matching that row's other selects;
fault-injection.html (developer page) gains an MbToolbar of network profiles.
The Observability connection card, the More-menu speed suffix and the header
chip have no controls. No shared design widget changed.

Low-bandwidth Sprints 4–5 (2026-11-21): reviewed the regenerated inventory:
2113 scanned files, 713 candidate files. New candidate
publishing/outbox/outbox-page.ts (posts written offline) uses MbPageHeader,
MbNotice and MbButton; added to 11-reconciliation.json as adopted scope.
Changed findings: connection-page.html gains the Offline copy section's two
MbButtons (Keep an offline copy, Remove offline copy); offline-banner.ts gains an
MbButton link (Review, for held Outbox posts); update-overlay.ts gains an OK
button for the new "Not saved for offline use" state, using the overlay's
existing legacy `btn` class like its two neighbours (the file stays in the
backlog for MbButton adoption as a whole). The Drafts page's new Outbox line is
a plain content link. No shared design widget changed.

Low-bandwidth Sprints 6–7 (2026-11-21): reviewed the regenerated inventory:
2121 scanned files, 717 candidate files. Four new candidates, the Lite (/m/)
files: lite-feed.ts, lite-pages.ts and lite-media.ts use the shared StatusCard,
MbButton and MbNotice (adopted scope); lite-shell.ts uses MbButton and the
shared connection chip, with a native details/summary More menu matching the
main shell's (partial adoption, follows the main shell). Changed findings:
offline-banner.ts gains the switch-to-Lite offer's two MbButtons;
connection-page.html gains an "Open Lite" MbButton link. No shared design
widget changed.

Lite feedback fixes (2026-11-21): reviewed the regenerated inventory: 718
candidate files. New candidate lite/lite-status.ts (the shared Lite status line,
MbButton link for Try again; adopted scope). lite-shell.ts gains a Refresh
MbButton (outline, small). lite-feed.ts and lite-pages.ts lose their per-page
MbNotice failure blocks to the shared status line. connection-page.html's three
header links become a plain list of links instead of MbButton link variants, so
they no longer read as one run-on link. No shared design widget changed.

Lite nav and Write (2026-11-21): reviewed the regenerated inventory: 718
candidate files. lite-shell.ts drops its details/summary More menu: every
destination is now a plain link labelled with the full app's short names, so
its reconciliation entry moves to adopted scope. Lite Write is the full app's
WritePage (no new controls); the deleted lite-compose.ts had no controls. No
shared design widget changed.

Lite load control and saved-first reading (2026-11-21, spec/lite-next-hour.md):
reviewed the regenerated inventory: 720 candidate files. New candidates:
lite/lite-bar.ts (the load-control bar: native selects and checkboxes in one
compact row, partial adoption pending a compact MbControl/MbCheckbox density)
and lite/lite-new-pill.ts (one MbButton). Changed findings: status-card.html
gains four MbButton Play buttons that stand in for video/YouTube/external
players when Lite's bar turns previews off, plus initials spans for avatars (not
controls); outbox-page.ts and settings-writing.html each gain one native select
for "When the connection comes back", matching their neighbouring selects. No
shared design widget changed.

I18n dictionary reactivity (2026-11-24): reviewed the regenerated inventory: 730
candidate files, no added/removed candidates and no changed control findings. Four
source offsets moved as label computations adopted translatedComputed. Control
semantics, composition and existing dispositions remain the same.

Six-locale expansion and Arabic direction (2026-11-24): reviewed the regenerated
inventory: 730 candidate files, no added/removed candidates and no changed control
findings. Three source offsets moved in StatusCard, Compose and Write. Shared
Checkbox/Field hints now isolate fallback text direction; no controls or
dispositions changed. Focused widget tests and narrow Arabic browser checks passed.

Shell CSS budget cleanup (2026-11-24): reviewed the regenerated inventory; all
730 candidates and control findings are unchanged, with CSS source offsets only.
Mobile dropdowns inherit their existing logical anchor and link padding instead
of repeating declarations. The optimized stylesheet is 9,958 bytes (10,000-byte
budget); no dispositions changed.

Own replies, reposts and report-gate evidence (2026-11-24): reviewed the regenerated
inventory: 730 candidate files, no added/removed candidates and no changed control
findings; source offsets only, plus two scanned files without controls. StatusCard
nests itself for a reply just written, and the report gate adds text and links, so
no new controls and no disposition changes.

Watch action rows (2026-11-24): reviewed the regenerated inventory: 731 candidate
files, one added (watch-actions.ts, native buttons in five candidate presentations
for the owner to choose from). The panel's small Buttons and the header's Back,
Queue and Next Buttons moved into it or became link Buttons and the shared
ReadingBack. Other changes are source offsets.

Watch action row chosen (2026-11-24): the four other candidates are deleted.
watch-actions.ts keeps only shared Post actions; the creator's Follow pill became a
profile link in the same row, and playback Help sits at its end.

Tag actions and party chat font (2026-11-24): reviewed the regenerated inventory:
731 candidate files unchanged. TagActions' six legacy pills became words with
hairline dividers plus a Forum link; its bundle picker keeps its pill and stays in
the backlog. Party chat's compact view uses the app font instead of monospace.

Action rows (2026-11-24): reviewed the regenerated inventory: 736 candidate files.
Added: admin-shell.html (shared Navigation) and the Add box, Item actions, Item list
and Rail page implementations, which the scanner now recognizes. Removed:
watch-actions.ts (now Item actions) and radio-icon.ts (now Icon; never a candidate).
Videos, its subscriptions panel, the watch queue, video search, watch parties, Radio's
list pages and admin accounts lose pills, raw inputs and legacy tabs. See
[20-drift-review.md](20-drift-review.md).

Row upgrades (2026-11-25): reviewed the regenerated inventory. Write's header, Search's
bar, RSS's rail and filters, collections and the profile slide show move from legacy
pills and segments to Toolbar and quieter Button weights. The slide show returns to
adopted; collections move from backlog to partial.

Public podcast pages (2026-11-25): reviewed the regenerated inventory. New candidates are
the podcast hub, kit and questions components, which use Button and Content link over the
public-page layout. StatusCard lost three audio buttons that no screen showed any more.

Font weight ceiling and German podcast pages (2026-11-25): reviewed the regenerated
inventory. Source offsets only; no candidate added or removed.

### 2026-11-25: Mastodon content-warning guide

Reviewed all 18 translated templates and the regenerated inventory: 739 candidate
files remain. The server helper uses shared Field/Control and Button; it only
constructs an HTTPS Appearance-preferences link, with a visible destination and
local validation. The website answer stays ahead of the optional Mawkingbird
controls regardless of session. No new shared widget. A page-scoped rule wraps
long URLs on mobile. Login changes have no control inventory impact.

Public app-entry follow-up: reviewed the 289 header destination changes across
focused tools and language indexes. Existing Button controls now lead to login,
not account settings or an implicit Anonymous session; task links retain their
return path. Login chooser/Bluesky predicate changes do not add controls. The
network doors preserve a validated next destination. Public tool workbenches and
explicit Anonymous browsing remain available. Inventory differences outside CW
are source offsets only; no new shared widgets or candidate files.

Post-login continuation: the signed-in landing page now offers its original app
destination explicitly using the existing Button. Header sign-in returns to the
same translated task page, not Home. Reviewed the additional signed-in Buttons
and their source offsets in the inventory; no new widget implementations.

### 2026-11-25: one way into the app, and the Mastodon connector

Reviewed the regenerated inventory: one candidate added (`open-app.ts`), none removed, 314
changed. The 309 tool and index templates lose their own header Button (and the signed-in
"Open the app" one) to `app-open-app`, which renders the same shared outline Button and
decides its address. Changed otherwise: the first-run modal gains one text button (existing
`first-run-back` style), the Mastodon sign-in page a shared Notice with a link Button, the
Mastodon connection page a leading Button link with the token form inside the shared
Disclosure, and Unavailable moves from a hand-styled link to two shared Buttons. No new widget.

Screen share mode (same day): one candidate added, `screen-share-badge.ts`, holding the header badge (a pill button styled locally, like the connection chip beside it) and the private-page cover (the existing `btn btn-outline`). The status card gains a one-line stub, the shell menu one row, Settings, Content one shared Checkbox. No new widget.

### 2026-11-25: two Latvian starter kits

Reviewed the inventory after adding approved Latvian computing and arts/culture
pages, their shared page/control copy and a Latvian communities hub. Source files
increase from 2199 to 2201; all 741 candidate files and control findings are unchanged.
The only finding offset moves by one line in focused-apps/language-versions.ts
after adding the Latvian endonym. Existing shared Feed Builder controls are reused;
there are no new widgets or control dispositions.

### 2026-11-25: Greek, Hungarian and Lithuanian computing kits

Reviewed the inventory after adding three native topic editions and communities
hubs. Source files remain 2201 and candidate files remain 741. The sole inventory
change from the preceding snapshot moves the shared-control finding in
focused-apps/language-versions.ts from line 64 to 67 for the three endonyms.
Existing Feed Builder widgets are reused; no new control dispositions.

### 2026-11-26: Explore mode, Sprints 1–2 (feed checkup)

Reviewed the regenerated inventory: no candidates added or removed, two changed.
`feed-doctor-page.html` gains three link actions (Browse starter kits, Find people,
Find hashtags, into Explore's tabs) styled like the page's existing actions
(`btn btn-outline`), so `legacyPills` goes from 7 to 10. The heading gains an optional
one-line lede. The page stays in the backlog disposition it already has (adopt
MbButton for its actions as one change, not piecemeal). `search.ts` only shifts one
`selects` offset (1186 to 1190) for the Explore → People default. The Explore mode's
tabs are data in `mode-nav.ts`, rendered by the existing shell nav. No new widget.

### 2026-11-26: Explore mode, Sprints 3–4 (Tags, People, Kits, drafts rail)

Reviewed the regenerated inventory: one candidate added, `explore-tags.html`
(adopted scope: shared Page Header, Item List rows with a compact Button to follow, then
the Feeds hub's `Lists` sections embedded unchanged). Two changed, each by shared content
links only: `bundled-starter-kits.html` (`shared` 1 to 3, Communities and Starter
collections) and `find-friends.html` (`shared` 1 to 2, Open Explore). The new
`explore-people.ts` and `drafts-rail-card.ts` reuse Find Friends' rows and the Rail Card
with plain links, and the left rail, Feeds tag section and feed analytics gain one plain
link each. No new widget.

### 2026-11-26: Even more, and a locked … menu (Explore Sprint 5)

Reviewed the regenerated inventory: one candidate added, `shell/even-more/even-more.ts`
(adopted scope: shared Dialog, small outline Buttons for screen share, onboarding and
Observability, plain links for its data-driven sections). One changed: `shell.html`
`nativeButtons` 12 to 11, as Onboarding and Screen share leave the … menu and one
"Even more…" menu button replaces the Observability link. No new widget.

### 2026-11-26: Eight approved Feed Builder topics

Reviewed the regenerated inventory: scanned files 2208 to 2216, accounting for
eight native topic-copy modules. All 743 candidate files and their control findings
are unchanged. Fifteen approved English/German pages reuse the existing topic page
and hub widgets; the Music category now has content. No new controls or dispositions.

### 2026-11-26: Explore feedback (tabs, kits clean-up, /follow/ retired)

Reviewed the regenerated inventory: one candidate added, `explore-people.ts` (adopted
scope: shared Tabs over the existing Search, Server suggestions and Directory). Two
removed with the retired /follow/ pages, `follow-hub.html` and `follow-kit.html`, and
their dispositions deleted. Changed: `explore-tags.html` (`shared` 4 to 9) now uses shared
Tabs, Yours | Similar | Featured | More, around the same Item List rows and embedded
Feeds sections; `bundled-starter-kits.html` (`shared` 3 to 2) drops the Starter
collections link. Tag and kit pages gain the existing Back (`app-reading-back`). No new
widget.

### 2026-11-26: Explore → Tags, More as its own strip; friends' featured hashtags

Reviewed the regenerated inventory: one candidate added, `friends-featured.ts` (adopted
scope: Item List rows with compact follow Buttons and an outline "check more" Button).
One changed: `explore-tags.html` (`shared` 9 to 13) gains More's own shared Tabs, Tag
bundles | Featured | Tag relay, and the top-level Featured tab becomes Trending. No new
widget.

### 2026-11-26: Inbox views

Reviewed the regenerated inventory: one candidate changed, `notifications.html`
(`shared` 6 to 8, `nativeButtons` 23 to 19). The Notifications / New accounts switch and
the digest expand toggles are gone; a shared Navigation tab strip (Conversations | Stats |
Who | Stream, routed by `?tab=`) sits above the existing filters. Stats and Who reuse
the existing avatar image and row styles. No new widget.

### 2026-11-26: screen-share clean-up

Reviewed the regenerated inventory: one candidate changed, `even-more.ts` (`shared` 4 to
1): the Tools row's outline Buttons became a plain list like the other sections, with
the two actions as link-styled buttons. The other edits in this pass (Explore order,
Tags opening on Trending, the RSS and Blog Shelf headings and link, Video Subscriptions
without the fediverse merge, Radio copy, Blog copy, Stats padding) reuse existing controls
and leave the inventory's counts unchanged. No new widget.

### 2026-11-26: Native exports and deferred transport

Reviewed the inventory: 743 candidate files remain. Export and Native transport helpers add three source
files and move source offsets; the existing dialogs preserve their controls.
No new widget or changed disposition. Native export paths use the OS save dialog.

### 2026-11-26: Native picture uploads and PeerTube fallback

Reviewed the regenerated inventory: scanned source files increase 2215 to 2216
for the lazily loaded upload helper. All 743 candidate files and dispositions
remain unchanged. PeerTube reuses Watch's existing external link fallback;
no controls or shared widgets were added.

### 2026-11-26: Firefox extension panel, link search fallback, /rss/add

Reviewed the regenerated inventory: scanned source files 2216 to 2221, candidates
743 to 744. One candidate is added, adopted scope: `shell/page-panel/page-panel.html`
(MbButton Write/Continue/Discard, compact Compose, StatusCard, embedded
LinkTimeline). `feeds/link-timeline/link-timeline.html` gains a muted search note
and an outline MbButton link to search the site's name in its empty and
not-trending MbContentState; its disposition is updated. The RSS page's add-feed
dialog gains a `prefill` input only. No shared widget changed; other entries move
by line offset only.

### 2026-11-26: Panel Watch links (Firefox extension sprint 4)

Reviewed the regenerated inventory: 2221 files scanned and 744 candidates, both
unchanged. `shell/page-panel/page-panel.html` gains two anchor MbButtons that open
Watch in a new tab on YouTube pages (primary with replies, outline plain); its
disposition is updated. No shared widget changed.

### 2026-11-26: Share dialog, site search second

Reviewed the regenerated inventory: candidates 744 to 745. One candidate is
added, adopted scope: `shell/app-install/share-target.ts` (an MbDialog around
the full Compose; it used to render nothing and redirect). The link timeline's
outline MbButton "Search posts mentioning <site>" now also follows a list of
results; its disposition already covers it. No shared widget changed.

### 2026-11-26: Firefox extension bridge in RSS (sprint 6)

Reviewed the regenerated inventory: scanned files 2221 to 2222 (the new
`platform/extension/extension-bridge.ts`, no controls). `reading/rss/add-feed-dialog/add-feed-dialog.html`
and `settings/rss/settings-rss.html` each gain one small solid MbButton, "Let
Mawkingbird for Firefox read <site>", beside their error line. Both stay backlog
for their older buttons; the new control is the shared widget. No shared widget
changed.

### 2026-11-27: Firefox extension sprints 7–8 (reading, YouTube)

Reviewed the regenerated inventory: scanned files 2224 to 2225, candidates 745
to 746. One candidate is added, adopted scope:
`reading/videos/youtube-extension-access.ts` (a note with one small MbButton),
placed at the top of Videos, Video search, channel pages and Watch's panel.
Existing candidates: `reading/read/reader-core/reader-core.html` and
`reading/rss/rss-page.html` gain small MbButtons "Let Mawkingbird for Firefox
read <site>" (and "…any public site" as outline) beside their failure notes;
`reading/friend-feeds-dialog/friend-feeds-dialog.html` gains one legacy `.btn`
matching its neighbours; `settings/app/settings-app.ts` gains an MbSettingsRow
shown only when the extension is present. Backlog files stay backlog; adopted
ones keep their scope. No shared widget changed.

### 2026-11-27: YouTube and Fedi Video apps, post analytics first

Reviewed the regenerated inventory: 2,225 files scanned, 746 candidates, no
candidate added or removed. `posts/post-analytics/post-analytics.html` puts the
stat tiles first. Its links to the post and the method are now link-variant
MbButtons in one row, with a new Copy link MbButton beside them, and the post
card follows under "The post". `reading/video-player/video-player.html` puts
speed, length and description on one line, and the speed select keeps its
label for screen readers. `reading/watch/party-conversation.html` gains a
muted note under the chat box. The YouTubers card moves from the right rail to
the left rail and the Videos page's own panel. The shell's … menu loses its
Videos and Watch parties rows. The rest are line shifts. No shared widget
changed.

### 2026-11-27: Video search sides, Bookmarks tabs, Tools dialog

Reviewed the regenerated inventory: scanned files 2225 to 2226, candidates 746
to 747. One candidate is added, adopted scope: `shell/tools-menu/tools-menu.ts`
(an MbDialog of tool-page links, like Even more). `reading/bookmarks/bookmarks.html`
swaps its provider MbToolbar for MbTabs, so it matches the view strip beneath
it; it stays backlog for its older buttons. `reading/videos/video-search-page.ts`
has two Add boxes and link-variant MbButtons to switch sides. `shell/shell.html`
gains a Tools… menu button styled like Even more. No shared widget changed.

### 2026-11-27: Bookmarks view strips

Reviewed the regenerated inventory: 2,226 files scanned, 747 candidates, none
added or removed. `reading/bookmarks/bookmarks.html` replaces its two legacy
`.tabs` strips (Native views; Raindrop folders) with MbTabs, the same widget as
the section switcher above them. It stays backlog for its older `.btn`
buttons. No shared widget changed.

### 2026-11-27: Sidebar panel follows pages in place

Reviewed the regenerated inventory: 2225 files, 746 candidates, both unchanged.
`shell/page-panel/page-panel.html` gains a plain page header, Write a post, and
for tabs with no web page an MbAddBox with MbField/MbControl and an outline
MbButton for Search (the same pattern as Video search). Its disposition is
updated. `shell/app-install/share-target.ts` is unchanged in markup (Close now
discards). No shared widget changed.
`feeds/link-timeline/link-timeline.html` (same day): the title gains a muted
"| Trending" or "| Search" source; the long not-trending sentence and the search
note become two short muted lines; the "open the link" line is hidden when the
page is beside it (sidebar). The panel's composer gains an outline small MbButton
Cancel. Dispositions unchanged.

### 2026-11-27: Extension version handshake

Reviewed the regenerated inventory: 747 candidates, no new file or control.
`shell/page-panel/page-panel.html` gains a status paragraph (add-on too old);
`settings/app/settings-app.ts` gains version and outdated notes in its existing
row. Line offsets move; dispositions unchanged.

### 2026-11-27: Post ••• menu reshuffle

Reviewed the regenerated inventory: 748 candidates. `tag-mute-menu.ts` is renamed
`post-filter-menu.ts` (one "Build filter for post…" row replacing Mute tags… and
Filter this post…; partial adoption as before). New `filter-mode-switch.ts` is a
compact Toolbar of pressed ToolbarButtons (Simple | Advanced), adopted; it appears
in `tag-filter-dialog.ts` and `filter-post-dialog.html`. In `status-card.html`,
Hide for 30 days moves into the More tools dialog as an MbMenuItem, Download media
and Post analytics move into the ••• menus, and the plain menu buttons inherit the
menu font. `post-analytics.html` gains a native definition list of post details. The open-original links are left out for a signed-in reader's own server, and Turn off
notifications on Misskey posts; line offsets only.
Dispositions otherwise unchanged.

### 2026-11-28: Shared language pickers

Reviewed the inventory diff: one new candidate, the shared Language Picker; no
removed candidates. The scanner now recognizes `mb-language-picker`. Kits,
Communities, interface locale, translated public pages, search/directory, posting,
collection metadata, account discovery and translation-source choices reuse it.
The feed multi-select retains its selection rules and uses the shared Popover.
Removed the orphaned pack-picker CSS. Special choices stay pinned, endonyms sort
with explicit English collation for stable server/browser ordering, and search
accepts native names, English names and codes. The two Bahasa names stay adjacent.
The regular and compact triggers share popup geometry, keyboard behavior and
focus return. Language links remain present in the prerendered document.
Evidence: language-picker stories/spec/browser checks and migrated caller specs;
existing test scenarios are retained with the new controls.

Visual verification also corrected shared Popover RTL positioning: clear the
browser's default inset before applying the measured left/top. Explicit curated
endonyms take precedence over Intl fallback names. The Storybook webpack config
retains Angular's source-map plugin without installing a second emitter.

### 2026-11-28: New-account setup recovery

Reviewed the inventory diff: setup-twitter.ts adds one shared Radio Group candidate.
Introduction and completion pages reuse shared Button links to the published post.
Other changes are source offsets; existing dispositions remain unchanged.

### 2026-11-29: Footer language trigger and Apps label

The footer's compact Language Picker restores the original muted 12px regular
text, transparent background, faint border and small insets, including on hover.
Regular form triggers and shared popup behavior are unchanged. The footer story
now places it beside links and verifies its typography, height and hover surface.
The primary-nav switcher reuses the existing translated Apps menu label; RSS
retains its own menu row. Inventory review: 750 candidates unchanged, mode-switch
source offsets only; the scanned-file count reflects three additional source files.

### 2026-11-29: Post language diagnostics

Reviewed the regenerated inventory: 750 candidates unchanged; one additional
source file supplies metadata rows. Post analytics reuses its native definition
list for claimed/detected language, candidates, detection flags, script clues,
known-language match and translation source/target. Last successful translation
pairs appear when available in this session. Labels and values only; no new
controls or explanatory panels. Existing adoption dispositions are unchanged.

### Writing workspace toolbars (2026-11-29)

The editor in `write-page.html` now uses shared Toolbar/ToolbarButton controls
for media, poll, content warning, sensitive media, code images and emoji; AI
helpers share a separate toolbar. Permissions and draft actions use the same
flat controls. Versions and preview use compact Button; Publish is the single
filled, rounded action. Scheduling and language remain native fields on separate
rows. Attachment selection is now a keyboard-accessible button. Toolbar arrows
skip disabled attachment/code actions while a poll is open. The obsolete local
write-tool and visibility-picker styles were removed. Workspace panes and dialogs
remain partial adoption. No controls or capabilities were removed.

Validation: writing-page subset, scoped ESLint, static checks, inventory check,
and rendered fixture review at desktop and narrow widths. Full builds and browser
suites remain for Actions.

### Lite search and Settings · 2026-11-29

Lite Search adds two labelled native selects for original language and loaded
results. The Settings gear uses a shared Button link. The lazy Settings page
reuses the language pickers and Lite bar. Both settings screens now share
the same four pseudonymity checkboxes and save-failure feedback.

Both onboarding flows and Lite Settings use the same three-option Radio Group
for unfamiliar posts. Lite Home uses the existing feed language picker.

The Lite header links the active identity to a text-only account chooser.
Each saved account has one Button labelled with its identity and network.

The post card loads the report dialog on demand. If loading fails, an alert
and a shared Close button let the reader return to the post.

### Lite profiles, Inbox and Chat · 2026-11-29

Profile relationship actions and confirmations use shared Buttons. Inbox keeps
follow-request success and retry feedback on the affected row. Chat uses a
labelled recipient field and the shared Composer with direct visibility.
The lightbox and quotes dialog load on demand. Their error states use the same
Close button as the report dialog.

### Bluesky-first Lite on a phone · 2026-11-29

The Lite account chooser identifies a Bluesky session by its handle. Profiles use the existing follow and moderation Buttons. Bluesky Chat uses a labelled recipient field, a private message textarea and shared Buttons. On a conversation deep link, the recipient list loads before the editor opens. Post tools and composer dialogs load when opened and retain a Close action on failure.

### Mastodon 5 media and discovery

Collection search uses the existing type toolbar. Collection topics and cover art use labelled inputs. Polls reuse the existing option and duration controls.

### Radio and Bluesky (2026-12-02)

Reviewed inventory refresh. A new non-UI source file (`reading/radio/radio-post-loader.ts`) takes filesScanned from 2267 to 2268; candidate files stay at 761. No controls changed and no reconciliation entries are needed.

### Radio: Find singles on Bluesky (2026-12-02)

Reviewed inventory refresh. Find singles gains a Bluesky tab: Field/Control selects for where to look and for a saved feed or list, plus Field/Control inputs for a handle and a hashtag (find-singles-page.html, 30 to 40 candidates, all design components). The native-only Checkbox is not shown on that tab. Other changes are line shifts.

### Radio: playlist threads and Studio on Bluesky (2026-12-03)

Reviewed inventory refresh. Share gains a Field/Control select for the network a playlist thread goes to; the visibility select shows only for Mastodon (share-page.html, 17 to 20 candidates). Studio shows a Connect Mastodon link Button inside its Content State for a Bluesky sign-in (studio-page.html, 16 to 18). A new non-UI file (`reading/radio/radio-accounts.ts`) takes filesScanned from 2268 to 2269.

### Bluesky sign-in recovery (2026-12-03)

Reviewed inventory refresh. Settings → Connections → Bluesky gains a Sign in again Button beside Unlink for an OAuth link, plus two Notices: one when the saved sign-in stopped working, one when Bluesky's page could not be opened (connection-bluesky.html, 12 to 15 shared, 4 to 5 native buttons, all design components). Home and the offline banner have line shifts only. The existing reconciliation entry covers the file.

### Twitter importer privacy notice (2026-12-04)

The matching notice above the archive picker shifts the existing controls down three lines in `unbird-drop.html`. Their classifications stay the same.

## Post action dialog, 2026-12-05

StatusCard uses the grouped Tools dialog pattern for its ellipsis. The shared MbPostMenu dropdown remains available. The previous three StatusCard dropdown templates and styles are preserved in revision 7101f088acfcfb71e04074f9c23c0403af00db03.

## Watch conversation, 2026-12-05

Watch opens the existing Bluesky reply composer in MbDialog and reserves the shell navigation space for the video and scrolling conversation.

## Notifications, Chat and collections, 2026-12-06

Languages adds a checkbox for external translation of private messages. Collections links to curator search, and profiles link directly to RSS. Notifications uses the existing post action for Undo star and Undo like.

## Server name in handles, 2026-12-19

Reviewed inventory refresh. Handles in the account menu, account picker, profile and settings now include the server, and Public profile and Account settings gain a plain-text Server row. Line shifts only; no controls changed.
