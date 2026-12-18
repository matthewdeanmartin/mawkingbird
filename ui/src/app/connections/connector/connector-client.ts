import {
  CONNECTOR_PROTOCOL_VERSION,
  ConnectorCapability,
  ConnectorMethod,
  WireInfo,
} from './connector-types';
import type { ConnectorInfo } from './connector-store';

const SERVICE = 'mawkingbird.connector.v1.ConnectorService';
const TIMEOUT_MS = 15_000;
/** Ten pages of large posts is well under this; anything bigger is a broken connector. */
const MAX_BODY_BYTES = 8 * 1024 * 1024;

const CAPABILITIES: ReadonlySet<string> = new Set<ConnectorCapability>([
  'CAPABILITY_TIMELINE',
  'CAPABILITY_ACCOUNT',
  'CAPABILITY_ACCOUNT_POSTS',
  'CAPABILITY_POST',
]);

/**
 * Why a call failed, in the terms the settings page reports.
 *
 * `unreachable` covers both "not running" and "running but refused this
 * site": a browser reports a CORS refusal as the same network error, and the
 * page cannot tell them apart.
 */
export type ConnectorFailure =
  | 'unreachable'
  | 'timeout'
  | 'unauthenticated'
  | 'forbidden'
  | 'unimplemented'
  | 'not-found'
  | 'unavailable'
  | 'protocol'
  | 'version';

export class ConnectorError extends Error {
  constructor(
    readonly failure: ConnectorFailure,
    message: string,
  ) {
    super(message);
    this.name = 'ConnectorError';
  }
}

export interface ConnectorTarget {
  url: string;
  token: string;
}

const CODES: Record<string, ConnectorFailure> = {
  unauthenticated: 'unauthenticated',
  permission_denied: 'forbidden',
  unimplemented: 'unimplemented',
  not_found: 'not-found',
  unavailable: 'unavailable',
  resource_exhausted: 'unavailable',
  deadline_exceeded: 'timeout',
};

/**
 * One Connect unary call over JSON: `POST <url>/<service>/<method>`.
 *
 * Plain `fetch`, not HttpClient: no app interceptor should see this request,
 * and the connector's token must never pick up a Mastodon bearer on the way.
 */
export async function callConnector<T>(
  target: ConnectorTarget,
  method: ConnectorMethod,
  body: object,
  signal?: AbortSignal,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  let response: Response;
  try {
    response = await fetch(`${target.url}/${SERVICE}/${method}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${target.token}`,
        'Content-Type': 'application/json',
        'Connect-Protocol-Version': '1',
        'Connect-Timeout-Ms': String(TIMEOUT_MS),
      },
      body: JSON.stringify(body),
      signal: controller.signal,
      credentials: 'omit',
      redirect: 'error',
      cache: 'no-store',
    });
  } catch {
    if (controller.signal.aborted && !signal?.aborted) {
      throw new ConnectorError('timeout', 'The connector took too long to answer.');
    }
    throw new ConnectorError('unreachable', 'Could not reach the connector.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }

  const text = await response.text();
  if (text.length > MAX_BODY_BYTES) {
    throw new ConnectorError('protocol', 'The connector sent too much data.');
  }
  let json: unknown;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    throw new ConnectorError('protocol', 'The connector sent something that is not JSON.');
  }
  if (!response.ok) {
    const err = json as { code?: unknown; message?: unknown } | null;
    const code = typeof err?.code === 'string' ? err.code : '';
    const message = typeof err?.message === 'string' ? err.message.slice(0, 300) : '';
    const failure =
      CODES[code] ??
      (response.status === 401
        ? 'unauthenticated'
        : response.status === 403
          ? 'forbidden'
          : 'protocol');
    throw new ConnectorError(failure, message || `HTTP ${response.status}`);
  }
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    throw new ConnectorError('protocol', 'The connector sent an unexpected answer.');
  }
  return json as T;
}

/** GetInfo, validated into what the store keeps. */
export async function fetchConnectorInfo(target: ConnectorTarget): Promise<ConnectorInfo> {
  const info = await callConnector<WireInfo>(target, 'GetInfo', {});
  if (info.protocolVersion !== CONNECTOR_PROTOCOL_VERSION) {
    throw new ConnectorError(
      'version',
      `The connector speaks protocol version ${String(info.protocolVersion ?? 'unknown')}.`,
    );
  }
  const text = (value: unknown, max: number) =>
    typeof value === 'string' ? value.trim().slice(0, max) : '';
  const network = text(info.network, 60);
  const name = text(info.name, 80) || network;
  if (!network) throw new ConnectorError('protocol', 'The connector did not name its network.');
  return {
    name,
    network,
    badge: text(info.badge, 16) || network.slice(0, 16),
    version: text(info.version, 40),
    capabilities: (info.capabilities ?? []).filter((c): c is ConnectorCapability =>
      CAPABILITIES.has(c),
    ),
  };
}
