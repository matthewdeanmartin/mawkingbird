import { Status } from '../../platform/api/models';
import { callConnector } from './connector-client';
import { toConnectorStatus } from './connector-adapter';
import { WirePage } from './connector-types';
import type { PairedConnector } from './connector-store';

/** Posts asked for per page. The protocol caps a page at 100. */
export const CONNECTOR_PAGE_SIZE = 40;

export interface ConnectorPage {
  statuses: Status[];
  /** Null when the connector says there are no more pages. */
  next: string | null;
}

/**
 * One GetTimeline page from one connector, adapted.
 *
 * Loaded on demand by ConnectorProvider so the client and adapter stay out of
 * every bundle until a connector is actually paired and Home asks for posts.
 */
export async function readTimelinePage(
  connector: PairedConnector,
  cursor: string,
  signal?: AbortSignal,
): Promise<ConnectorPage> {
  const page = await callConnector<WirePage>(
    connector,
    'GetTimeline',
    { cursor, limit: CONNECTOR_PAGE_SIZE },
    signal,
  );
  const ctx = { key: connector.key, badge: connector.info.badge };
  const statuses = (Array.isArray(page.posts) ? page.posts : [])
    .slice(0, 100)
    .map((post) => toConnectorStatus(post, ctx))
    .filter((status): status is Status => status !== null);
  const next = typeof page.nextCursor === 'string' && page.nextCursor ? page.nextCursor : null;
  // A cursor that does not move would page forever.
  return { statuses, next: next === cursor ? null : next };
}
