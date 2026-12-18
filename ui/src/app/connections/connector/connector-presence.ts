import { signal } from '@angular/core';

/**
 * Whether any paired connector could feed Home, readable without loading the
 * connector store.
 *
 * Home's provider registry asks this on every startup, Lite included, so it
 * is the only connector code those bundles carry. The store keeps it current
 * when connectors are paired, toggled or removed.
 */
export const CONNECTORS_KEY = 'mockingbird_connectors';

function read(): boolean {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(CONNECTORS_KEY) ?? '[]');
    return (
      Array.isArray(list) &&
      list.some(
        (c: { enabled?: unknown; info?: { capabilities?: unknown } } | null) =>
          c?.enabled === true &&
          Array.isArray(c.info?.capabilities) &&
          c.info.capabilities.includes('CAPABILITY_TIMELINE'),
      )
    );
  } catch {
    return false;
  }
}

export const connectorTimelinePaired = signal(read());

export function refreshConnectorPresence(): void {
  connectorTimelinePaired.set(read());
}
