# Component contracts

Approved widgets are being adopted in production batches. See [sprint status](SPRINTS.md) and the per-batch audits for actual consumers; catalogue availability alone does not mean app adoption.

| Component                         | Owns                                                                                  | Consumer owns                                               | Preview             |
| --------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------- |
| `mb-checkbox`                     | Native checkbox, label column, description/error IDs, focus, hint/status placement    | Translated strings, checked/form value, saving and rollback | Forms/Checkbox      |
| `mb-settings-row`                 | Group-heading column and stacking below 500px container width                         | Heading and child controls, page placement                  | Layout/Settings row |
| `button[mbButton]`, `a[mbButton]` | Four weights (solid, outline, compact, link), regular/small, focus/disabled treatment | Native type, action, disabled state, accessible name        | Actions/Button      |

Use `(checkedChange)` with `[checked]`, or Angular forms, not both on one checkbox.
The component supports `ControlValueAccessor`; form disable/reset/touch propagate
to the native input. `label` is required. Errors and hints describe the input;
status is a separate live region, not part of its name. Indeterminate is a native
visual state. Linked descriptions/rich content are not yet supported.

For confirmed-membership controls without Angular forms, a caller may restore
its authoritative value through `writeValue` during `checkedChange`, then update
`checked` after a successful request. Writes restore the native input even when
rejected synchronously; they do not emit a second change. Keep pending guards and
errors with the consumer, as in ListDialog. Do not combine this pattern with a
separate form value owner.

Buttons require an explicit `type` at usage sites. Navigation uses native links;
`a[mbButton]` shares the same solid/outline action appearance with href/routerLink,
without adding a button role or disabled behavior. Use a real button for disabled
commands. Ordinary prose links use MbContentLink. There is no arbitrary internal
style API. Pages may control available width and external spacing.

Buttons use the selected accent through contrast-safe `--ds-action-*` tokens in
both themes. `tone="danger"` identifies a destructive action. Solid, outline,
hover, selected, disabled and link states share one stylesheet, imported by the
app's global styles. The legacy `.btn`, `.btn-outline`, `.btn-sm`/`.btn-small`
classes are compatibility aliases for that same implementation, including file
input labels; new actions use MbButton. Do not add page-specific button colors,
padding, typography or radii. Pages own width, placement and external spacing.

### Button weights

A pill is the loudest thing on a screen. Most clickable things are not the
primary action, and a screen of pills reads as a chiclet keyboard. Choose the
quietest weight that still reads as clickable:

| Weight    | Looks like                                                      | Use for                                                                                 |
| --------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `solid`   | Filled pill                                                     | The one primary action in a region (Post, Save, Scan)                                   |
| `outline` | Outlined pill                                                   | Other standalone actions beside it                                                      |
| `compact` | Small, square-cornered, no box until hover or pressed           | Actions in dense places: rows, rails, card footers, result and sort bars                |
| `link`    | A word in the accent colour, underlined on hover; no box at all | A word that acts or navigates in running text or a data row ("Clear filters", "← Back") |

```html
<button
  mbButton
  variant="compact"
  type="button"
  [attr.aria-pressed]="sort() === 'recent'"
>
  Recent
</button>
<button mbButton variant="compact" tone="danger" type="button">Stop</button>
<button mbButton variant="link" type="button" (click)="clear()">
  Clear filters
</button>
<a mbButton variant="link" routerLink="/forum">← Back to discussions</a>
```

`compact` and `link` work on buttons and links alike, and take `tone="danger"`,
`aria-pressed` (compact shows a tinted surface and an underline bar; a danger
compact shows a border on hover, since a tint would drop the text below 7:1; link
stays underlined) and `disabled`. Neither uses `shape`; `size` does not change
compact. Compact keeps a 44px target on touch screens. Link stays the height of
its line, as inline links do (WCAG 2.5.8's inline exception), so do not use it
as the only control in a row on touch layouts: use compact there.

A row of several buttons has its own rules: how many pills a place may hold, and
what to upgrade the row to when it needs more. See [Action rows](action-rows.md).

Data is not an action. A list of values someone can choose from (facets, people,
trends) is a list of rows or links, not a grid of buttons of any weight. See
Forum's rails and **Navigation / Links and tabs**. Stories: **Actions / Button /
Weights**, **Compact** and **Link**.

Use RadioGroup for mutually exclusive form choices, Toolbar for button-only
roving-focus groups, and PostAction for compact mixed actions. Keep their native
interaction semantics; making every control a pill is not the goal. Selected
compact actions use the same readable accent text token. See **Actions / Button /
Consistency** for shared/legacy states, all accents, narrow layouts and keyboard
interaction. The review stories use fixture strings and never persist preferences.

### Weight

Nothing is heavier than 700. Arial has no face above bold, so at 800 Windows draws
Arial Black: another typeface, wider, with rough edges at small sizes. 600 and 700
look the same there, so do not rely on the difference between them; use size, color
or a marker as well. `rules/font-weight.test.mjs` enforces the ceiling.

## Optional help

Use `MbHelp` (`mb-help`) for secondary explanations. It shows a circled question
mark with a 32px target (44px on touch devices) and opens the shared nonmodal popover on click, touch,
Enter or Space. Escape restores focus; clicking outside dismisses it. The
surface stays inside the viewport, supports long text, and uses theme tokens.
Supply a translated, specific accessible `label` such as “About YouTube
playback”, and project translated text or paragraphs. Keep essential labels,
errors, progress, and information needed before an action visible.

```html
<mb-help [label]="'videoPlayer.help' | transloco">
  <p>{{ 'videoPlayer.positionUnavailable' | transloco }}</p>
</mb-help>
```

Preview: **Feedback / Help**. Help controls isolate clicks and playback keys
from parent cards; they do not open on hover or load external resources.

## Field and native control

Compact editors can set `hideLabel` on `mb-field` to keep the label available
to assistive technology without repeating a visible caption on every row.
Keep visible labels in guided forms and dialogs; the default is unchanged.

Import `MbField` and `MbControl`. Put exactly one native input/select/textarea
with `mbControl` inside `mb-field`. Keep the native `ngModel` or `formControl`,
type, autocomplete, min/max, rows, required and disabled semantics. The directive
owns ID, label association, hint/error descriptions and invalid presentation.
Do not replace those IDs/ARIA attributes at the call site. Pass an error string
when the page chooses to expose validation or a failed write.

```html
<mb-field
  [label]="'profile.name' | transloco"
  [hint]="'profile.nameHint' | transloco"
  [error]="nameError()"
>
  <input mbControl type="text" required [formControl]="displayName" />
</mb-field>
```

Example translation keys are illustrative. Reuse the actual page's keys during
migration. Required validation stays with Angular/native forms; the wrapper is
not a second value accessor. The `*` marker derives from the native directive's
required input. The page owns value validation, saving, rollback and outer width.
Use the dedicated checkbox/radio components for choice controls, not `mbControl`.

Field CSS is intentionally namespaced global CSS because Angular-scoped styles
cannot reach projected native controls. Every selector starts with `mb-field`;
it must not acquire generic `input`, `label` or `select` rules.

## Compact feed selects

Use `mb-field hideLabel density="compact"` with one native `select mbControl`
for feed-bar choices such as Home Default and Everything. This shared variant
preserves the existing small, transparent Everything control: content-sized
width, 13px text, compact padding, hover and visible keyboard focus. It removes
the native chevron with `appearance: none`; native selection and Tab order remain.
Optional icons are projected separately with `aria-hidden="true"`. Keep selects
outside button-only toolbars. Normal form fields keep their regular sizing.
My languages continues to use the shared compact PostAction trigger.

```html
<mb-field label="Time window" hideLabel density="compact">
  <span aria-hidden="true">📅</span>
  <select mbControl [(ngModel)]="window">
    <option value="all">Everything</option>
    <option value="today">Today</option>
  </select>
</mb-field>
```

## Radio group

Import `MbRadioGroup`. Provide `label` and `options` with unique, stable string
values, visible labels, optional hints and disabled flags. Use Angular forms,
or `[value]`/`(valueChange)`, not both. Reset selects no option. Group disable
uses native fieldset semantics; option disable remains available separately.
Touched state is set when focus leaves the group, not between options.

The component owns the legend, radio names/IDs, keyboard behavior through native
inputs, and hint/error associations. Pages provide translated strings and decide
when errors should become visible. Application rules and persistence remain
outside the design system. Rich linked descriptions remain an explicit gap;
do not insert interactive links into radio labels to work around it.

## Save feedback

Import `MbSaveFeedback`. Pass `state` (`idle`, `saving`, `saved`, `error`) and a
translated `message`. Ordinary progress uses a persistent polite status region;
errors use a separate alert. Idle clears both. Optional `errorId` lets a native
control reference an error. Avoid announcing the same error through both a field
and a second save-feedback instance.

There are no timers, requests, automatic rollback or hardcoded user-facing messages
in this component. The review demo's simulated request lives only in Storybook.
Keep one save policy per page when integrating these presentation primitives.

## Toolbar

For stacked, dense app controls use `density="compact"`: 28px minimum desktop
buttons with 3px vertical / 4px horizontal padding, and a 35px single-line row.
Use `embedded` when the parent row already supplies padding and a separator.
Embedded toolbars add neither, preventing nested spacing from inflating the stack.
The parent owns row layout; do not override shared button internals. Regular
standalone toolbars retain their existing spacing. Both densities retain 44px
minimum targets for coarse pointers and wrap when their labels need room.
See **Adoption / Sprint 3 toolbars / Stacked compact**, which composes actions,
presentation, filters and reader controls without gaps between the rows.

Import `MbToolbar` and `MbToolbarButton`. Use a named `mb-toolbar` for a cluster
of related actions (normally three or more), containing native buttons with
`mbToolbarButton`. Pass `[pressed]` only for toggles; provide translated visible
labels or `aria-label` for icon-only actions. Decorative icons use `aria-hidden`.
Bind `[disabled]` for unavailable actions. Caller owns actions, state and saving.

```html
<mb-toolbar label="Feed controls">
  <button mbToolbarButton [pressed]="boosts()" (click)="toggleBoosts()">
    Boosts
  </button>
  <button mbToolbarButton [pressed]="replies()" (click)="toggleReplies()">
    Replies
  </button>
  <button mbToolbarButton (click)="refresh()">Refresh</button>
</mb-toolbar>
```

This is a button-only toolbar. Do not insert links, selects or text inputs into
its roving focus sequence. Tab enters once; horizontal arrows wrap and skip
disabled buttons, Home/End reach the ends, and Space/Enter retain native activation.
RTL reverses horizontal arrows. Wrapped rows retain logical DOM order. With all
buttons disabled the toolbar has no Tab stop. Keep standalone `mbButton` actions
outside; `mb/no-pill-in-toolbar` enforces that distinction. Do not override button
padding, radius or state colors at call sites. Stories: **Actions / Toolbar**.

## Navigation and content tabs

Import `MbNavigation` and `MbNavLink` for `nav[mbNavigation]` and `a[mbNavLink]`.
Supply the navigation `label`, native `href` or `routerLink`, and `[current]` on
the active destination. `presentation="tabs"` changes appearance, retaining native
link semantics and ordinary Tab navigation. The default presentation is rows.

Import `MbTabs` and `MbTab` for actual local content panels. Provide a translated
group `label` and direct `ng-template mbTab` children with unique stable `value`
and translated `label`. Bind `selected`/`selectedChange` for controlled selection.
Arrow/Home/End move focus; Space/Enter activate. Disabled tabs are skipped. Missing
or disabled selection falls back to the first enabled tab without emitting a
user change. Panels remain mounted while hidden, preserving local form state;
callers own loading and expensive data work. Do not use panels to replace routes.
Stories: **Navigation / Links and tabs**.

## Page header and section

Import `MbPageHeader` and `MbSection`. Header accepts `title`, optional
`description`, and `level` (1 or 2), with projected actions. Choose the heading
level to fit the page. Section supplies an h2 and a labelled section with projected
content. Pages own outer width and placement. Stories: **Layout / Page structure**.

## Dialog

For a dialog opened after an asynchronous operation disables its trigger, pass
`[returnFocusTo]="triggerElement"` (an HTMLElement). Otherwise Dialog captures
the focused element on opening. Restoration still requires a connected target.

Import `MbDialog`, and mount it under `@if (open())`. Supply translated `title`
and `closeLabel`, optional `description`, and handle `dismissed` to remove it.
Dismissal reasons are `button`, `escape` or `backdrop`; none means confirmation.
Project ordinary content and mark each footer action with `mbDialogActions`.
Use native `type="button"` and caller-owned click handlers. Do not submit a
`method="dialog"` form or manipulate the internal native dialog directly.

`dialogRole="alertdialog"` preserves urgent confirmation semantics. `[showClose]="false"` is for flows whose footer already
provides all dismissal actions, such as the single-OK alert. Always retain an
accessible dismissal action. Prompt Enter handlers must prevent the default before
closing, so restoring focus cannot activate the opener with the same key.

`presentation="drawer"` uses the same modal contract in a full-height panel at
the inline start of the viewport. Its body scrolls independently, with a visible
close action, RTL placement and reduced-motion support. Callers own the breakpoint
and must unmount it when switching back to an inline navigation layout.
See **Overlays / Navigation drawer**.

`closeOnBackdrop` defaults to false. `busy` blocks the dialog's dismiss controls;
the caller also owns disabling projected actions. Native modal behavior supplies
background inertness and stacking. Focus enters at the Close button by default
(or a projected autofocus target); Tab wraps among visible, enabled controls.
Nested dialogs retain the scroll lock until the last one closes and return focus
to a connected opener. The fixed-size surface scrolls internally on small screens.
There are no entrance/exit animations. The component owns width, internal padding,
border, focus handling and scrolling. Do not apply the legacy `appFocusTrap` too.

Long dialog titles and the Close action wrap onto separate header rows when
necessary. The Close button does not shrink into a vertical stack of letters;
its appearance still belongs to MbButton, not the caller. Keep a safe dismissal
action above long consent disclosures rather than initially focusing acceptance.

## Popover and action menu

`MbPopover` takes a translated `label` and projects rich content. It is a click-open,
nonmodal dialog by default: normal Tab order, outside-click/Escape dismissal,
and a viewport-clamped surface. Opening focuses its first control or the panel.
Resize/page scroll closes the popup. Callers can use `openedChange` to observe
state; keep network/loading logic outside the surface. No hover behavior is implied.

`MbActionMenu` takes `label` and `actions` with unique IDs, translated labels,
optional `disabled` and `danger` flags. Handle `chosen` with the stable action ID.
The popup closes and returns focus before emitting so a follow-up dialog has a
valid opener. Arrow keys wrap through enabled commands, Home/End reach the ends,
and typeahead finds labels. Enter/Space activate; Escape returns to the trigger;
Tab closes and continues outside the menu. Use a real confirmation for destructive
actions. Links, submenu trees, checkbox/radio items and rich forms are not action
menu items; use the appropriate native controls or a separately reviewed contract.

## Post menu (Sprint 19 preview)

`MbPostMenu` (`mb-post-menu`) is a post's ••• overflow menu. It requires a
translated `label` (the trigger's accessible name) and `closeLabel`, and emits
`openedChange`. Its trigger is a compact PostAction, so it sits in
`mb-post-actions` like the other post tools. The panel is a nonmodal list-layout
Popover: tap-outside and Escape dismissal, top-layer stacking over neighbouring
cards, viewport clamping, and a height capped to the space beside the trigger so
the panel never covers it. A separator and a Close row always end the menu.
Clicks and non-Escape keys do not reach the parent card. Call `close()` from a
caller that must dismiss it programmatically.

Project rows with `button[mbMenuItem]` or `a[mbMenuItem]`. Links stay native
links. Rows are not `menuitem`s and do not rove; use ActionMenu for a pure
command list. A command row closes the menu (focus returns to •••) before the
caller's click handler runs, so a follow-up dialog has a valid opener. Rows with
`pressed` (toggles, `aria-pressed`), `expanded` (disclosures, `aria-expanded`
with a direction-aware marker) or `keepOpen` leave it open. Use
`tone="danger"` only for destructive or suppressing actions.

`mb-menu-group` groups related rows. An optional visible `label` names the
group. `layout="inline"` renders its rows as compact wrapping choices (for
example mute durations); `nested` indents and height-bounds a list revealed by an
`expanded` row. Point the expanding row's `aria-controls` at the group's `id`.
`mb-menu-separator` divides sections.

```html
<mb-post-menu
  [label]="moreLabel"
  [closeLabel]="'statusCard.closeMenu' | transloco"
>
  <button type="button" mbMenuItem [pressed]="liked" (click)="toggleLike()">
    …
  </button>
  <a mbMenuItem [href]="post.url" target="_blank" rel="noopener noreferrer"
    >…</a
  >
  <mb-menu-separator />
  <mb-menu-group [label]="muteFor" layout="inline">
    <button type="button" mbMenuItem (click)="mute(3600)">…</button>
  </mb-menu-group>
  <button type="button" mbMenuItem tone="danger" (click)="block()">…</button>
</mb-post-menu>
```

Preview: **Start here / Sprint 19 review**. Catalogue-only until StatusCard
integration is reviewed ([REVIEW-19](REVIEW-19.md)).

## Disclosure and notice

`MbDisclosure` wraps native details/summary with a translated `label`, projected
content and optional two-way `expanded` state. It retains native Enter/Space and
Tab behavior. Do not put interactive controls inside the summary label.

`MbNotice` accepts optional `title`, `tone` (`info` or `error`), and explicitly
chosen `announcement` (`off`, `status`, `alert`). Static information defaults to
off; a new asynchronous error may use alert. Project translated content/actions.
Do not announce the same error through multiple notices/fields. This is not a
toast scheduler and does not decide when to dismiss or retry a request.

All five families are previewed under **Start here / Sprint 4 review**, including
long-dialog and opt-in backdrop examples. Dialog and notice have real app consumers;
menu, popover and disclosure remain catalogue-only at the Sprint 13 checkpoint.
See [current integration counts](PROGRESS.md).

## Metadata and badges

`MbMetadata` is a wrapping, baseline-aligned layout for projected text, native
links and `<time datetime>` elements. Callers own URLs, router links, hover-card
behavior, localization and accurate dates. It does not truncate content or
sanitize supplied HTML. Keep projected children shrinkable; complex account
wrappers need their own measured layout before adoption. Isolate handles with
`dir="auto"` when mixing writing directions.

`a[mbContentLink]` keeps native link behavior and supplies an underlined text-token
style with visible keyboard focus. Use it for links in metadata/content-state
surfaces; preserve actual destinations and router-link bindings.

`MbBadge` is informational plain text with `tone="neutral"` (default) or
`"attention"`. No interactive role, automatic announcement, or verification
meaning is supplied. Use explicit text rather than color alone. Buttons, filters
and verification entitlements retain their own contracts.

## Content states and post actions

`MbContentState` requires `title`; optional `description` and
`kind="empty|loading|error"` provide presentation only. `announcement` defaults to
`off`; opt into `status` or `alert` for an actual transition requiring announcement.
Projected native buttons/links sit outside the live message. Callers own retry,
loading state, retained posts, translations and focus. Do not remove existing
content during pagination, or attach `aria-busy` to a region containing its own
live loading announcement. No spinner, timer, service or animation is included.

Use existing `MbToolbar density="compact" embedded` for related button-only post
actions. Icon-only buttons require a localized accessible name; decorative icons
must be hidden from accessibility APIs. Use `pressed` for toggles and native
`disabled` for unavailable commands. Native links and read-only counts must not
be converted to buttons to fit that toolbar. Sprint 5 previews this composition;
real mixed-action rows await a reviewed contract.

## Post actions

`MbPostActions` is a labeled, wrapping group for mixed links and buttons. Keep
frequent commands visible; add rows as needed instead of hiding commands, clipping
counts or removing commands to make a row fit. Use `button[mbPostAction]` with
`type="button"` for commands and `a[mbPostAction]` with a native href/routerLink
for navigation. Use `pressed` only on toggle buttons; links are never toggles.
The group preserves native Tab order and does not capture arrow keys. Use the
existing `MbToolbar` when a button-only roving-focus group is appropriate.

`narrowAlign="end"` is opt-in for right alignment at 480px and below; wider
layouts retain their normal start alignment.

`span[mbActionCount]` keeps a formatted count on one line with tabular numerals.
Supply `count`, localized `label` and `locale` for compact number formatting
(for example, 1.2M). Project the exact localized count text for assistive
technology; the numeric tooltip also preserves precision. Projection-only uses
remain supported. At viewport widths of 720px or less, count labels disappear;
`span[mbPostActionLabel]` visually hides other action labels while retaining their
accessible text. Icons, counts and all actions remain present.
`density="compact"` opts a post group into 36px minimum target widths and 1px
gaps at the same mobile breakpoint. Touch targets remain at least 44px tall;
the default group keeps 44px minimum touch widths. This deliberate horizontal
density tradeoff and 8px outer action-row insets allow ten small-count Mastodon
tools to fit 393px and 412px phones.
StatusCard reclaims the avatar gutter for its toolbar at that width. Small-count
rows can fit on one line; larger toolsets still wrap rather than shrink targets.
Its containing action moves intact to another row. Counts with their own account
list behavior remain separate buttons from Like/Boost toggles. Pass localized
labels and the active locale; use accessible names for icon-only actions.
A count with no action uses `span[mbPostAction]`: the same type, padding and
height as the controls, with no pointer or hover. Place every count directly
after its own icon so rows read the same on every network.

The shared toolbar button stylesheet provides visual states; post actions add
compact wrapping and retain 44px touch targets by default. No per-post sizing overrides are
needed. The preview includes 21 controls and millions-scale counts; adding more
commands requires extending the stress story, not a one-off fixed width. Menus
are appropriate for moderation/removal, not the default escape for normal tools.

### Navigation and identity

Application consumers import the individual modules under `design-system/identity/`
(for example, `rail-card` or `server-picker`). The `identity.ts` re-export is for
catalogue/spec composition, not root-app imports: separate leaf modules keep
optional rail/deck styling out of eager account/server controls. An ownership
check guards this boundary.

`design-system/identity/identity.ts` owns the existing rail/identity presentation.
These components attach to native elements and project existing children, not
provider services. **Adoption / Navigation and identity** renders the real rails,
profile stack, preview and follow controls with Mastodon, anonymous and Bluesky
fixtures. **Adoption / Server selection** renders the real picker and both
discovery flows with working, degraded and unavailable responses.

| Component               | Contract                                                                                                                                                                                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MbRailCard`            | `section[mbRailCard]` or `article[mbRailCard]`; existing 14px rail surface, `.card-title` slot, `overflow="visible"` for hover-card parents, `tone="accent"` for endorsements or `tone="subtle"` for server mode. Caller owns placement and domain content.               |
| `MbIdentityRow`         | `div[mbIdentityRow]`; suggestion avatar/name/handle slots and row appearance. Caller owns hover anchors, links, ranking and follow action.                                                                                                                                |
| `MbProfileStack`        | `section[mbProfileStack]`; native `.peek` buttons, profile banner/avatar, bio, metadata, statistics and stretched profile-link presentation. Keep native bio/stat links above the stretched link. No tablist semantics or account-switching logic are added.              |
| `MbAccountCard`         | `div[mbAccountCard]`; `.hc-*` slots for the compact identity card. `[inline]` selects fluid width capped at 360px rather than the 280px hover card. The account component still owns visibility, relationship loading, verification, sanitized HTML and provider actions. |
| `MbServerPickerSurface` | `div[mbServerPickerSurface]`; native combobox field and `.server-suggest`/`.suggest-*` popup slots, including active-option styling. No fetching, value coercion or approval behavior.                                                                                    |
| `MbDiscoveryCandidate`  | `div[mbDiscoveryCandidate]`; candidate surface, bounded description and `[data-candidate-actions]` layout shared by ordinary and search-server discovery.                                                                                                                 |
| `MbSwitch`              | `label[mbSwitch]` containing a native checkbox followed by an `aria-hidden` thumb span. Callers supply accessible naming, checked/disabled bindings and change handlers; disabled/focus appearance derives from the actual input.                                         |
| `MbSpinner`             | `span[mbSpinner]`; the established 16px discovery indicator. Keep it decorative (`aria-hidden`) beside meaningful loading text. Animation stops with reduced motion.                                                                                                      |

Projected styles are explicitly namespaced. The stack no longer needs a local
`::ng-deep` escape for bio links. Ownership tests reject local copies of the
migrated card/row/switch/picker appearance. Domain-specific content styles and
rail placement remain local; a whole rail is not an all-purpose DS widget.

Reuse existing components for behavior already represented in the system:
`MbNavigation presentation="rail"` and `MbNavLink` for feed links; `MbButton`
for profile/follow/ordinary actions; small `MbPostAction` for secondary commands;
`MbCheckbox` for degraded-media consent; `MbDialog`, `MbField`/`MbControl` and
`MbSaveFeedback` for share/update dialogs. FollowButton remains the shared domain
control: unknown/self/anonymous hiding, foreign resolution, Requested versus
Following, busy/error state and success outputs are not moved into DS components.
Its former page-local destructive hover color is replaced by the canonical
button treatment, including contrast-safe accent ink.

ServerPicker retains its native input and probe lifecycle. Arrow keys highlight
suggestions, Enter chooses the highlighted server, Escape dismisses suggestions,
and pointer selection is a native click. Each instance has unique list/option
IDs with active-descendant state. Degraded servers still require explicit consent.
Do not replace this with an ordinary text-field form or merge its probes with
Login's separate OAuth flow. AccountPreview explicitly queries the native toggle
element so Escape still returns focus after Button adoption.

### Reader presentation

`design-system/reader/reader.ts` extracts the reader's existing presentation;
it is not a replacement reader or a new visual treatment. Storybook's
**Reader / Presentation** shows the pieces, and **Adoption / Reader controls**
uses the real app consumers with in-memory preferences and library data.
Both import the same implementation; there is no copy/paste integration step.

These components attach to existing native elements and project their children
without adding boxes. The names below are CSS slot contracts within each host,
not global utility classes:

| Component / native host                                                | Owned presentation / slots                                                                                                                                                                                 |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MbReaderPreferences` / `div[mbReaderPreferences]`                     | Typography panel surface; `.typo-row`, `.typo-label`, `.typo-value`, `.typo-stack`, native selects/ranges and custom dictionary URL field, including invalid border.                                       |
| `MbReaderLibrary` / `aside[mbReaderLibrary]`                           | App-chrome typography/surface, `.library-head`, `.library-body`, `.library-foot`, `.rail-row`, `.rail-folder`, `.rail-feed.nested`, `.row-wrap.active`, metadata, empty shelves and row-menu presentation. |
| `MbReaderSearch` / `div[mbReaderSearch]`                               | Find surface, `.search-field`, `.search-result`, `.on-this-page`, `.search-context` with native `mark`, and `.search-page`. Current results remain clickable.                                              |
| `MbReaderSurface` / `aside[mbReaderSurface]` or `div[mbReaderSurface]` | Notes surface by default; `surface="selection"` preserves the selection bubble's radius and shadow. No placement or content styling.                                                                       |

Keep implicit native labels, input/change/ngModel bindings, translations,
validation, ARIA, Escape handling, links and click handlers in the caller.
These components do not impose modal semantics, focus trapping, forms adapters,
navigation or persistence. Preferences/library/search use explicitly namespaced
styles for projected content; ownership tests guard against global leakage and
page-local copies. Shared `MbPostAction size="small"` remains the command control.

Reader-specific placement stays local: sticky/absolute positioning, widths,
responsive rail placement, scroll limits, progress and selection coordinates.
The article's measure, paper, typography, pagination, extraction and annotation
anchoring are not DS chrome. Thread readability is unchanged. Do not replace the
native preferences with ordinary `MbField` geometry or inflate these controls
while evolving them. `--ds-reader-shadow` and `--ds-reader-invalid` preserve the
existing colors, rather than introducing a new reader palette.

### Reader commands

Reader toolbar, selection, note, library and find-panel commands reuse
`MbPostAction` without changing their surrounding reader-specific layout or
keyboard handling. Native Tab order is retained; these are not converted into a
roving toolbar. `tone="danger"` supplies a shared compact destructive treatment
without turning removal into a toggle or a prominent pill. Reader commands use
`size="small"` to preserve their quiet, 28px minimum-height density on mouse and
touch screens instead of inflating the established reader toolbar. Other
consumers keep default 44px touch targets; only post groups opt into mobile
compact widths. The selection bubble sizes to its contents and contains wrapping
commands without changing the selection coordinates or positioning algorithm.
Typography fields, shelf navigation, passage result cards, article pagination,
selection anchoring and shared thread readability remain separate contracts.

### Post-action state and production adoption

StatusCard and SaveToLibrary consume the post-action widgets. `pressed` controls
ARIA toggle semantics. `active` supplies the same visual selection for a menu
trigger reflecting an existing action, without inventing toggle semantics.
Neither input owns the action handler, request, permission or provider state.
Retain native button/link behavior, count-list actions and confirmation flows.
Consumer CSS may set outer spacing; it must not replace shared target geometry.
See [Sprint 11](REVIEW-11.md) for actual-provider fixtures and residual menus.

### Settings composition in app source

SettingsPrivacy adopts SettingsRow for its grouped checkboxes and Field/Control
with direct SaveFeedback for native selects. SettingsContent adopts RadioGroup
and Checkbox for trust choices. Pass translated labels/hints at the caller and
keep persistence in the page/service; disabling trust must not erase stored choices.
See [Sprint 15](REVIEW-15.md) for real-component examples and remaining scope.

### Popovers and disclosures in app source

RSS FeedActions exposes a direct native View feed link and a conditional
Unsubscribe button through PostActions/PostAction. Confirmation remains separate.
Do not add an intermediate popup when direct actions fit. Popover remains a
catalogue option for surfaces that actually need mixed-content disclosure.
PollResults uses Disclosure for optional statistics; its caller owns result
visibility and statistical calculations.
Privacy's post-default group bounds the composition to 24rem; SettingsRow's
existing container query then stacks its heading. Do not override widget internals
or stretch a short select merely because the surrounding page is wide.

### Adopted local panels and identity content

ClientListPage uses Tabs/Tab for local Posts/Members panels. Keep its inner
conditional content: Tabs mounts both panel templates, while this consumer must
preserve post unmounting on selection changes. Do not replace native route links
with local tabs. ContentLink retains native routes; Metadata supplies wrapping
identity/version content. History uses native time elements for timestamps.
The scoped local-tab lint rule protects ClientListPage from copied tab geometry.

## File drop, progress and stats

Added for Unbird ([spec](../spec/sprint/unbird-2026-11.md), Sprint 5).
Preview: **Data / File drop, progress and stats**.

`MbFileDrop` (`mb-file-drop`) is one native `<input type="file">` inside its
own `<label>`. The whole surface opens the system picker on click, Enter or
Space; dropping files on it does the same. It emits `files` as
`{ path, file }[]` (`path` is the folder-relative path when `directory` is
set) and never emits an empty list. Inputs: required `label` (pass the busy
text while `busy`), `hint` (linked with `aria-describedby`), `action` (the
button-like text inside a target), `accept`, `multiple`, `directory`,
`disabled`, `busy`, and `presentation` (`target`, the large dashed surface for
a page's main input, or `link`, one accent-coloured line for a secondary way
in). Project a decorative icon with `mbFileDropIcon`. The caller owns reading
the files, errors and what happens next. Do not wrap it in another label or
button, and do not hide a second file input beside it.

`MbProgress` (`mb-progress`) labels a native `<progress>` with a visible
`label`, an optional `caption` (plain text, not a live region) and
`value`/`max`; `max` of 0 or less is indeterminate. A caller that wants
changes announced owns that live region.

`MbStatGrid` (`dl[mbStatGrid]`) lays out headline numbers as a native
description list: `<div><dt>Label</dt><dd>Value</dd></div>` children. Callers
format numbers for the locale. Styles are namespaced under `[mbStatGrid]`.

`MbBarList` (`mb-bar-list`) is a short named list (`label`) of rows with a
proportional bar: `items` of `{ label, value, display? }`. Every row shows its
value as text, so bars are `aria-hidden` decoration and scale to the largest
value. It is not a chart: no axes, tooltips or interaction. Use it for
"posts per year" or "top hashtags", not for comparing series.

Unbird also adopts existing widgets rather than local copies: PageHeader and
Section for page structure, Toolbar with `pressed` buttons for the People
activity filter and the Posts suggestions, IdentityRow with Metadata for
people, Notice, Disclosure, SaveFeedback, RadioGroup, Checkbox hints, Spinner,
and `compact` Buttons for actions inside rows.

## Icons

`MbIcon` (`mb-icon`) draws one glyph from `icon/icon-paths.ts`, in the current text
color. It is always decorative: the button or link around it owns the accessible
name, and an icon-only control also needs a `title`. `size="small"` sits beside 13px
text. Add a glyph to that file; do not draw one in a page. Glyphs that point along
a line of text mirror in right-to-left pages; playback keys never do.

## Item list and row

`ul[mbItemList]`/`ol[mbItemList]` hold `li[mbItemRow]`. Project an optional
`mb-item-picture`, one `mbItemTitle` (`a` or `span`), an optional `mbItemMeta`, and
the row's actions in the default slot: a compact embedded toolbar for buttons,
`mb-post-actions` where links are needed. `ol` numbers its rows. Make the title the
link that opens the item; a linked picture repeats it and stays out of the Tab
order. The row owns wrapping, dividers and type; the caller owns data and handlers.

## Item actions

`MbItemActions` (`mb-item-actions`) takes a `label` and `actions`
(`MbItemAction[]`: icon, translated label, and one of `run`, `link` or `href`). Set
`pressed` on toggles only, and keep a toggle's label the same in both states unless
the words themselves say the state. `iconsWhenNarrow` shows icons at 480px and below
and adds the label as a tooltip. Build the list in a `translatedComputed`, not a
template method. Projected content (such as Help) follows the actions.

## Add box

`form[mbAddBox]` lays out one `mb-field` and one submit button on a line, the
button level with the control however the label or hint wraps. The button stays
enabled while the box is empty; pressing it then focuses the box and does not reach
`ngSubmit`. Disable it only while a request runs. In a rail use an icon button with
an `aria-label` and `title`. Put errors on the field. Not for a field in a longer form.

## Rail page

`mb-rail-page` places an `aside[mbRailPanel]` under the brand and the content beside
it, on the shell header's own tracks. `section[mbPagePanel]` is the content's surface.
Below 1000px the rail stacks and stops sticking. RSS and Read keep their own rails
for now. `MbPageHeader embedded` drops the header's padding and divider inside a page
or panel that already has them. Page titles are 19px.

Preview for all five: **Actions / Action rows**.

### Language Picker

`mb-language-picker` is the shared single-language choice for interface language,
catalogue filters, posting and reading preferences. Supply `label`, `value`,
`options` and handle `valueChange`. Options accept `value`/`label` or `code`/`name`.
Use `pinned` for Automatic, Any, or other actions; these retain caller order.
Language names use endonyms, sorted with explicit `en` collation so server and
browser agree. Search accepts endonyms, English names and codes. Use `compact`
and `hideLabel` for the footer; its accessible label is retained.

An option with `href` renders a RouterLink with `lang`, `hreflang` and
`aria-current`; all links remain in the DOM while closed for prerendering.
The shared Popover caps list height at 480px and reduces it to the space above
or below the trigger. Search receives focus on opening. Arrow keys navigate
visible choices; Enter selects, Escape dismisses and restores trigger focus.
Native Tab traversal remains available. `hint`, `error` and `disabled` support
forms. The feed's multiple-language toggle list reuses Popover rather than
introducing another overlay implementation. See Forms / Language picker.
