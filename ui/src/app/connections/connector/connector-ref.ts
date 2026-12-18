import type { Status } from '../../platform/api/models';

/**
 * What a card needs to label, link or later act on a connector post.
 *
 * Its own tiny module because the status card imports it, and the status card
 * is in every bundle; the adapter is not.
 */
export interface ConnectorRef {
  connector: string;
  badge: string;
  postId: string;
  accountId: string;
}

/** The ConnectorRef on a status, or null when it is not a connector post. */
export function connectorRef(
  status: Pick<Status, 'provider' | 'providerRef'>,
): ConnectorRef | null {
  if (status.provider !== 'connector') return null;
  const ref = status.providerRef as Partial<ConnectorRef> | undefined;
  return ref && typeof ref.connector === 'string' && typeof ref.badge === 'string'
    ? (ref as ConnectorRef)
    : null;
}
