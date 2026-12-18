/**
 * The connector protocol's JSON shapes, version 1.
 *
 * The authority is `connector/proto/mawkingbird/connector/v1/connector.proto`
 * at the repository root; these are its proto-JSON forms (lowerCamelCase
 * fields, enum names as strings, absent fields omitted). A Go test there
 * decodes `fixtures/timeline.json` strictly against the proto, so a field
 * renamed on one side fails a build.
 *
 * Everything here arrives from a program the user installed, not from us, so
 * every field is optional and the adapter treats it as untrusted.
 */

export type ConnectorCapability =
  'CAPABILITY_TIMELINE' | 'CAPABILITY_ACCOUNT' | 'CAPABILITY_ACCOUNT_POSTS' | 'CAPABILITY_POST';

export type ConnectorMethod =
  'GetInfo' | 'GetTimeline' | 'GetAccount' | 'ListAccountPosts' | 'GetPost';

export interface WireInfo {
  protocolVersion?: number;
  name?: string;
  version?: string;
  network?: string;
  badge?: string;
  capabilities?: string[];
}

export interface WireAccount {
  id?: string;
  handle?: string;
  displayName?: string;
  url?: string;
  avatarUrl?: string;
  headerUrl?: string;
  bio?: string;
  followersCount?: number;
  followingCount?: number;
  postsCount?: number;
  protected?: boolean;
  createdAt?: string;
}

export type WireMediaKind =
  'MEDIA_KIND_IMAGE' | 'MEDIA_KIND_VIDEO' | 'MEDIA_KIND_GIF' | 'MEDIA_KIND_AUDIO';

export interface WireMedia {
  kind?: string;
  url?: string;
  previewUrl?: string;
  description?: string;
  width?: number;
  height?: number;
}

export interface WireLinkCard {
  url?: string;
  title?: string;
  description?: string;
  imageUrl?: string;
}

export interface WirePost {
  id?: string;
  url?: string;
  author?: WireAccount;
  createdAt?: string;
  text?: string;
  language?: string;
  sensitive?: boolean;
  spoilerText?: string;
  media?: WireMedia[];
  inReplyToPostId?: string;
  inReplyToAccountId?: string;
  repostOf?: WirePost;
  quote?: WirePost;
  repliesCount?: number;
  repostsCount?: number;
  likesCount?: number;
  card?: WireLinkCard;
}

export interface WirePage {
  posts?: WirePost[];
  nextCursor?: string;
}

/** The protocol version this client speaks. */
export const CONNECTOR_PROTOCOL_VERSION = 1;
