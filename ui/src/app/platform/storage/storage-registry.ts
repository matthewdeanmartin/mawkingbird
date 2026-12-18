/**
 * The inventory of everything this app keeps in `localStorage`, classified by
 * how dangerous it is to let it leave the browser.
 *
 * The separate Cache API store `mawkingbird-dictionaries:<deployment URL>`
 * holds at most 12 public content-addressed translation responses. It is
 * refetchable bandwidth cache, contains no account data, and is never exported.
 * See i18n/dictionary-cache.ts; it is independent of the offline shell setting.
 *
 * This exists because settings export is going somewhere specific: a user
 * publishing their Mawkingbird setup as a **public gist** and pointing other
 * people at it. That makes "is this safe to write to a file?" a question with
 * two different answers, not one:
 *
 *   - Would leaking it let someone *act as me*?  → {@link Sensitivity} `secret`
 *   - Would leaking it tell someone *about me*?  → `private`
 *
 * The second is the one that is easy to get wrong. A follow list or a
 * subscribed hashtag is not a credential and never will be, but "subscribed to
 * #diabetesSufferers" published on a gist is a health disclosure the user did
 * not intend to make. Tag subscriptions, muted words, saved searches, and the
 * instance you call home are all in that category.
 *
 * Two export profiles fall out of this (see {@link EXPORT_PROFILES}):
 * `shareable` publishes `setting` only, `personal` adds `private` and
 * `content`. Nothing ever exports `secret` or `cache`.
 */

/** How sensitive one storage key's contents are. */
export type Sensitivity =
  /**
   * A credential. Leaking it lets someone act as the user. Never exported,
   * under any profile, for any reason. Access tokens, JWTs, paste edit keys.
   */
  | 'secret'
  /**
   * Not a credential, but it discloses something about the person: who they
   * follow, what they mute, which tags and feeds they read, which instance
   * they are on. Fine in a personal backup, never in something published.
   */
  | 'private'
  /**
   * Text the user wrote and has not necessarily published: drafts, local
   * posts, DMs, paste bodies. Excluded from a shareable export, and worth its
   * own opt-in even in a personal one because of the bulk.
   */
  | 'content'
  /**
   * A preference with no personal content: theme, fonts, feature flags,
   * layout, retention policy. This is the stuff worth publishing — the actual
   * payload of a "here is my setup" gist.
   */
  | 'setting'
  /**
   * Refetchable data held only to avoid a request. Never exported: it is noise
   * at best, and some of it (feed corpus, instance probes) is derived from
   * `private` data anyway.
   */
  | 'cache';

export interface StorageKeySpec {
  /** The key, or its unsuffixed base when `scoped`. */
  base: string;
  /**
   * Which store it lives in. `session` keys die with the tab and are never
   * exportable regardless of sensitivity; they are inventoried so that "every
   * key is classified" is a claim about all of them, not just the durable ones.
   */
  storage: 'local' | 'session';
  /**
   * How the real key relates to `base`:
   *
   * - `none`     — the key *is* the base.
   * - `account`  — `base + accountScopeSuffix()`. Verified Mastodon scopes use
   *   provider + server origin + server-local account id; Bluesky uses its DID,
   *   and Anonymous has a fixed suffix. Importers still re-derive the suffix for
   *   the destination identity rather than trusting a raw exported key.
   * - `instance` — `base + encodeURIComponent(host)`, one entry per instance.
   *
   * Use {@link matchesKey} rather than reimplementing this comparison; a key
   * that no rule matches is treated as unregistered, and so is never exported.
   */
  suffix: 'none' | 'account' | 'instance';
  sensitivity: Sensitivity;
  /**
   * Which teardown this key belongs to, for "delete my data on the way out".
   *
   * `'anonymous'` marks data that belongs to the browser-local Anonymous session
   * *and nothing else* — so it can be erased while a saved signed-in account keeps
   * working. That is the middle option of the leave dialog, and the one most people
   * on a shared machine actually want.
   *
   * Deliberately narrow. An account-suffixed key like `mockingbird_client_lists` is
   * shared with signed-in sessions and must **not** be marked, or "delete my
   * anonymous data" would quietly take a signed-in user's lists with it. When in
   * doubt leave it unset: the key is still erased by the full wipe, which is the
   * option that promises to take everything.
   */
  group?: 'anonymous';
}

/**
 * Every localStorage key the app writes.
 *
 * Adding a key without adding it here is a bug: `storage-registry.spec.ts`
 * scans the source for `localStorage.setItem` and fails on anything unlisted,
 * so an unclassified key can never quietly reach an export.
 */
// Keep each classification's explanation in storage-registry-notes.ts. Tests
// require one per key, but phones need only the classification at runtime.
export const STORAGE_KEYS: readonly StorageKeySpec[] = [
  {
    base: 'mockingbird_native_update_notice',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_radio_playlists',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_radio_singles',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_search_last_type',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_radio_providers',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_radio_settings',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_radio_positions',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_audio_services',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_radio_catalogue',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_recent_feeds',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_feature_use',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_plus_return',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_proxy_prompt',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_proxy_paused',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },

  {
    base: 'mockingbird_home_algo',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_chat_mutuals_v1',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_algo_feed_v1',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_home_default',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'setting',
  },

  // ---- secret: credentials, never exported ----
  {
    base: 'mastodon_mock_token',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    base: 'mastodon_mock_session_tokens',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_bsky_credentials',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_bsky_identity_credentials',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_mastodon_connector_token',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_github_credentials',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'secret',
  },
  {
    // Paired local connectors: address, pairing token and last GetInfo
    // (connections/connector/connector-store.ts). The token makes it a credential.
    base: 'mockingbird_connectors',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_raindrop_token',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_mataroa_connection',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_hugo_credentials',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_gist_credentials',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_gist_profile',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_posse_queue',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_hugo_repo',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_paste_edit_keys',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_cors_proxy_key',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    // Declared as SECRET_KEY in twitter-settings.ts, deliberately split from
    // CONFIG_KEY (mockingbird_twitter) so the service choice and the probe
    // verdict stay exportable while the credential never is. Same split as
    // mockingbird_cors_proxy / mockingbird_cors_proxy_key.
    base: 'mockingbird_twitter_keys',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_shortener_keys',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'secret',
  },

  // ---- private: discloses something about the person ----
  {
    base: 'mockingbird_inbox_seen_v1',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_report_gate_v1',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mastodon_mock_sessions',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mastodon_mock_server',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_bsky_profile',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_bsky_identity_profile',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_bsky_active_identity_did',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_bsky_identity_did',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_misskey_identity_profile',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_misskey_identity_credentials',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_misskey_active_identity',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_misskey_visitor',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_misskey_visitor_follows',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_misskey_miauth_pending',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_ai_translation_budget',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_misskey_translate_offer',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_misskey_timeline',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_mastodon_connector',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_github_user',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_anonymous_account',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
    group: 'anonymous',
  },
  {
    base: 'mockingbird_anonymous_follows',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
    group: 'anonymous',
  },
  {
    base: 'mockingbird_anonymous_bookmarks',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
    group: 'anonymous',
  },
  {
    base: 'mockingbird_anonymous_lists',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
    group: 'anonymous',
  },
  {
    base: 'mockingbird_anonymous_tags',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
    group: 'anonymous',
  },
  {
    base: 'mockingbird_video_feeds',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_watch_queue',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_watch_party',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_last_published',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_blog_history',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_blog_prefs',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_rss_feeds',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_rss_read',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_reader_annotations',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_article_observed_failures',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_reader_library',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_rss_starred',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_cors_proxy',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_paste_service',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_shortener',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_twitter',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_twitter_follows',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_nitter_host',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_trusted_accounts',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_proxy_consent',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_shortener_proxy_consent',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_saved_searches',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_recent_searches',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_submitted_reports',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_local_moderation',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_anonymous_moderation',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
    group: 'anonymous',
  },
  {
    base: 'mockingbird_muted_posts',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_eliza_following',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_rail_profile',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_chat_read',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_announcement_views',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_dismissed_announcements',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_house_ad_clicks',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
    // Not 'setting': it is a record of what the user did, not a preference, so it
    // has no business in a "here is my setup" gist even though it is dull.
  },
  {
    base: 'mockingbird_route_log',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
    // Route shapes only (ids are sanitized out), but "which parts of the app do
    // I use, and for how long" is still a description of the person's habits —
    // exactly the sort of dull-looking thing that has no place in a public gist.
  },

  // ---- content: text the user wrote ----
  {
    base: 'mockingbird_drafts',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'content',
  },
  {
    base: 'mockingbird_draft_versions',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'content',
  },
  {
    base: 'mockingbird_compose_autosave',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'content',
  },
  {
    base: 'mockingbird_pastes',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'content',
  },
  {
    base: 'mockingbird_short_links',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'content',
  },
  {
    // Replaces mockingbird_eliza_dm and mockingbird_eliza_notifications, which
    // held the same thing under a bot-specific name before conversations became
    // a general store. `content` is inherited from both, and is right for the
    // same reason: these are messages the user wrote, in full.
    base: 'mockingbird_conversations',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'content',
  },
  {
    base: 'mockingbird_local_posts',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'content',
  },
  {
    base: 'mockingbird_write_workspace',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'content',
  },

  // ---- setting: the publishable payload ----
  {
    base: 'mockingbird_menu_indicator_preferences',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_menu_indicator_state',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_reply_read_at',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_client_prefs',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_catch_up',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_discovery_window',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_usage_today',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_house_ads',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_default_visibility',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_hidden_providers',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_just_my_server',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_people_lists',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_feature_flags',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_credential_lifetime',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_pkm_vocabulary',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_rss_feed_limit',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'setting',
    // Deliberately NOT private, unlike mockingbird_rss_feeds beside it: a count
    // of how many feeds to fetch says nothing about which ones. Splitting them
    // is what lets the number be shared while the subscriptions are not.
  },
  {
    base: 'mockingbird_anonymous_preferences',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
    group: 'anonymous',
  },
  {
    base: 'mockingbird_search_server_v1',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_translation_preference',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_private_likes',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_connector_mymemory',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_connector_apertium',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_translation_pairs_cache',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_post_history',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_private_follows',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_pseudonymity',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_onboarding_app',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_account_setup',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_onboarding_account',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_client_lists',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_tag_bundles',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_translation_usage',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_search_server_rejects_v1',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_follow_nudge_dismissed',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mastodon_mock_account_mode',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_screen_share',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_analytics_owner',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mastodon_mock_anonymous_implicit',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },

  // ---- cache: refetchable, never exported ----
  {
    base: 'mastodon_mock_server_index',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_server_about_v1',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_feed_capability_v1',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_twitter_usage',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
    // Same reasoning as mockingbird_cors_proxy_usage below: counters only, no
    // URLs and no handles, so it never records what was read.
  },
  {
    base: 'mockingbird_article_quota',
    storage: 'local',
    suffix: 'none',
    // Counts and a date, nothing else. Deliberately *not* a list of what was
    // expanded: which articles someone read is exactly the kind of fact the
    // `private` tier exists for, and not recording it at all is better than
    // classifying it correctly.
    sensitivity: 'cache',
  },
  {
    // The count of local reads a supporter's account has not accepted yet.
    //
    // One integer, never a list. There is nothing to retry individually — the
    // service takes a count — and a queue of what someone read is precisely the
    // reading history this feature refuses to build.
    base: 'mockingbird_reading_tally_unsent',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_first_run_preview',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_cors_proxy_usage',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_search_server_about_v1',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_instance_status_pages',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_remote_storage_usage',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_mawkingbird_metrics',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
    // Counters only, and deliberately no paths: which endpoint of the account
    // service was called can imply what the person was doing with their
    // account, and a usage tally has no need to know. Same reasoning as
    // mockingbird_cors_proxy_usage.
  },
  {
    base: 'mockingbird_api_metrics:',
    storage: 'local',
    suffix: 'instance',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_lite_prefs',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_outbox_send',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_lite',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_lite_offer_dismissed',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_outbox',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'content',
    // Unpublished post text, like drafts. Entries carry their account scope and
    // are only ever sent from that account; one key keeps a queued post visible
    // after an account switch instead of silently orphaning it.
  },
  {
    base: 'mockingbird_offline_app',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_data_saver',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_network_profile',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_connection_history',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
    // Counts and timing bins per minute, no URLs or places — but a day of
    // "when was this person online" is a description of their habits, the
    // same reasoning as the route log.
  },
  {
    base: 'mockingbird_api_metrics',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_anonymous_home_feed',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
    group: 'anonymous',
  },
  {
    base: 'mockingbird_anonymous_feed_corpus',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
    group: 'anonymous',
  },
  {
    base: 'mockingbird_raindrop_credentials',
    storage: 'local',
    suffix: 'account',
    sensitivity: 'secret',
  },

  {
    base: 'mockingbird_oauth_signup',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'secret',
  },

  // ---- sessionStorage: dies with the tab, never exported ----
  {
    base: 'mastodon_mock_oauth_app',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_tab_account',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_app_mode',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_login_next',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_bsky_connector_return',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_twitter_archive_handoff',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    // Unscoped on purpose, unlike every other credential here. An LLM key
    // belongs to the human, not to a Mastodon persona: it is the same key
    // whether you are signed in as your main, your alt, or Anonymous, so
    // scoping it would only mean reconnecting once per identity. The knock-on
    // is that per-account data deletion (Signed-in accounts) does not remove
    // it — which is the intended behavior, and pinned by a spec.
    base: 'mockingbird_openrouter_key',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    // Not a credential, and deliberately coarse: the platform word from the user
    // agent and nothing else. It exists so a vault conflict can say "your
    // OpenRouter key was updated from Windows" rather than "from another
    // device". Anything more precise would be a fingerprint, and would be no
    // more useful in the one sentence it appears in.
    base: 'mockingbird_vault_device',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_local_ai',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_openrouter_model',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_openrouter_prompts',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_plus_features',
    storage: 'local',
    suffix: 'none',
    // `setting`, unlike mockingbird_profile_sync below: these are preferences
    // that mean the same thing in every browser ("sync my trust list"), not
    // operational state about one browser's relationship with a server. So they
    // travel with the rest of the settings, and someone who answered the dialog
    // on their desktop does not answer it again on their laptop.
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_config_sync',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_profile_sync',
    storage: 'local',
    suffix: 'none',
    // `private` rather than `setting`, for the same reason as
    // mockingbird_config_sync above: it is operational state about one browser's
    // relationship to a server, not a preference. Exporting it would carry an
    // ETag and revision that mean nothing in another browser, and would make
    // that browser think it was up to date while holding different bytes.
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_profile_list_copy',
    storage: 'local',
    // Global rather than account-scoped even though its *contents* are account
    // keys. Scoping it would key a record of "which accounts were asked" by a
    // token hash that changes on re-login, which is precisely the instability
    // the Plus account keys exist to avoid — the prompt would then reappear
    // after every sign-in.
    suffix: 'none',
    // `private` rather than `setting`: it names which accounts this browser has
    // seen, so exporting it would leak a list of the user's personas into a
    // config file meant to be shareable.
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_profile_writer',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_openrouter_pkce_verifier',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    // OpenRouter's authorize step takes no `state` parameter, so ours travels
    // inside callback_url. This is the copy we check the return against.
    base: 'mockingbird_openrouter_oauth_state',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_dropbox_token',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_dropbox_pkce_verifier',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_dropbox_oauth_state',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_blogger_token',
    storage: 'session',
    // Account-scoped, unlike the Dropbox token: a blog linked as one persona is
    // not the same person's to publish as another.
    suffix: 'account',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_blogger_blog',
    // localStorage, not session: which blog you write to and whether it shows
    // on your profile are preferences, not secrets, and re-choosing them every
    // time the tab closes would be busywork. It also lets the public profile
    // feed work with no Google session at all.
    storage: 'local',
    suffix: 'account',
    // `private`, not `setting`: a blog address names the person. It belongs in
    // a personal backup, never in a published "here is my setup" export.
    sensitivity: 'private',
  },
  {
    base: 'mockingbird_blogger_client_id',
    storage: 'local',
    // Unscoped like the OpenRouter key: a Google Cloud project belongs to the
    // human, not to whichever Mastodon persona is signed in.
    suffix: 'none',
    // A client id is public by design — it is in the bundle of every app that
    // ships one — so this is configuration, not a credential.
    sensitivity: 'setting',
  },
  {
    base: 'mockingbird_blogger_pkce_verifier',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird_blogger_oauth_state',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'secret',
  },
  {
    base: 'mockingbird.update-recovery',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_diagnostic_log',
    storage: 'session',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_has_bookmarks_v1',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'cache',
  },
  {
    base: 'mockingbird_future_tag_hints',
    storage: 'local',
    suffix: 'none',
    sensitivity: 'private',
  },
];

/** Which sensitivities each export profile includes. */
export const EXPORT_PROFILES = {
  /**
   * Safe to publish — a gist, a dotfiles repo, a link in a post. Preferences
   * only: nothing that names the user, the people they follow, what they read,
   * or anything they wrote.
   */
  shareable: ['setting'],
  /**
   * A personal backup for the user's own machines. Adds the private and
   * authored data. Still never includes a credential: connectors must be
   * re-authorized on the new machine, by design.
   */
  personal: ['setting', 'private', 'content'],
} as const satisfies Record<string, readonly Sensitivity[]>;

export type ExportProfile = keyof typeof EXPORT_PROFILES;

/** Look up a spec by its exact base. */
export function specForKey(base: string): StorageKeySpec | null {
  return STORAGE_KEYS.find((spec) => spec.base === base) ?? null;
}

/** Whether a concrete storage key (suffix and all) is described by `spec`. */
export function matchesKey(spec: StorageKeySpec, key: string): boolean {
  switch (spec.suffix) {
    case 'none':
      return key === spec.base;
    case 'account':
      // `base` alone is the logged-out scope; `base_<hash>` is a signed-in one.
      return key === spec.base || key.startsWith(`${spec.base}_`);
    case 'instance':
      return key.startsWith(spec.base);
  }
}

/**
 * Classify a concrete key as found in `localStorage`, suffix included.
 *
 * This is what an exporter must use when walking storage — never a bare `===`
 * against `base`, which silently misses every account- and instance-scoped key.
 * The longest matching base wins so that overlapping prefixes (for example
 * `mockingbird_anonymous_account` vs a hypothetical `mockingbird_anonymous_`)
 * resolve to the most specific entry.
 */
export function classifyStorageKey(key: string): StorageKeySpec | null {
  let best: StorageKeySpec | null = null;
  for (const spec of STORAGE_KEYS) {
    if (matchesKey(spec, key) && (best === null || spec.base.length > best.base.length)) {
      best = spec;
    }
  }
  return best;
}

/**
 * Whether a concrete storage key belongs in an export of this profile.
 *
 * Unregistered keys are refused — the safe default, and the reason the registry
 * is exhaustive: a key nobody classified must never reach a file the user
 * publishes just because someone forgot to think about it.
 */
export function isKeyExportable(key: string, profile: ExportProfile): boolean {
  const spec = classifyStorageKey(key);
  return (
    spec !== null &&
    spec.storage === 'local' &&
    (EXPORT_PROFILES[profile] as readonly Sensitivity[]).includes(spec.sensitivity)
  );
}

/**
 * Whether a key base may be written to an export of the given profile.
 *
 * Unregistered keys are refused. That is the safe default and the reason the
 * registry is exhaustive: a key nobody classified must never end up in a file
 * the user publishes just because someone forgot to think about it.
 */
export function isExportable(base: string, profile: ExportProfile): boolean {
  const spec = specForKey(base);
  return (
    spec !== null &&
    spec.storage === 'local' &&
    (EXPORT_PROFILES[profile] as readonly Sensitivity[]).includes(spec.sensitivity)
  );
}

/** Every key base an export of this profile should collect. */
export function exportableKeys(profile: ExportProfile): StorageKeySpec[] {
  return STORAGE_KEYS.filter(
    (spec) =>
      spec.storage === 'local' &&
      (EXPORT_PROFILES[profile] as readonly Sensitivity[]).includes(spec.sensitivity),
  );
}
