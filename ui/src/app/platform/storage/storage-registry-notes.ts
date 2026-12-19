/** Developer audit explanations; imported by tests only, never the application. */
export const STORAGE_KEY_NOTES: Readonly<Record<string, string>> = {
  mockingbird_native_update_notice:
    'Desktop startup release-check time and dismissed version. Stays on this installation.',
  mockingbird_radio_playlists:
    'Named audio playlists and post metadata, per account. Excluded from shareable settings.',
  mockingbird_radio_singles:
    'Saved Singles: recordings and their post metadata, per account. Excluded from shareable settings.',
  mockingbird_search_last_type:
    'The search tab (posts, people or hashtags) the reader last picked.',
  mockingbird_radio_providers:
    'External audio providers the account allowed to load and autoplay in Radio. Feed embeds still load on click.',
  mockingbird_radio_settings: 'Radio listening preferences: continuous play and default volume.',
  mockingbird_radio_positions:
    'Where listening stopped in long recordings (track key, seconds), for Resume. At most 100 entries; never exported.',
  mockingbird_audio_services:
    'Audio services the account subscribes to or hides, and whether to show every player. Shapes which embeds cards, Listen and Radio offer.',
  mockingbird_radio_catalogue:
    'Own audio post references and resumable scan checkpoints; never exported. Audio drafts remain in memory.',
  mockingbird_recent_feeds:
    'Five recently used feed shortcuts and their pins, per account. Reading history is excluded from shareable settings.',
  mockingbird_feature_use: 'Local-only feature-discovery history; never exported or synced.',
  mockingbird_plus_return: 'Retired return-to-task route; retain classification for existing tabs.',
  mockingbird_proxy_prompt: 'Whether this tab has shown its one proxy exhaustion popup.',
  mockingbird_proxy_paused:
    'Device-local suspension of proxy-dependent activity. Credentials are preserved.',
  mockingbird_home_algo:
    'Account Home mode, favorite feed, session defaults and algorithm tuning. Favorite feed may identify private interests.',
  mockingbird_chat_mutuals_v1:
    'Handles and names of mutual follows, offered as you type in Chat with; rebuilt after seven days, never exported.',
  mockingbird_algo_feed_v1:
    'The last signed-in Algo build, reused for four hours so a reload or Native restart does not repeat its API calls; never exported.',
  mockingbird_home_default:
    'Default Home presentation per account; independent of global reader/image preferences.',
  mastodon_mock_token: 'Active Mastodon bearer token.',
  mastodon_mock_session_tokens:
    'Bearer token per saved session, keyed by session id. Split out of mastodon_mock_sessions so the account list can be exported.',
  mockingbird_bsky_credentials:
    'Bluesky access + refresh JWTs. Split out of mockingbird_bsky_profile.',
  mockingbird_bsky_identity_credentials:
    'DID-keyed JWT and app-password records for Bluesky-primary accounts. Unscoped because the collection contains the DID used to derive each account scope.',
  mockingbird_mastodon_connector_token:
    'Bearer token for a Mastodon CONNECTOR — Mastodon attached to a Bluesky-primary account, not the identity itself. Split out of mockingbird_mastodon_connector so the server can be exported and the credential cannot. Account-scoped, unlike mastodon_mock_session_tokens: a connector hangs off one identity.',
  mockingbird_github_credentials:
    'GitHub personal access token. Split out of mockingbird_github_user.',
  mockingbird_connectors:
    'Paired local connectors: loopback address, pairing token and the last GetInfo answer. Unscoped because the connector runs on this computer for the person here. The token makes it a secret.',
  mockingbird_raindrop_token:
    'Raindrop.io test token. Unscoped: one bookmark drawer per browser, shared by every account. An account-suffixed copy from before that change is adopted on first read and may linger.',
  mockingbird_mataroa_connection:
    'Mataroa API key plus the linked public blog URL and profile-feed opt-in. Account-scoped because the blog is part of one public persona.',
  mockingbird_hugo_credentials:
    'Fine-grained GitHub token with write access to the Hugo blog repository. Deliberately separate from mockingbird_github_credentials, which is read-only.',
  mockingbird_gist_credentials:
    'GitHub token with the gist scope, for publishing pastes as gists. Deliberately separate from mockingbird_github_credentials (read-only) and mockingbird_hugo_credentials (one repo): sharing one token would widen what a single leaked string reaches.',
  mockingbird_gist_profile:
    'The GitHub login the gist token belongs to, so the provider can name itself. Split out of mockingbird_gist_credentials so a settings export can say gists are on without carrying the token.',
  mockingbird_posse_queue:
    'Interactions (likes, boosts, replies) waiting to be recorded to the Hugo blog. Holds no credentials — public post URLs and the user’s own reply text. Account-scoped because a POSSE record is a claim by one persona.',
  mockingbird_hugo_repo:
    'Hugo blog repository coordinates: owner, repo, branch, content path, public site URL, profile-feed opt-in. Account-scoped because the blog is part of one public persona.',
  mockingbird_paste_edit_keys:
    'Per-paste edit codes. A bearer capability: whoever holds one can rewrite or delete that paste. Split out of mockingbird_pastes.',
  mockingbird_cors_proxy_key:
    'CORS proxy API key, plus the header name a custom proxy wants it in. Billable on a paid plan, so it is retention-governed like the other pasted tokens. Unscoped: the subscription belongs to the human, not to one persona. Split out of mockingbird_cors_proxy so the proxy choice itself stays exportable.',
  mockingbird_twitter_keys:
    "Retired with built-in Twitter reading (2026-12); deleted at startup by retired-keys.ts. Formerly: API keys for the Twitter read services (per service, each with its own retention stamp). Billable on a paid plan and able to read on the user's behalf, so it is treated exactly like the other pasted tokens. Unscoped: the subscription belongs to the human, not to one persona.",
  mockingbird_shortener_keys:
    'API keys for the link shorteners (Dub, Short.io, T.LY), one per service, each with its own retention stamp. A key here can create, re-point and delete links on a domain the user publishes under, so it is treated exactly like the other pasted tokens. Unscoped: the subscription belongs to the human, not to one persona. Split out of mockingbird_shortener so the service choice stays exportable.',
  mockingbird_inbox_seen_v1:
    'When this account last opened the notifications inbox on this device (ISO time), for the digest "+N since you last looked" where the server keeps no notifications marker. Discloses when the person uses the app.',
  mockingbird_report_gate_v1:
    'Which servers the reader acknowledged the pre-report notice for (host → legal-text fingerprint). Reveals the servers they have reported from, so private; never shared.',
  mastodon_mock_sessions:
    'Which accounts on which instances. Identity, not credentials — the tokens live in mastodon_mock_session_tokens.',
  mastodon_mock_server:
    'Home instance. Names where the user is; a niche instance can be identifying on its own.',
  mockingbird_bsky_profile: 'Linked Bluesky handle, DID, display name, avatar, resolved PDS.',
  mockingbird_bsky_identity_profile:
    'DID-keyed profiles for every saved Bluesky-primary account: handle, DID, display name and avatar. Credentials live in the matching secret collection.',
  mockingbird_bsky_active_identity_did:
    'Which saved Bluesky-primary DID is currently selected. The account mode separately records that Bluesky is active.',
  mockingbird_bsky_identity_did:
    'Deprecated active-DID pointer consumed and removed by the multi-identity migration.',
  mockingbird_misskey_identity_profile:
    'Saved Misskey-primary accounts keyed <origin>#<userId>: server, user id, username, display name, avatar. Unscoped because the identity key derives each account scope. Tokens live in the matching secret collection.',
  mockingbird_misskey_identity_credentials:
    'MiAuth access tokens for Misskey-primary accounts, keyed like the profile collection. A token acts as the user on their Misskey server.',
  mockingbird_misskey_active_identity:
    'Which saved Misskey-primary identity is selected. The account mode separately records that Misskey is active.',
  mockingbird_misskey_visitor:
    'The Misskey visitor (account-less Misskey user): which server it reads. Its identity key is fixed, so moving servers keeps its account scope. No token.',
  mockingbird_misskey_visitor_follows:
    'Users the Misskey visitor follows in this browser (up to 50): handle, the server their id belongs to, user id, name, avatar. Read by Home → Following; removed with the visitor.',
  mockingbird_misskey_miauth_pending:
    'One in-flight MiAuth sign-in: session id, server, whether adding an account. Tab-lived and consumed by the callback; the session id becomes a token once.',
  mockingbird_ai_translation_budget:
    'Daily dollar cap for AI (OpenRouter) translation, and the amount spent today as reported by OpenRouter per call. Browser-wide, like the OpenRouter key and the other translation budgets. The spend is a number, not content.',
  mockingbird_misskey_translate_offer:
    'This Misskey account answered the one-time translate-as-you-scroll offer on Home (either way). The choice itself lives in client prefs.',
  mockingbird_misskey_timeline:
    'Which Misskey timeline (home, social, local, global) Home reads for this Misskey account.',
  mockingbird_mastodon_connector:
    'Which Mastodon server a Bluesky-primary account opted into reading, and whether it has credentials there. The token lives in mockingbird_mastodon_connector_token. Private rather than setting: naming the instance you read is a disclosure, same reasoning as mastodon_mock_server.',
  mockingbird_github_user: 'Linked GitHub login and profile.',
  mockingbird_anonymous_account: 'The browser-local Anonymous profile.',
  mockingbird_anonymous_follows: 'Who the Anonymous account follows.',
  mockingbird_anonymous_bookmarks: 'What the Anonymous account saved.',
  mockingbird_anonymous_lists: 'Anonymous account lists and their members.',
  mockingbird_anonymous_tags:
    'Followed hashtags. The canonical example of privacy-sensitive-but-not-secret: a health or identity tag published in a gist is a disclosure.',
  mockingbird_video_feeds:
    'Account-scoped YouTube channel subscriptions for Video feeds. Public channel IDs reveal what the reader follows; included only in personal backups.',
  mockingbird_watch_queue:
    'Account-scoped watch queue: Watch-page params (post ids, servers, YouTube ids) plus titles and posters of videos saved to watch. Reveals viewing intent; included only in personal backups.',
  mockingbird_watch_party:
    'Device-wide watch party chat choices: compact or card view and refresh cadence. The conversation mode is chosen per visit and no longer stored. No tags, posts or accounts.',
  mockingbird_last_published:
    'Epoch ms of the last post this browser published, edited or deleted. Caches built from posts (Blog) treat anything older as stale. A timestamp only.',
  mockingbird_blog_history:
    'Account-scoped list of the last 8 blogs opened in Blog mode: handle, display name, avatar URL and when. Reveals whom you read; included only in personal backups.',
  mockingbird_blog_prefs:
    'Device-wide Blog thresholds: how many posts make a storm and how many characters make a long post. Two numbers; no posts or accounts.',
  mockingbird_rss_feeds:
    'Subscribed feed URLs — what the user reads. Private feed URLs (Feedbin, Miniflux, Google Alerts) routinely embed an API key in the URL itself; by a decided business rule these are stored as-is and NOT treated as secrets, and no warning is shown — see mawkingbird_profile/docs/01-data-model.md. Real secret storage is future work. Each feed also carries its opt-in flag for the CORS proxy.',
  mockingbird_rss_read:
    'Which RSS items have been read, as item id → timestamp. Private for the same reason the subscription list is: it is a record of what the user actually read, item by item, which is more revealing than the feed list it derives from. The timestamp exists for a future 90-day prune.',
  mockingbird_reader_annotations:
    "The reader's highlights and notes: document id → [{anchor, note, timestamps}]. Private, and the most revealing store in the reader — a note is the user's own writing about a passage they chose to mark. Anchored to the extracted markdown rather than the remote page; see providers/read/reader-annotations.ts. Pruned at two years (longer than the library, because nothing can reconstruct a note) and 5,000 entries, and included in export for the same reason.",
  mockingbird_article_observed_failures:
    'Hosts where article expansion has failed on this device: host → {attempts, failures, lastDiagnosis, lastSeen}. Private because it is a record of sites the user tried to read. Only host-attributable verdicts (paywall, bot-check, …) are counted, a single success clears a host, and the map is LRU-bounded at 200. Local only: nothing is sent anywhere. See providers/article/observed-failures.ts.',
  mockingbird_reader_library:
    "The reader's library: document id → {url, title, shelf, page, timestamps}. Private for the same reason mockingbird_rss_read is, and more so — this is a list of the long-form things someone chose to read, with how far through each they got. Pruned at a year and 2,000 entries; see providers/read/reader-library.ts.",
  mockingbird_rss_starred:
    'Starred RSS items, as item id → timestamp. Kept apart from mockingbird_rss_read because starring is a deliberate keep and must not age out with read state.',
  mockingbird_cors_proxy:
    "Which CORS proxy is selected, and a self-hosted proxy's URL template. Not secret — the key half lives in mockingbird_cors_proxy_key — but a custom template names a host the user runs.",
  mockingbird_paste_service:
    'Default paste provider for new compositions. Existing drafts retain their own provider.',
  mockingbird_shortener:
    'Which link shortener is active, and the short domain configured for each. Not secret — the keys live in mockingbird_shortener_keys — but a branded domain names the user, which is rather the point of one.',
  mockingbird_twitter:
    'Retired with built-in Twitter reading (2026-12); deleted at startup by retired-keys.ts. Formerly: Which Twitter read service is selected, and the cached verdict on whether it can be reached from a browser at all. Not secret — the keys live in mockingbird_twitter_keys — but naming the service you read through is a disclosure, same reasoning as mockingbird_cors_proxy.',
  mockingbird_twitter_follows:
    'Retired with built-in Twitter reading (2026-12); deleted at startup by retired-keys.ts. Formerly: Which Twitter accounts are followed into the timeline. A follow list: not a credential, and squarely the kind of thing that should never reach a published gist.',
  mockingbird_nitter_host:
    'Retired with built-in Twitter reading (2026-12); deleted at startup by retired-keys.ts. Formerly: The Nitter instance used for Twitter reads, replaceable when one dies. Private rather than setting for the same reason as mastodon_mock_server: a niche instance names where the reader goes.',
  mockingbird_trusted_accounts:
    'Accounts the reader marked as trusted, and the trust level each was given. A judgement about named people — closer to mockingbird_local_moderation than to a preference, and the kind of list that reads very differently out of context.',
  mockingbird_proxy_consent:
    'Which (service, CORS proxy) pairings the user agreed to send an API key through, and when. Supersedes mockingbird_shortener_proxy_consent, which is folded in on first read. Holds no credential itself, but it records a security decision: exporting and re-importing it elsewhere would carry consent the person never gave in that browser.',
  mockingbird_shortener_proxy_consent:
    'Which (shortener, CORS proxy) pairings the user agreed to send an API key through, and when. Holds no credential itself, but it records a security decision: exporting it and re-importing elsewhere would carry consent the person never gave in that browser.',
  mockingbird_saved_searches:
    'Saved search terms. Reveals interests as directly as a tag subscription does.',
  mockingbird_recent_searches:
    'Recent query strings and selected search tabs. Account-scoped and private because search history reveals interests.',
  mockingbird_submitted_reports:
    'Receipts of reports submitted in this browser, without report comments.',
  mockingbird_local_moderation:
    'Retired device-wide mute/block list shared by every account. Deleted on load; kept registered so a wipe or backup still recognises it.',
  mockingbird_anonymous_moderation:
    "The Anonymous account's browser-local muted and blocked authors. Signed-in accounts mute on their server instead. Often discloses more than a follow list.",
  mockingbird_muted_posts: 'Individually hidden posts.',
  mockingbird_eliza_following: 'Whether the local Eliza account is followed.',
  mockingbird_rail_profile: 'Which profile cards are pinned to the rail — named accounts.',
  mockingbird_chat_read:
    'Per-conversation read markers; the conversation ids identify correspondents.',
  mockingbird_announcement_views:
    'Sessions each announcement was shown in the banner, keyed by announcement id; server-specific, so it points at the instance.',
  mockingbird_dismissed_announcements:
    'Dismissed announcement ids — server-specific, so it points at the instance.',
  mockingbird_house_ad_clicks:
    'How many times each right-rail house endorsement was clicked, and when. Local only — never sent anywhere.',
  mockingbird_route_log:
    'Per-route visit counts and time spent, for the Observability page. Paths are sanitized (no ids or queries). Local only — never sent anywhere.',
  mockingbird_drafts:
    'Unpublished drafts scoped by server and account. Unscoped keys are no longer loaded.',
  mockingbird_draft_versions:
    'Earlier versions of each saved draft (up to 20 per draft), for "Restore version" in Write. Scoped by server and account; removed with the draft.',
  mockingbird_compose_autosave:
    'In-progress composer text scoped by server and account. Unscoped keys are no longer loaded.',
  mockingbird_pastes:
    'Paste history including bodies. Edit codes are NOT here — see mockingbird_paste_edit_keys.',
  mockingbird_short_links:
    'Short links this browser created: destination, short URL and the provider id needed to edit or delete them. Content rather than private because the destinations are things the user chose to publish. Link passwords are deliberately never stored here.',
  mockingbird_conversations:
    'Local DM threads with in-app correspondents, message bodies included. Capped per correspondent and per conversation, but the cap is a size limit, not a privacy measure — a truncated private conversation is still a private conversation.',
  mockingbird_local_posts: 'Locally-composed posts.',
  mockingbird_write_workspace:
    'The writing board: draft cards, their column placement and split-view layout. Holds draft text, so it is content rather than a setting even though the layout half of it is only a preference.',
  mockingbird_menu_indicator_preferences:
    'Local-hour menu indicator delivery schedule and chat batching.',
  mockingbird_menu_indicator_state:
    'Acknowledged activity and pending menu indicator batches; never message read state.',
  mockingbird_reply_read_at:
    'Last time the account opened a successful Mastodon or Misskey notifications page. Used only for an approximate 24-hour reply count in account switchers.',
  mockingbird_client_prefs:
    'Theme, accent, reader typography, composer behaviour. The bulk of a shareable setup.',
  mockingbird_catch_up:
    'Catch-up history: when each finished session started and ended, with post and people counts. The next catch-up starts where the last one ended. Times only, no posts; private because it shows when someone reads.',
  mockingbird_discovery_window:
    'When the current Wellness discovery window closes (epoch ms). Per device and never exported: a window is a moment, not a setting.',
  mockingbird_usage_today:
    'Wellness usage clock: active minutes today on this device (day turns over at 04:00), kept only while check-in, breaks or auto-grayscale is on. Never synced or exported.',
  mockingbird_house_ads:
    'Whether right-rail house endorsements show at all, and which ones are switched off individually. Unscoped: an opinion about an endorsement belongs to the person, not to one persona.',
  mockingbird_default_visibility: 'Default post visibility.',
  mockingbird_hidden_providers: 'Which providers are hidden from the merged timeline.',
  mockingbird_just_my_server: 'Whether Home uses the generated same-server friends list.',
  mockingbird_people_lists:
    'Generated people-list references, sync freshness, and bounded interaction evidence. Rebuilt from the server; never exported.',
  mockingbird_feature_flags: 'Opt-in feature toggles.',
  mockingbird_credential_lifetime: 'Connector credential retention policy (30d / 90d / never).',
  mockingbird_pkm_vocabulary:
    'The words that mean #NOTE, #TODO and #CAL for this account. Account-scoped because they are language-specific — an English account and a German one want different words, and a global setting would make one of them wrong on every switch.',
  mockingbird_rss_feed_limit:
    'How many RSS feeds to pull into the timeline. A number, not a list — the subscriptions themselves are mockingbird_rss_feeds and are private.',
  mockingbird_anonymous_preferences: 'Preferences for the Anonymous account.',
  mockingbird_search_server_v1:
    'Optional separate search instance. Names a host, but choosing one is a config tip worth sharing.',
  mockingbird_translation_preference:
    'Which translator the 🌐 button uses: your server, AI via OpenRouter, or ask each time. Absent means the default (your server).',
  mockingbird_private_likes:
    'Up to 200 browser-only private post references per social account. Never included in settings sync or shareable exports.',
  mockingbird_connector_mymemory:
    'MyMemory translation connector: on/off and the optional email that raises its quota. The email makes it private; absent when off with no email.',
  mockingbird_connector_apertium: 'Apertium translation connector switched on. Absent when off.',
  mockingbird_translation_pairs_cache:
    'Which language pairs each server (24 h) and Apertium (7 days) can translate, so unsupported pairs are skipped instead of answered with 403.',
  mockingbird_post_history:
    'History: the last 500 posts this account scrolled past (network, server, id, author, first 150 characters, and for a video its Watch link, title and poster, offered as Recently seen on the watch queue). Browser-only; never synced or exported publicly.',
  mockingbird_private_follows:
    'Private follows for one logged-in social account, capped at 50. Browser-only, excluded from global settings sync and shareable exports.',
  mockingbird_pseudonymity:
    'Account-local pseudonymity flag and posting reminder. Never part of global configuration or Mawkingbird Plus settings sync.',
  mockingbird_onboarding_app:
    'Which app-wide onboarding questions have been asked in this browser. Ids only — the answers live in their own settings keys — so an imported setup, which brings the answers, also skips the questions.',
  mockingbird_account_setup:
    'Full-page setup for a minutes-old Mastodon account: armed/running/finished, how it was armed, which steps were answered, the chosen purpose. Later sprints queue unsent profile text here for accounts awaiting approval, hence private.',
  mockingbird_onboarding_account:
    'Per-account onboarding progress: whether the wizard should auto-start on first Home visit, and which account questions were asked. Ids only, never answers.',
  mockingbird_client_lists:
    'Browser-local private lists of accounts, stored as handles. Works signed out, and unlike server lists does not require following anyone. Treated as cache: a version bump discards it.',
  mockingbird_tag_bundles:
    'Named bundles of hashtags read as one feed, capped at 10 tags each. Works signed out. Treated as cache: a version bump discards it.',
  mockingbird_translation_usage:
    'Daily translation counts and limits, held separately for the Mastodon endpoint and OpenRouter. Counts only — never what was translated.',
  mockingbird_search_server_rejects_v1:
    'Servers already checked and rejected as search servers, so a hunt does not re-probe the same duds. Clearable from Settings → Server.',
  mockingbird_follow_nudge_dismissed: 'Whether the follow nudge was dismissed.',
  mastodon_mock_account_mode:
    'Which kind of account was last active: mastodon, bluesky or anonymous.',
  mockingbird_screen_share:
    'Screen share mode is on in this browser: non-public posts, private pages and pseudonymous accounts are hidden.',
  mockingbird_analytics_owner: "This browser is the owner's, so its page views are not counted.",
  mastodon_mock_anonymous_implicit:
    'Whether Anonymous was chosen (0) or only opened by the app (1); unchosen, following and the front door ask about signing in.',
  mastodon_mock_server_index: 'Curated joinmastodon instance index.',
  mockingbird_server_about_v1: 'Cached instance /about payloads.',
  mockingbird_feed_capability_v1:
    'Which feeds (local/federated timelines, the three trends endpoints) each host actually serves, so we stop linking to feeds that answer 404 or 422 there. Keyed by host and by whether we held a token, because those answers genuinely differ. Refetchable, 24h TTL, records no content.',
  mockingbird_twitter_usage:
    "Retired with built-in Twitter reading (2026-12); deleted at startup by retired-keys.ts. Formerly: Daily Twitter request counts against the reader's own budget, bucketed by local calendar day. Counters only — resetting them loses nothing but the day's tally.",
  mockingbird_article_quota:
    "Daily counts of reader article fetches by free/Plus tier and successful expansions against the free limit, bucketed by local calendar day, plus a lifetime total of articles opened that survives the daily reset. Counters and a date only — resetting them loses today's tally and this browser's running total, not any record of what was read.",
  mockingbird_reading_tally_unsent:
    'How many article reads this browser has not yet reported to a Mawkingbird Plus account. A single number — resetting it loses at most a few reads from the account-wide total and nothing else.',
  mockingbird_first_run_preview:
    'In-flight first-run state: the server the preview seeded from, and which follows already existed so the seed can be removed cleanly. Exists only while the first-run modal is open and is deleted when it closes — a half-finished onboarding is not something to carry to another machine.',
  mockingbird_cors_proxy_usage:
    'Counts of proxied requests and failures, for the Observability page. Diagnostics, not settings — resetting them loses nothing. Deliberately counters only: no URLs, so it never records which feeds were read.',
  mockingbird_search_server_about_v1: 'Cached search-instance /about payloads.',
  mockingbird_instance_status_pages: 'Discovered instance status pages.',
  mockingbird_remote_storage_usage:
    'Last known remote storage figure from the profile service (bytes used, allowance, tier, when it was read). A cached copy of a server-side number — resetting it only blanks the display until the next sync.',
  mockingbird_mawkingbird_metrics:
    'Call counts against Mawkingbird services, split by service and by whether a paid or free token was sent. Diagnostics, not settings — resetting them loses nothing but the tally.',
  'mockingbird_api_metrics:':
    'Local API timing metrics and grouped client-error counts, one entry per instance. The trailing colon is part of the base — keys are `…metrics:<host>`.',
  mockingbird_lite_prefs:
    'Lite load-control bar and reading choices: pictures, avatars, video/audio previews, update checks, text size, line width, contrast.',
  mockingbird_outbox_send:
    'Present ("review") when posts written offline wait for the reader instead of sending on reconnect.',
  mockingbird_lite:
    'Present ("on") while this tab uses Lite (/m/); full-app links then open their Lite version. A new visit starts in the full app. A copy in localStorage (the superseded permanent flag) is only ever deleted, at start-up.',
  mockingbird_lite_offer_dismissed:
    'The reader said "Not now" to the switch-to-Lite offer; it is not made again.',
  mockingbird_outbox:
    'Posts written offline and waiting to be sent (Outbox), each tagged with the account that wrote it.',
  mockingbird_offline_app:
    'Present ("off") when the reader removed the offline copy of the app (service worker and its caches) on the Connection page.',
  mockingbird_data_saver:
    'Whether pictures in new posts wait for a tap: when the device data saver is on (absent), always, or never.',
  mockingbird_network_profile:
    'The simulated bad-network profile picked on the developer fault page. Session-only so a forgotten profile dies with the tab.',
  mockingbird_connection_history:
    'A day of connection quality at one-minute resolution (request counts, failures, latency bins, online/offline changes) for the Connection page.',
  mockingbird_api_metrics:
    'Superseded unscoped metrics blob, replaced by the per-instance keys above. Only ever deleted now; classified so lingering data is still recognised.',
  mockingbird_anonymous_home_feed:
    'Cached Anonymous home timeline. Derived from private follow data.',
  mockingbird_anonymous_feed_corpus:
    'Cached posts backing the Anonymous feed. Derived from private follow data.',
  mockingbird_raindrop_credentials:
    'Legacy key from the superseded Raindrop OAuth flow. Only ever deleted now, never written; listed so it is classified if it lingers.',
  mockingbird_oauth_signup:
    'In-flight Mastodon OAuth for a sign-up that returns (prompt=create): client secret, PKCE verifier and state, shared across tabs because the confirmation email opens a new one. Consumed by the callback; ignored after two hours. Carries created: true so the returning account is sent to account setup.',
  mastodon_mock_oauth_app:
    'In-flight Mastodon OAuth attempt: client secret, PKCE verifier and state.',
  mockingbird_tab_account:
    'Which account this tab last acted as (kind plus a short hash, never a token), so a tab that reloads as a different account pauses writes until the reader chooses.',
  mockingbird_app_mode:
    'Which app mode (Mastodon, RSS or Video) the top menu is showing in this tab.',
  mockingbird_login_next:
    'Which mini-app page a Bluesky sign-in returns to, carried across the OAuth redirect; consumed by the callback.',
  mockingbird_bsky_connector_return:
    'Which page a Bluesky connector OAuth link returns to (the connection page or a mini-app embedding it); consumed by the callback.',
  mockingbird_twitter_archive_handoff:
    'A read Twitter archive (contacts only) carried across the Mastodon sign-in redirect; consumed on return.',
  mockingbird_openrouter_key:
    'OpenRouter API key from the PKCE flow. Can spend the user’s OpenRouter credits. Shared by every account in this browser.',
  mockingbird_vault_device:
    'A coarse label for this browser, shown when a stored-connection conflict is resolved. Not a fingerprint and not derived from one.',
  mockingbird_local_ai:
    'Local AI (native only): the chosen model id and the on/off switch. The loopback endpoint is kept by the native host.',
  mockingbird_openrouter_model: 'Chosen OpenRouter model id for the prompt helpers.',
  mockingbird_openrouter_prompts:
    'User-edited prompt templates for the search and tag helpers. Only present for templates edited away from the shipped default.',
  mockingbird_plus_features:
    'Which Mawkingbird Plus features are switched on (CORS proxy, settings sync, trust list, client lists, RSS OPML list, test-deployment connection-key sync), and whether the one-time post-sign-in dialog has been answered. Cleared on sign-out so the next account decides for itself.',
  mockingbird_config_sync:
    'Remote configuration URL, check cadence, last verified hash, and check timestamp. Operational sync state is never included in a portable config.',
  mockingbird_profile_sync:
    'Mawkingbird Plus settings-sync state: whether sync is on, the last ETag and revision seen, whether local edits are unpushed, and any persistent failure. Never synced itself — a document that described its own sync position would be describing the wrong browser the moment it arrived.',
  mockingbird_profile_list_copy:
    "Which Mawkingbird accounts have been offered the one-time copy of this browser's client lists to Plus storage. Records only that the question was asked, never the answer — declining keeps the copy available on demand, so a stored 'no' would have nothing to gate.",
  mockingbird_profile_writer:
    'A random per-browser id, so a sync conflict can say "your other browser" rather than "someone". Not a fingerprint and not derived from anything: eight random characters, sent only inside the user\'s own settings document.',
  mockingbird_openrouter_pkce_verifier: 'PKCE verifier for the in-flight OpenRouter authorization.',
  mockingbird_openrouter_oauth_state: 'Anti-CSRF state for the in-flight OpenRouter authorization.',
  mockingbird_dropbox_token: 'Short-lived Dropbox online access token.',
  mockingbird_dropbox_pkce_verifier: 'PKCE verifier for the in-flight Dropbox authorization.',
  mockingbird_dropbox_oauth_state: 'Anti-CSRF state for the in-flight Dropbox authorization.',
  mockingbird_blogger_token: 'Short-lived Google access token.',
  mockingbird_blogger_blog: 'Chosen Blogger blog (id, name, address) and the profile-feed opt-in.',
  mockingbird_blogger_client_id: "The user's own Google OAuth client id, overriding the build's.",
  mockingbird_blogger_pkce_verifier: 'PKCE verifier for the in-flight Blogger authorization.',
  mockingbird_blogger_oauth_state: 'Anti-CSRF state for the in-flight Blogger authorization.',
  'mockingbird.update-recovery': 'Reload-attempt bookkeeping for post-deployment chunk recovery.',
  mockingbird_diagnostic_log:
    'Privacy-scrubbed diagnostic timeline for this tab (DiagnosticLog). Credentials and tokens are redacted before anything is written; retained only for the session.',
  mockingbird_has_bookmarks_v1:
    'Whether this reader has any bookmarks, so Home can show a "Review bookmarks" button without asking the server on every load. A true is kept indefinitely; a false expires after a day. Holds no bookmark content — only the yes/no and when it was asked.',
  mockingbird_future_tag_hints:
    'Future tags from the Feed Builder topic pages whose hashtags this reader followed, so the composer can suggest them for posts in that language. Reveals which topics the reader follows.',
};
