# mobile_for_i8n sprint plan

Implementation and acceptance checks for the [mobile roadmap](../mobile_for_i8n.md). Run light gates after each sprint. The owner pushes after each pair.

## M1 · Search and Back

- [x] Add **Written in** beside the Lite Search field. Offer All languages and one configured reading language at a time. Reuse full Search’s Mastodon post-query serialization. Apply the criterion to posts only. People and hashtag searches retain the entered term.
- [x] Add language facets with counts for posts already loaded. Selecting a facet works locally. Distinguish an empty filtered page from an empty server search and offer a way to clear the facet. Keep undetermined posts distinguishable.
- [x] Restore the query field, original-language criterion, facet and matching results from the URL on Back, Forward and reload. Key held results by the criteria sent to the server. Keep menu language independent.
- **Acceptance.** Using an English interface and a configured second language, search a topic with no second-language posts on its first unfiltered page. Verify the prefilter asks the server for that language, and faceting an existing page makes zero search requests. Repeat the two-query Back reproduction from the roadmap and return from a post. Check results and controls agree at each step.

## M2 · Lite Settings

- [x] Add a recognizable gear with a translated accessible name on every Lite screen. Open a Lite Settings route and return to the originating screen with Back.
- [x] Put interface language and reading languages first. Reuse the native-language names and existing preferences. Load the picker and option data on demand. Keep the current media, refresh, text size, width and contrast shortcuts usable, with a single stored value per setting.
- [x] Expose the existing pseudonymity mode for the active account, its posting reminder, and link and photo cleaning choices. Identify which account the controls affect. Collections management stays in the full app.
- **Acceptance.** Starting on search results, switch the menus to Arabic from the gear. Check direction, control labels and Back at phone width. Preserve the search and its selected post language. Verify the picker stays out of initial Lite loading. Toggle an account-scoped privacy choice and check it again after switching accounts in M4.

## M3 · Onboarding and translation

- [x] After choosing reading languages, require an explicit answer for unfamiliar posts. Present **Hide**, **Show original**, and **Auto-translate as I read**, initially unselected. Require the choice for monolingual readers too. Reconcile both first-account setup and the older onboarding cards so the reader answers once.
- [x] Use existing preference and translation behavior consistently. Hide applies the reader’s language filter. Show original leaves the post readable and manual Translate available when supported. Auto-translate shows eligible posts and enables the existing on-view translation path for unfamiliar languages. Preserve existing learning-language exceptions, provider permissions and spending choices.
- [x] Let readers revisit the decision in Lite Settings, see the translation target, and tap Translate on an eligible post. Reuse the full app’s feed-language control and filtering behavior on Lite Home. The proposed search rule gives an explicitly selected original language precedence for that search.
- **Acceptance.** Exercise all three choices on a fresh profile. Verify Next requires an answer and the selected behavior survives reload. With auto-translate selected, use a supported engine on a touch device and an unavailable-engine fixture to verify the original remains readable on failure. Verify preexisting saved choices survive the change.

The focused onboarding, settings and language tests passed. The production phone fixture covers translation on view, a translator failure and recovering the saved reading choice after reload. The mobile browser job passed on the M3–M4 push.

## M4 · Account switching

- [x] Show the active account and offer a lightweight switch among existing signed-in accounts. Use the established account-switch flow. Keep supported Mastodon accounts in Lite and use the existing supported destination for other account types.
- [x] Protect an unsent draft on switch. Reload account-specific feeds, inbox, conversations, actions and pseudonymity settings under the new account.
- **Acceptance.** Switch between accounts with overlapping post IDs while a request is in flight. Verify the new account’s identity before composing or acting. Check Back, a pending draft, the Outbox and privacy settings for cross-account exposure.

The Lite tests cover draft save failure, account handoff and draft recovery. The phone fixture also checks overlapping Home post IDs, Back and per-account pseudonymity. The mobile browser job passed on the M3–M4 push.

## M5 · Profiles

- [x] Display the bio and relationship state. Offer Follow, Requested or Unfollow as appropriate, plus Mute and Block using the existing account actions, confirmations and error handling. Honor current pseudonymity behavior for private follows.
- **Acceptance.** Open a person from Lite Search, read their bio, follow a public account and request a locked account. Check mute and block, including a failed action. Return to the same filtered search and verify the acting account after a switch.

The production phone fixture searches for a locked account, reads its bio, requests to follow and returns to the same query. Focused component tests cover a failed block and a successful retry, and keeping a private follow on the device when relationship lookup fails.

## M6 · Inbox and Chat

- [x] In Inbox, open mentions in their thread, reply, and accept or decline a follow request. Show success or retry on the affected row. Give a successfully loaded empty inbox an explicit empty state.
- [x] In Chat, open a conversation, reply and start a new direct message. Show the account, recipients and direct visibility before sending. Include an empty-state entry to start a conversation.
- **Acceptance.** From an empty Chat, start a message, open the conversation and reply. From Inbox, resolve a request and respond to a mention. Check that failure leaves the action recoverable and retrying a pending send uses the existing delivery state. Repeat across two accounts and in a right-to-left locale.

The same phone fixture approves a follow request, opens a mention, then starts and replies to an Arabic direct message. It checks the sender, recipients, direct visibility and reply ID on the production Canary build. Focused tests cover a declined request after an error, restoring the row receipt on Back, and excluding unrelated private and public branches from a conversation.

## B1 · Bluesky-first reading

- Keep Bluesky-first sessions in Lite when entering from poor-connection prompts or switching supported identities.
- Use AT Protocol for the Home timeline, author feeds, lists, tags, saved posts and threads. Preserve opaque pagination cursors when restoring saved reading.
- Send the original-language prefilter to Bluesky Search. Facet returned posts on the device and restore the selection on Back.

## B2 · Bluesky-first interactions

- Publish to Bluesky and reply under the original post. Offer follow, mute and block actions for the active Bluesky identity.
- Open a Bluesky Inbox mention in its thread. Open or start a private Bluesky Chat, show the sender and recipients, and send using the Chat API.
- Exercise the two sprints at phone width with a Bluesky-only OAuth fixture. Check for Mastodon requests throughout the journey. Verify the production Lite bundle against the existing 2,140 kB limit.
- [Live phone retest with two Bluesky accounts](../../test_plans/bluesky-first-lite.md)

The local Canary build measured 913.45 kB at startup and 1,209.90 kB beyond startup for Lite. The OAuth phone fixture exercised both Bluesky identities, checked the public reply’s parent URI and verified that a rejected private send survived a reload and succeeded once on retry. The static Native transport review covered the existing Bluesky XRPC operations. The loopback OAuth client ID now carries the callback path in its query, so the installed SDK accepts local sign-in.

## M7 · Translate the epic

- [ ] Inventory the epic’s interface strings, including accessible labels, empty states and failures. Use an LLM to translate them in context for every shipped UI locale. Google Translate and other free translation services are excluded from this localization work.
- [ ] Review terminology, placeholders, plurals and right-to-left rendering. Verify multilingual search and Settings using the resulting dictionaries. Run the final comprehensive checks after this sprint.
