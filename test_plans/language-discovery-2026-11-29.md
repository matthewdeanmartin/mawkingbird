# Build your own starter kit: language discovery

Build: next preview or canary and matching Native build. Use disposable Mastodon
test accounts for Follow, Unfollow, Mute and Block.

## Setup

- Have one test account and a second account that can be followed and blocked.
- Automated specs cover recent original evidence, mixed-language accounts,
  aliases, pseudonyms, API-returned opt-outs, deduplication, relationship checks,
  request cancellation, partial failures and the login destination allowlist.

## Steps

- [ ] Open `/build-your-own-starter-kit/th/` signed out, at phone width. Expect a
  short pitch, Thai selected, and **Find people posting in Thai**.
- [ ] Click the search link and complete Mastodon login. Expect the same language
  and a search starting after login. No account is followed automatically.
- [ ] Open **Explore → People → By language**. Select Bengali, Indonesian, Urdu,
  Filipino/Tagalog and Thai in turn. Expect the chosen language in the URL and
  individual account cards when recent evidence is found; zero is a valid count.
- [ ] Inspect two matching examples on a card. Expect original public writing on
  different dates within 90 days. **Possible language match** means the reader
  needs to check the examples; results do not promise notability or safety.
- [ ] Open a profile, then Back. Expect the selected language and results to return.
- [ ] Follow a test account. Expect the server's following or requested state.
- [ ] Block or mute a test account through its card menu. Expect it to disappear
  and remain absent after another search. Unblock/unmute in Settings afterward.
- [ ] Change language during a search. Expect only the new language's results.
- [ ] Block one discovery host in browser developer tools, then search. Expect a
  partial-result notice and the remaining successful results. Retry must keep
  existing cards visible while checking again.
- [ ] Repeat search and Follow in Native. All network paths use existing allowed
  public reads and account operations; no generated Native files were changed.
- [ ] On the deployed build, view the language page's source and sitemap. Expect
  its heading, pitch, canonical, language links and sitemap entry, without account
  results. Check the landing-page link from `/communities/`.

## Findings

2026-11-29: Procedure added; live OAuth, federation results, Native and deployed
SEO checks await the candidate build. No real-account follow was performed.

2026-11-30: Local automated verification passed on Node 26 / Windows:

- Production `build:seo -- --base-href / --progress=false`, including all 1,772
  public-page HTML checks, unique metadata, sitemap entries and bundle gates.
- Complete `test:seo:browser`, including the hub and all 206 language pages with
  JavaScript enabled/disabled at desktop and phone widths, login return links,
  and the existing translated tools and public-page checks.
- 1,130 tests across language handling, language discovery, public discovery
  pages and login destinations; static checks, scoped lint, design inventory,
  deep-link audit and formatting checks.
- Lite total: 2,129.09 kB against the unchanged 2,140 kB budget.

Fixed sitemap-check ordering, shared browser/server English language-name
fallbacks (including distinct Akan/Twi names), and stale browser-test selectors
for eight translated tool-index language menus. Live OAuth, federation results,
Follow/Mute/Block, Native and deployed-site checks remain unperformed locally.
