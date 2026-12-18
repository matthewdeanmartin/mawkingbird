// Mastodon API object shapes (the subset the UI consumes).

/**
 * Where a timeline item came from. Absent means Mastodon (the primary network).
 * Foreign providers (`providers/`) adapt their content into these same Mastodon
 * shapes and tag it, so the rest of the app renders everything identically.
 */
export type ProviderId =
  | 'mastodon'
  | 'anonymous-mastodon'
  | 'bluesky'
  | 'misskey'
  | 'rss'
  | 'paste'
  | 'blog'
  | 'twitter'
  // A paired local connector (connections/connector/, connector/PROTOCOL.md).
  | 'connector';

export interface Role {
  id: string;
  name: string;
  permissions: string;
  highlighted: boolean;
}

/** A key/value profile metadata field ("Website", "Pronouns", …). */
export interface AccountField {
  name: string;
  value: string;
  verified_at?: string | null;
}

/** Editable defaults returned in `source` on verify_credentials. */
export interface AccountSource {
  privacy: string;
  sensitive: boolean;
  language: string | null;
  note: string;
  fields: AccountField[];
  /** Default quote policy for new posts: public, followers or nobody (4.5+). */
  quote_policy?: string;
  /** Open the content-warning field in the composer by default (4.5+). */
  spoiler_field?: boolean;
}

export interface Account {
  /** Viewer-specific mutual follow supplied by a foreign provider. */
  mutual?: boolean;
  /**
   * Viewer-specific, from a provider that embeds it in every author (Bluesky's
   * `viewer`): the reader follows this account. Absent means not supplied, not
   * "no" — Mastodon accounts never carry it; ask `/relationships` instead.
   */
  viewerFollows?: boolean;
  /** As {@link viewerFollows}, the other direction: this account follows the reader. */
  followsViewer?: boolean;
  /** Mastodon: the account this one moved to, when it has. */
  moved?: Account | null;
  id: string;
  username: string;
  acct: string;
  display_name: string;
  emojis?: CustomEmoji[];
  note: string;
  url: string;
  avatar: string;
  avatar_static: string;
  header: string;
  header_static?: string;
  followers_count: number;
  following_count: number;
  statuses_count: number;
  last_status_at?: string | null;
  /**
   * When the account joined, ISO. Mastodon sends this on every account entity,
   * including the ones in `/followers` and `/following` pages — which is what
   * makes tenure-adjusted cadence (posts per day since joining) free to compute
   * in {@link ../effective-audience}. Optional because thin account objects
   * synthesised by the non-Mastodon providers don't carry it.
   */
  created_at?: string;
  bot: boolean;
  /** A group actor (Mastodon `group`; Friendica/Lemmy groups federate as these). */
  group?: boolean;
  locked: boolean;
  discoverable?: boolean | null;
  indexable?: boolean | null;
  noindex?: boolean | null;
  /** Mastodon 4.1+: the follows and followers lists are hidden from others. */
  hide_collections?: boolean | null;
  fields: AccountField[];
  /**
   * Bluesky's own verification: `verified` by a trusted verifier, or itself a
   * `verifier`. Unlike the follower-count check, this is a fact the network
   * asserts, so it shows regardless of the viewer's check-mark mode.
   */
  bsky_verification?: 'verified' | 'verifier';
  // Present on verify_credentials (CredentialAccount): the current user's role, or null.
  role?: Role | null;
  source?: AccountSource;
}

export interface MediaAttachment {
  id: string;
  type: string;
  url: string;
  preview_url: string;
  description: string | null;
  remote_url?: string | null;
  meta?: {
    original?: { width?: number; height?: number; duration?: number; aspect?: number };
    small?: { width?: number; height?: number };
    /** Author's focal point, x and y in [-1, 1], y up. */
    focus?: { x: number; y: number };
  };
}

export interface PollOption {
  title: string;
  votes_count: number;
}

export interface Poll {
  id: string;
  expires_at: string | null;
  expired: boolean;
  multiple: boolean;
  votes_count: number;
  voters_count: number;
  options: PollOption[];
  voted: boolean;
  own_votes: number[];
  // hide_totals is not serialized by the mock; totals are always returned.
}

/** A status's quote of another status (Mastodon `Quote` entity). */
export interface Quote {
  // pending | accepted | rejected | revoked | deleted | unauthorized
  state: string;
  // The quoted status, or null when it is not visible (e.g. revoked).
  quoted_status: Status | null;
}

/** `StatusMention` — a resolved @-mention inside a status. */
export interface Mention {
  id: string;
  username: string;
  acct: string;
  url: string;
}

/** Link preview metadata supplied with a Mastodon status. */
export interface PreviewCard {
  url: string;
  title: string;
  description: string;
  type: 'link' | 'photo' | 'video' | 'rich' | string;
  author_name?: string;
  author_url?: string;
  provider_name: string;
  provider_url?: string;
  html?: string;
  width?: number;
  height?: number;
  image: string | null;
  embed_url?: string;
  blurhash?: string | null;
}

export interface Status {
  /** Read from a browser-local follow; never serialized into a published post. */
  privateFollow?: boolean;
  /** Absent = Mastodon. Foreign statuses use namespaced ids (e.g. "rss:…"). */
  provider?: ProviderId;
  /** Opaque handle the owning provider needs for interactions (uri/cid etc.). */
  providerRef?: unknown;
  id: string;
  /** ActivityPub id: the same on every server, unlike `id`. Absent on synthetic posts. */
  uri?: string;
  /**
   * Set on a reply read from the post's own server that the reader's server has
   * not seen yet (parity item 8): the origin host, for the label. Actions on it
   * resolve it through the home server first.
   */
  originServer?: string;
  created_at: string;
  edited_at: string | null;
  content: string;
  emojis?: CustomEmoji[];
  spoiler_text: string;
  visibility: string;
  url: string | null;
  account: Account;
  reblog: Status | null;
  quote: Quote | null;
  in_reply_to_id: string | null;
  /**
   * Who this post replies to. Mastodon sends it alongside `in_reply_to_id`, and
   * it is the only way to know *whom* a reply was to without fetching the parent
   * — which is what makes "top conversation partner" free over a post sample.
   * Optional: foreign providers don't supply it.
   */
  in_reply_to_account_id?: string | null;
  replies_count: number;
  reblogs_count: number;
  favourites_count: number;
  /** Times this post was quoted: Mastodon 4.5 and newer, and Bluesky's `quoteCount`. */
  quotes_count?: number;
  favourited: boolean;
  reblogged: boolean;
  bookmarked: boolean;
  muted: boolean;
  pinned: boolean;
  sensitive: boolean;
  poll: Poll | null;
  quote_approval_policy: string | null;
  /**
   * Mastodon 4.5+: who may quote this post, and what that means for the viewer.
   * `current_user` is 'denied' when the author does not allow you to quote it,
   * and 'manual' when your quote waits for the author's approval.
   */
  quote_approval?: {
    automatic?: string[];
    manual?: string[];
    current_user?: 'automatic' | 'manual' | 'denied' | 'unknown';
  } | null;
  /** ISO 639 language code Mastodon detected/declared for the post. Nullable. */
  language?: string | null;
  media_attachments: MediaAttachment[];
  /** Preview card for a link in the post. Absent on providers that do not supply one. */
  card?: PreviewCard | null;
  /** The app the post was made with (nullable; absent on some providers). */
  application?: { name: string; website?: string | null } | null;
  /** Optional: not every provider supplies it, but Mastodon (and the mock) do. */
  mentions?: Mention[];
  /**
   * Hashtags in the post, as `{ name, url }`. Mastodon and the mock both send
   * them, which is why a tag profile costs no extra requests; foreign providers
   * generally don't, so treat absence as "unknown", not "none".
   */
  tags?: { name: string; url: string }[];
  /**
   * The viewer's content filters this status matched, computed by the server
   * (Mastodon 4.0+). Clients must apply them: `warn` collapses the post,
   * `hide` drops it. Absent on foreign providers and older servers.
   */
  filtered?: FilterResult[];
  /**
   * RSS only: whether `content` is the feed's full article body
   * (`content:encoded` / Atom `<content>`) rather than a teaser
   * (`<description>` / `<summary>`). Reader mode uses this to suppress or
   * relabel "Fetch article" — see `providers/article/article-target.ts`.
   * Undefined on every non-RSS provider.
   */
  rssFullContent?: boolean;
  /**
   * Emoji reactions, most used first. Misskey only today; absent on networks
   * that have a single like instead. Read-only display until reacting ships.
   */
  reactions?: StatusReaction[];
}

/** One emoji reaction on a post and how many people chose it. */
export interface StatusReaction {
  /** A Unicode emoji, or a custom emoji's `:shortcode:`. */
  name: string;
  /**
   * What to send to react with this one, when the reader can: the Unicode
   * emoji, or `:name:` for a custom emoji of the reader's own server. Absent
   * for another server's custom emoji, which cannot be reused.
   */
  key?: string;
  count: number;
  /** Image for a custom emoji; null for Unicode. */
  url: string | null;
  /** Whether the signed-in reader chose this one. */
  me: boolean;
}

/** One matched filter on a status (`Status.filtered[]`). */
export interface FilterResult {
  filter: {
    id: string;
    title: string;
    context: FilterContext[];
    expires_at: string | null;
    filter_action: FilterAction;
  };
  keyword_matches: string[] | null;
  status_matches: string[] | null;
}

/** A single edit-history snapshot (`GET /api/v1/statuses/{id}/history`). */
export interface StatusEdit {
  content: string;
  spoiler_text: string;
  sensitive: boolean;
  created_at: string;
  account: Account;
  media_attachments: MediaAttachment[];
  poll: Poll | null;
}

export interface StatusSource {
  id: string;
  text: string;
  spoiler_text: string;
}

/** Result of `POST /api/v1/statuses/{id}/translate`. */
export interface Translation {
  poll?: { id: string; options: { title: string }[] } | null;
  content: string;
  spoiler_text: string;
  detected_source_language: string;
  provider: string;
}

/** Options accepted by the composer's status-create path. */
export interface ComposeOptions {
  quoteApprovalPolicy?: string;
  muteNotifications?: boolean;
  inReplyToId?: string;
  /** Quote another status (Mastodon 4.5+ `quoted_status_id`). */
  quotedStatusId?: string;
  visibility?: string;
  spoilerText?: string;
  sensitive?: boolean;
  mediaIds?: string[];
  poll?: PollDraft;
  /** ISO datetime; when ≥ ~5 min out the server schedules instead of posting. */
  scheduledAt?: string;
  /** ISO 639-1 language for the post; omitted lets the server auto-detect. */
  language?: string;
}

/**
 * A status waiting to be published (`/api/v1/scheduled_statuses`). `params`
 * echoes the create-request fields rather than a rendered Status.
 */
export interface ScheduledStatus {
  id: string;
  scheduled_at: string;
  params: {
    text: string;
    visibility?: string;
    spoiler_text?: string | null;
    sensitive?: boolean | null;
    in_reply_to_id?: string | null;
    poll?: { options: string[] } | null;
  };
  media_attachments: MediaAttachment[];
}

/** A poll being composed (UI-side), serialized to `poll[...]` params. */
export interface PollDraft {
  options: string[];
  expiresIn: number;
  multiple: boolean;
}

export interface Context {
  ancestors: Status[];
  descendants: Status[];
}

export interface Relationship {
  blocked_by?: boolean;
  domain_blocking?: boolean;
  id: string;
  following: boolean;
  followed_by: boolean;
  requested: boolean;
  blocking: boolean;
  muting: boolean;
  /** Whether boosts/retweets from this followed account appear in home. */
  showing_reblogs?: boolean;
  /** The viewer's private note about this account (Mastodon account notes). */
  note?: string;
  /** Whether the viewer features this account on their own profile. */
  endorsed?: boolean;
  /** Languages of theirs that reach Home; null = all (Mastodon follow option). */
  languages?: string[] | null;
}

/** One year of a server-generated annual report. `data` varies by `schema_version`. */
export interface AnnualReport {
  year: number;
  schema_version?: number | null;
  share_url?: string | null;
  data: Record<string, unknown> | null;
}

/** `GET /api/v1/annual_reports` and `.../:year`: reports plus the entities they mention. */
export interface AnnualReports {
  annual_reports: AnnualReport[];
  accounts: Account[];
  statuses: Status[];
}

export type AnnualReportState = 'available' | 'generating' | 'eligible' | 'ineligible';

/** The parts of `GET /api/v1/profile` (Mastodon 4.6+) this client uses. */
export interface OwnProfile {
  id: string;
  avatar: string | null;
  header: string | null;
  /** API version 9+. Absent on API version 8. */
  avatar_description?: string;
  header_description?: string;
  /** Which profile tabs visitors see (4.6). */
  show_media?: boolean;
  show_media_replies?: boolean;
  show_featured?: boolean;
  /** Sites allowed to credit this account as author on link previews. */
  attribution_domains?: string[];
}

/** `GET /api/v1/accounts/familiar_followers`: people you follow who follow `id`. */
export interface FamiliarFollowers {
  id: string;
  accounts: Account[];
}

/** The two timelines Mastodon keeps a read marker for. */
export type MarkerTimeline = 'home' | 'notifications';

/** Mastodon's Marker entity. `unread_count` is a Mastodon extension some servers send for notifications. */
export interface Marker {
  last_read_id: string;
  version: number;
  updated_at: string;
  unread_count?: number;
}

export type Markers = Partial<Record<MarkerTimeline, Marker>>;

export interface MastodonNotification {
  /** Viewer relationship supplied by the source network, when available. */
  relationship?: Relationship;
  id: string;
  type: string;
  created_at: string;
  account: Account;
  status?: Status;
  /** `moderation_warning` notifications (Mastodon 4.3+): what a moderator did to your account. */
  moderation_warning?: AccountWarning;
  /** `severed_relationships` notifications (Mastodon 4.3+): follows lost to a block or suspension. */
  event?: RelationshipSeveranceEvent;
}

/**
 * Mastodon's AccountWarning entity. The appeal itself has no REST API; it lives
 * on the server's web page `/disputes/strikes/:id`.
 */
export interface AccountWarning {
  id: string;
  /** `none` (a plain warning), `disable`, `mark_statuses_as_sensitive`, `delete_statuses`, `sensitive`, `silence` or `suspend`. */
  action: string;
  text: string;
  status_ids: string[] | null;
  target_account?: Account;
  appeal: { text: string; state: string } | null;
  created_at: string;
}

/** Mastodon's RelationshipSeveranceEvent entity. The lost-account list is the web page `/severed_relationships`. */
export interface RelationshipSeveranceEvent {
  id: string;
  /** `domain_block` (your admins blocked a server), `user_domain_block` (you did) or `account_suspension`. */
  type: string;
  purged: boolean;
  target_name: string;
  followers_count: number;
  following_count: number;
  created_at: string;
}

export interface Hashtag {
  name: string;
  url: string;
  /**
   * Usage history, when the server sends it. `/api/v2/search?type=hashtags`
   * returns Tag entities, which carry history — this type was narrower than
   * the payload. Optional because not every source populates it (the mock
   * returns an empty array, and older servers may omit it entirely).
   */
  history?: TrendingTagHistory[];
}

export interface AnnouncementReaction {
  name: string;
  count: number;
  me: boolean;
  url: string | null;
  static_url: string | null;
}

export interface Announcement {
  id: string;
  content: string;
  // Present on the admin surface; undefined on the public read endpoint.
  published?: boolean;
  starts_at: string | null;
  ends_at: string | null;
  all_day: boolean;
  published_at: string | null;
  updated_at: string | null;
  read: boolean;
  reactions: AnnouncementReaction[];
}

export interface TrendingTagHistory {
  day: string;
  uses: string;
  accounts: string;
}

export interface TrendingTag {
  id: string;
  name: string;
  url: string;
  history: TrendingTagHistory[];
}

export interface SearchResults {
  collections?: Collection[];
  accounts: Account[];
  statuses: Status[];
  hashtags: Hashtag[];
}

/** Which replies a Mastodon list timeline shows. */
export type ListRepliesPolicy = 'followed' | 'list' | 'none';

/** Every list reply policy, Mastodon's default (`list`) first. */
export const LIST_REPLIES_POLICIES: readonly ListRepliesPolicy[] = ['list', 'followed', 'none'];

export interface UserList {
  id: string;
  title: string;
  exclusive?: boolean;
  replies_policy?: ListRepliesPolicy;
}

/** A single membership entry inside a Collection (Mastodon 4.6+). */
export interface CollectionItem {
  id: string;
  account_id: string | null;
  state: 'pending' | 'accepted';
  created_at: string;
}

/** A curated collection of accounts a user recommends (Mastodon 4.6+). */
export interface Collection {
  tag?: { name: string } | null;
  id: string;
  account_id: string;
  name: string;
  description: string;
  discoverable: boolean;
  sensitive: boolean;
  local: boolean;
  item_count: number;
  items: CollectionItem[];
  created_at: string;
  updated_at: string;
  uri: string;
  url?: string | null;
  language?: string | null;
}

/** GET /api/v1/collections/:id — the collection plus full account entities. */
export interface CollectionWithAccounts {
  collection: Collection;
  accounts: Account[];
}

/** Mock-only dev account record used by the login screen. */
export interface DevUser {
  id: string;
  username: string;
  display_name: string;
  role: string;
  access_token: string;
}

/** Per-phase row counts + timings returned by the sample-data generator. */
export interface GenerationReport {
  accounts: number;
  relationships: number;
  statuses: number;
  favourites: number;
  bookmarks: number;
  notifications: number;
  total_rows: number;
  total_seconds: number;
  rows_per_second: number;
}

export interface InstanceRule {
  id: string;
  text: string;
  hint: string;
}

/** One entry of `GET /api/v2/suggestions`. */
export interface FollowSuggestion {
  /** e.g. featured, most_followed, most_interactions, similar_to_recently_followed, friends_of_friends. */
  sources: string[];
  account: Account;
}

/** `GET /api/v1/instance/privacy_policy`. */
export interface PrivacyPolicy {
  updated_at: string;
  /** HTML. */
  content: string;
}

/** One entry of `GET /api/v1/instance/domain_blocks`. */
export interface ModeratedServer {
  /** May be partly obfuscated with `*` by the server. */
  domain: string;
  digest: string;
  severity: 'silence' | 'suspend';
  comment: string | null;
}

export interface TermsOfService {
  effective_date: string | null;
  effective: boolean;
  content: string;
  succeeded_by: string | null;
}

/** Subset of `GET /api/v2/instance` the explore page renders. */
export interface InstanceInfo {
  domain: string;
  title: string;
  description: string;
  version: string;
  usage: { users: { active_month: number } };
  thumbnail: { url: string | null };
  contact: { email: string; account: Account | null };
  rules: InstanceRule[];
  configuration?: {
    statuses?: { max_characters?: number };
    polls?: {
      max_options?: number;
      max_characters_per_option?: number;
      min_expiration?: number;
      max_expiration?: number;
    };
  };
}

/** A trending preview card (`GET /api/v1/trends/links`). */
export interface TrendLink {
  url: string;
  title: string;
  description: string;
  provider_name: string;
}

export interface CustomEmoji {
  shortcode: string;
  url: string;
  static_url: string;
  visible_in_picker: boolean;
  category?: string;
}

// --- Admin / moderation entities ---

export interface AdminAccount {
  id: string;
  username: string;
  domain: string | null;
  email: string;
  created_at: string;
  role: Role;
  confirmed: boolean;
  approved: boolean;
  disabled: boolean;
  silenced: boolean;
  suspended: boolean;
  account: Account;
}

export interface AdminReport {
  id: string;
  action_taken: boolean;
  category: string;
  comment: string;
  created_at: string;
  account: AdminAccount | null;
  target_account: AdminAccount | null;
  assigned_account: AdminAccount | null;
  statuses: Status[];
}

export interface DomainBlock {
  id: string;
  domain: string;
  severity: string;
  reject_media: boolean;
  reject_reports: boolean;
  public_comment: string | null;
  created_at: string;
}

export interface DomainAllow {
  id: string;
  domain: string;
  created_at: string;
}

export interface EmailDomainBlock {
  id: string;
  domain: string;
  created_at: string;
}

export interface CanonicalEmailBlock {
  id: string;
  canonical_email_hash: string;
}

export interface IpBlock {
  id: string;
  ip: string;
  severity: string;
  comment: string;
  created_at: string;
  expires_at: string | null;
}

/** A single zero/empty admin measure (admin/measures). */
export interface AdminMeasure {
  key: string;
  unit: string | null;
  total: string;
  human_value: string;
  previous_total: string;
  data: { date: string; value: string }[];
}

// --- Conversations (DMs) ---

export interface Conversation {
  id: string;
  unread: boolean;
  accounts: Account[];
  last_status: Status | null;
}

// --- Tags ---

/** Full Mastodon `Tag` entity (richer than the search `Hashtag`). */
export interface Tag {
  id: string;
  name: string;
  url: string;
  following: boolean;
  featuring: boolean;
  history: TrendingTagHistory[];
}

export interface FeaturedTag {
  id: string;
  name: string;
  url: string;
  statuses_count: number;
  last_status_at: string | null;
}

// --- Fault injection (mock-only control plane) ---

export interface FaultMatch {
  methods: string[] | null;
  path: string | null;
  path_regex: string | null;
}

export type FaultEffectType = 'status' | 'ratelimit' | 'latency' | 'malformed' | 'timeout';

export interface FaultEffect {
  type: FaultEffectType;
  status: number;
  body: unknown;
  headers: Record<string, string>;
  delay_ms: number;
  truncate: boolean;
}

export interface FaultRule {
  id: string;
  match: FaultMatch;
  effect: FaultEffect;
  remaining: number | null;
}

/** Shape POSTed to create a fault rule (mirrors FaultStore.add's input). */
export interface FaultRuleDraft {
  match: {
    methods?: string[];
    path?: string;
    path_regex?: string;
  };
  effect: {
    type: FaultEffectType;
    status?: number;
    body?: unknown;
    headers?: Record<string, string>;
    delay_ms?: number;
    truncate?: boolean;
  };
  count?: number;
}

// --- OAuth (full authorization-code flow) ---

export interface OAuthApp {
  id: string;
  name: string;
  website: string | null;
  redirect_uri: string;
  redirect_uris: string[];
  client_id: string;
  client_secret: string;
  vapid_key: string;
  scopes: string[];
}

export interface OAuthTokenResponse {
  access_token: string;
  token_type: string;
  scope: string;
  created_at: number;
}

// --- Filters (v2) ---

export interface FilterKeyword {
  id: string;
  keyword: string;
  whole_word: boolean;
}

export interface FilterStatus {
  id: string;
  status_id: string;
}

export type FilterContext = 'home' | 'notifications' | 'public' | 'thread' | 'account';
export type FilterAction = 'warn' | 'hide';

export interface ContentFilter {
  id: string;
  title: string;
  context: FilterContext[];
  expires_at: string | null;
  filter_action: FilterAction;
  keywords: FilterKeyword[];
  statuses: FilterStatus[];
}

/** Draft keyword rows sent as `keywords_attributes` when creating a filter. */
export interface FilterKeywordDraft {
  keyword: string;
  whole_word: boolean;
}

// --- Preferences (`/api/v1/preferences`, read-only) ---

export interface Preferences {
  'posting:default:visibility': string;
  'posting:default:sensitive': boolean;
  'posting:default:language': string | null;
  'reading:expand:media': string;
  'reading:expand:spoilers': boolean;
}

// --- Mock-only settings (`/api/v1/_mock/settings` and friends) ---

export interface AppearanceSettings {
  theme: 'auto' | 'light' | 'dark';
  reduce_motion: boolean;
  disable_swiping: boolean;
  expand_spoilers: boolean;
  display_media: 'default' | 'show_all' | 'hide_all';
}

export interface EmailNotificationSettings {
  follow: boolean;
  follow_request: boolean;
  reblog: boolean;
  favourite: boolean;
  mention: boolean;
  report: boolean;
  digest: boolean;
}

export interface PostDeletionSettings {
  enabled: boolean;
  min_age_days: number;
  keep_pinned: boolean;
  keep_favourited: boolean;
  keep_media: boolean;
  keep_polls: boolean;
  min_favourites: number;
  min_reblogs: number;
}

export interface MockSettings {
  appearance: AppearanceSettings;
  email_notifications: EmailNotificationSettings;
  post_deletion: PostDeletionSettings;
}

export interface Invite {
  id: string;
  code: string;
  url: string;
  max_uses: number | null;
  uses: number;
  expires_at: string | null;
  created_at: string;
  revoked: boolean;
}

export interface AuthorizedApp {
  id: string;
  name: string;
  website: string | null;
  scopes: string[];
  last_used_at: string | null;
}

export interface ImportReport {
  type: string;
  imported: number;
  skipped: string[];
}
