import { computed, Injectable, signal } from '@angular/core';
import { ConnectorCapability } from './connector-types';
import { CONNECTORS_KEY, refreshConnectorPresence } from './connector-presence';

export { CONNECTORS_KEY };

/**
 * Connectors the user has paired with this browser.
 *
 * A connector is a program on the user's own computer (see
 * `connector/PROTOCOL.md`). Pairing stores its address and token. Both belong
 * to the person at this computer, not to a Mastodon persona, so the key is
 * browser-wide like other device-level connections.
 *
 * Only lazy code uses this store. Startup bundles ask connector-presence.ts
 * whether anything is paired, and this store keeps that answer current.
 */

/** What GetInfo said when the connector was last tested. */
export interface ConnectorInfo {
  name: string;
  network: string;
  badge: string;
  version: string;
  capabilities: ConnectorCapability[];
}

export interface PairedConnector {
  /** Short random id, stable for this pairing. Namespaces post ids: `cx:<key>:…`. */
  key: string;
  /** Loopback base URL, e.g. `http://127.0.0.1:7460`. */
  url: string;
  token: string;
  enabled: boolean;
  info: ConnectorInfo;
}

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

/**
 * The normalised base URL, or null when it is not a loopback HTTP address.
 *
 * Loopback only, by design: browsers allow a secure page to call plain
 * `http://127.0.0.1`, and block other plain-HTTP hosts. Accepting anything
 * else would produce a pairing that can only fail.
 */
export function connectorBaseUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' || !LOOPBACK_HOSTS.has(url.hostname) || !url.port) return null;
  if (url.username || url.password || url.search || url.hash) return null;
  if (url.pathname !== '/' && url.pathname !== '') return null;
  return `http://${url.hostname}:${url.port}`;
}

function newKey(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => (b % 36).toString(36)).join('');
}

function isPaired(value: unknown): value is PairedConnector {
  const c = value as Partial<PairedConnector> | null;
  return (
    !!c &&
    typeof c.key === 'string' &&
    /^[a-z0-9]{1,16}$/.test(c.key) &&
    typeof c.url === 'string' &&
    connectorBaseUrl(c.url) === c.url &&
    typeof c.token === 'string' &&
    typeof c.enabled === 'boolean' &&
    !!c.info &&
    typeof c.info.badge === 'string'
  );
}

@Injectable({ providedIn: 'root' })
export class ConnectorStore {
  private readonly list = signal<PairedConnector[]>(this.load());

  readonly all = this.list.asReadonly();
  readonly enabled = computed(() => this.list().filter((c) => c.enabled));

  get(key: string): PairedConnector | undefined {
    return this.list().find((c) => c.key === key);
  }

  /** Adds a tested connector, or replaces the token and info of one at the same URL. */
  pair(url: string, token: string, info: ConnectorInfo): PairedConnector {
    const base = connectorBaseUrl(url);
    if (!base) throw new Error('Not a loopback address');
    const existing = this.list().find((c) => c.url === base);
    const next: PairedConnector = {
      key: existing?.key ?? newKey(),
      url: base,
      token: token.trim(),
      enabled: true,
      info,
    };
    this.save([...this.list().filter((c) => c.url !== base), next]);
    return next;
  }

  setEnabled(key: string, enabled: boolean): void {
    this.save(this.list().map((c) => (c.key === key ? { ...c, enabled } : c)));
  }

  updateInfo(key: string, info: ConnectorInfo): void {
    this.save(this.list().map((c) => (c.key === key ? { ...c, info } : c)));
  }

  remove(key: string): void {
    this.save(this.list().filter((c) => c.key !== key));
  }

  private save(next: PairedConnector[]): void {
    this.list.set(next);
    if (next.length) localStorage.setItem(CONNECTORS_KEY, JSON.stringify(next));
    else localStorage.removeItem(CONNECTORS_KEY);
    refreshConnectorPresence();
  }

  private load(): PairedConnector[] {
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(CONNECTORS_KEY) ?? '[]');
      return Array.isArray(raw) ? raw.filter(isPaired) : [];
    } catch {
      return [];
    }
  }
}
