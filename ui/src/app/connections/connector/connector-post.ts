import { Injector } from '@angular/core';
import { Account, Status } from '../../platform/api/models';
import { PLATFORM_LOCAL_CONNECTOR } from '../../platform/http/platform-http';
import { toConnectorAccount, toConnectorStatus } from './connector-adapter';
import { callConnector, ConnectorError } from './connector-client';
import { ConnectorStore, PairedConnector } from './connector-store';
import { WireAccount, WirePage, WirePost } from './connector-types';

/**
 * Single posts and profiles from a paired connector, for the thread and
 * profile pages. Loaded on demand, like the pager.
 *
 * Ids are the adapter's: `cx:<key>:p:<postId>` and `cx:<key>:u:<accountId>`.
 */

const ID = /^cx:([a-z0-9]{1,16}):([pu]):(.+)$/;

export function parseConnectorId(id: string): { key: string; kind: 'p' | 'u'; raw: string } | null {
  const match = ID.exec(id);
  return match ? { key: match[1], kind: match[2] as 'p' | 'u', raw: match[3] } : null;
}

function paired(injector: Injector, key: string, capability: string): PairedConnector {
  const connector = injector.get(ConnectorStore).get(key);
  if (!connector) {
    throw new ConnectorError('not-found', 'This connector is no longer paired.');
  }
  if (!connector.info.capabilities.includes(capability as never)) {
    throw new ConnectorError('unimplemented', `${connector.info.network} can't open this here.`);
  }
  return connector;
}

/** One post by its adapted id. */
export async function readConnectorPost(injector: Injector, id: string): Promise<Status> {
  const parsed = parseConnectorId(id);
  if (!parsed || parsed.kind !== 'p')
    throw new ConnectorError('not-found', 'Not a connector post.');
  const connector = paired(injector, parsed.key, 'CAPABILITY_POST');
  const reply = await callConnector<{ post?: WirePost }>(
    connector,
    'GetPost',
    { id: parsed.raw },
    injector.get(PLATFORM_LOCAL_CONNECTOR),
  );
  const status = reply.post
    ? toConnectorStatus(reply.post, {
        key: connector.key,
        badge: connector.info.badge,
        capabilities: connector.info.capabilities,
      })
    : null;
  if (!status) throw new ConnectorError('protocol', 'The connector sent an unusable post.');
  return status;
}

export interface ConnectorProfile {
  account: Account;
  statuses: Status[];
  /** Null when there are no more pages, or the connector lists no posts. */
  next: string | null;
}

/**
 * An account and its first page of posts by the account's adapted id.
 * Posts are optional: a connector may offer accounts without listing them.
 */
export async function readConnectorProfile(
  injector: Injector,
  id: string,
  cursor = '',
): Promise<ConnectorProfile> {
  const parsed = parseConnectorId(id);
  if (!parsed || parsed.kind !== 'u') {
    throw new ConnectorError('not-found', 'Not a connector account.');
  }
  const connector = paired(injector, parsed.key, 'CAPABILITY_ACCOUNT');
  const native = injector.get(PLATFORM_LOCAL_CONNECTOR);
  const ctx = {
    key: connector.key,
    badge: connector.info.badge,
    capabilities: connector.info.capabilities,
  };
  const reply = await callConnector<{ account?: WireAccount }>(
    connector,
    'GetAccount',
    { id: parsed.raw },
    native,
  );
  const account = reply.account ? toConnectorAccount(reply.account, ctx) : null;
  if (!account) throw new ConnectorError('protocol', 'The connector sent an unusable account.');
  if (!connector.info.capabilities.includes('CAPABILITY_ACCOUNT_POSTS') || account.locked) {
    return { account, statuses: [], next: null };
  }
  const page = await callConnector<WirePage>(
    connector,
    'ListAccountPosts',
    { accountId: parsed.raw, cursor, limit: 40 },
    native,
  );
  const statuses = (Array.isArray(page.posts) ? page.posts : [])
    .slice(0, 100)
    .map((post) => toConnectorStatus(post, ctx))
    .filter((status): status is Status => status !== null);
  const next = typeof page.nextCursor === 'string' && page.nextCursor ? page.nextCursor : null;
  return { account, statuses, next: next === cursor ? null : next };
}
