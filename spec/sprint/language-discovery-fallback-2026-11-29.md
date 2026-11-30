# Language discovery when a curated kit is unavailable

Status: implemented locally; light-gate results below. The owner confirmed every
supported language, two original public posts on different dates within 90 days,
and Mastodon login before searching. No commits or pushes are authorized.

## Owner clarification and implementation, 2026-11-29

The owner explicitly removed an additional discovery-opt-out filter for this
interactive tool: accounts returned by directory or post APIs are eligible even
when discoverable/indexable flags are false. This overrides the proposed consent
gate below. Pseudonyms remain eligible. Known bots, group actors, suspended or
moved source identities, blocked/muted accounts and filtered post evidence are
excluded. Migration targets are resolved and deduplicated.

- `/build-your-own-starter-kit/` and one crawlable English-language page per
  posting-language code. Client routes, server prerender, sitemap dates and SEO
  checks share the language manifest. These are language-discovery destinations,
  not new interface translations.
- Explore → People → By language, plus a link on every communities hub. Copy is
  a heading, a short pitch and the search action; no private review dossiers.
- Login preserves the chosen language and starts the requested search on return.
- Public directories and language tags seed live searches; the pilot has extra
  Thai/Filipino directory locations and Bengali/Indonesian/Urdu tag seeds. A tag
  or source location never qualifies a result on its own.
- Each click checks at most 40 candidates, with four account requests in flight;
  source reads use three. At most three source pages, 160 queued candidates per
  page, 40 recent posts per candidate and 12-second request timeouts. Further
  batches require another click. No paid model or background crawler.
- Resolve candidates onto the signed-in server before relationship and post
  checks. Language evidence uses original prose, ignores quotations/links/CWs,
  requires different writing on two dates, and permits mixed-language accounts.
  Script-only or ambiguous evidence needs a corroborating post-language tag and
  is labelled **Possible language match**. Unrecognized evidence never defaults
  to English. Outside the detector's lexical coverage, repeated author tags may
  produce only possible matches: substantive prose must agree with the language's
  script and must not be confidently identified as another language. Missing tags,
  script conflicts and an English post carrying a rare-language tag do not qualify.
- Initially show up to 25 cards, with their real count, two matching examples and
  individual Follow controls. No collections or saved kits are created. Recheck
  availability and relationships before following; mute/block use AuthorModeration.
- One in-memory search survives profile navigation, clears when identity/language
  changes, and preserves successful cards during retries. Failed relationship
  checks fail closed. Each source failure is separate from an empty result.
- Native review: `public_mastodon.rs` already permits `/api/v1/directory`, tag
  timelines, account lookup/statuses and `/api/v2/search`; authenticated reads and
  existing Follow/Unfollow/Mute/Block paths are reused. Public source calls carry
  `externalFetch()` and never the account token. Added the reviewed directory call
  to the client transport inventory. No host or generated `native/` edits needed.

Live acceptance: [language discovery retest](../../test_plans/language-discovery-2026-11-29.md).

### Local validation

Focused discovery, public-page, login, Explore, language-catalog and communities
tests pass. Rare-language fallback is also covered, including rejection of an
English post with a misleading language tag. Scoped lint, `check:static`
(including i18n, Native inventory and dead code), design inventory and the UTF-8
deep-link audit pass. No tests were removed. Production/SEO builds, full browser
suites and Native builds remain for GitHub Actions under the owner's heavy-gate
policy. Live OAuth/federation/Follow and deployed HTML checks remain in the retest.

## Original proposal (superseded where clarified above)

## Product decision

Every supported language should have a useful way to find people. A curated kit
is appropriate when discovery yields enough qualifying people to make selection
valuable. A sparse or poorly documented candidate pool should offer discovery,
without implying that its accounts passed the notable-person rubric.

The owner's examples of 25 results and 1,000 candidates describe the difference
in value, not mandatory counts. Never pad results to 25. A valid existing kit can
coexist with discovery; Danish does not need 1,000 candidates to keep its kit.

## User flow

On the language's community page, offer **Find people posting in {language}**.
Also make language discovery reachable from Explore > People. Use the reader's
language initially, with an explicit language picker independent of UI language.

When there is no approved kit, say:

> We don't have enough verified recommendations for a starter kit in {language}
> yet. Browse people posting in {language} and choose who to follow.

Show up to 25 matching accounts initially, with more results when available.
Reuse profile cards, recent matching posts and individual Follow controls. Show
the actual result count. Nothing is preselected; following is the user's choice.
Pseudonymous people are welcome in discovery. Public identity and prominence
remain requirements only for the curated notable-person kit.

Use **No matching accounts found in this search** for an empty result, with retry
or broader discovery options. A failed server request is a partial-result/error
state, not evidence that a language has no speakers. Do not claim to enumerate
all speakers or guarantee that a person is good or notable.

## Existing components and gaps

- `ui/src/app/discovery/explore-people/explore-people.ts` already hosts Search,
  Suggested and Directory. Add the entry beside these existing ways in.
- `ui/src/app/discovery/directory/directory.ts` already has a language picker,
  recent-post checks and followable cards. It loads one server's directory;
  language is currently local component state, not a shareable query parameter.
- `ui/src/app/language/account-language.ts` combines bio, post text and language
  tags, and uses a 25% share threshold. This is useful existing machinery, but
  does not establish repeated recent original writing for this new feature.
- `ui/src/app/discovery/search/account-result-card.ts` already renders matching
  posts and Follow controls. Reuse it instead of creating a second profile UI.

A button that merely applies the existing directory filter would not complete
this feature: it would still miss speakers outside that directory and could
mistake profile language for posting language.

## Discovery contract

1. Use the existing source investigation to seed relevant directories and tags,
   then bounded live retrieval when the reader searches. Seeds locate people;
   they do not establish nationality, language or endorsement. Avoid a public
   static dump of the private rejected-notables dossiers.
2. Deduplicate canonical accounts and migrations. Respect discovery consent,
   tombstones, blocked/muted accounts and the reader's content settings. Keep
   bots and organization feeds out of the default people view.
3. Proposed minimum for a confident result: two substantive original public posts
   in the requested language on different dates within 90 days. Show matching
   examples. Mixed-language accounts need no majority quota. Do not use country,
   bio, script or an unchecked language tag as sufficient evidence. Ambiguous
   language detections remain possible matches with clear wording; unsupported
   languages must not silently turn into English results.
4. Rank confident language matches and recent activity first, then relative
   follower count. Followers express reach, not quality or safety. Retain
   low-follower people when the pool is small.
5. Use deterministic/local language evidence first. Do not run a paid LLM on
   every button click. If offline ambiguity resolution needs bulk LLM work, use
   Haiku only, reuse evidence, record costs and apply the owner's budget. Astra
   reviews at most 5–10 examples, not the same full population.
6. Bound requests, concurrency and pagination; cancel on language changes. A
   server failure must not clear successful results. Recheck current availability
   and relationships through the existing account flow when following.

The old rubric remains the admission rule for notable-person kits. The two-post
discovery rule above is a proposed product rule, not a change to that approval.

## First implementation and acceptance

Pilot Bengali, Indonesian, Urdu, Filipino/Tagalog and Thai. Start with a language
query parameter and reusable result flow, then add bounded multi-source retrieval
and recent-original evidence. Handle supported-language aliases, including
Filipino/Tagalog, without assuming one script identifies a language.

Verify: returning from a profile restores language/results; a pseudonymous
speaker can appear; an English post mentioning Bengali cannot; mixed-language
writing can qualify; duplicates collapse; opt-outs remain absent; blocked accounts
stay hidden; one failing source preserves partial results; no follow happens
without selection; fewer than 25 results are shown honestly; no kit is generated
from the discovery list automatically.

Network work must follow the repository's native-transport and server-data
skills. Reuse existing API methods where possible and verify browser/Native
support. Apply UI-copy, design-inventory and public-pages guidance to affected
surfaces, with focused tests and light gates. No full build or deployment is part
of this proposal.
