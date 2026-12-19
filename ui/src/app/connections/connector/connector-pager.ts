import { Injector, WritableSignal } from '@angular/core';
import { Status } from '../../platform/api/models';
import { FeedPage } from '../provider';
import { ConnectorStore, PairedConnector } from './connector-store';
import { readTimelinePage } from './connector-timeline';
import { PLATFORM_LOCAL_CONNECTOR } from '../../platform/http/platform-http';
import type { NativeLocalConnectorCall } from '../../platform/http/connector-types';

/**
 * Pages every paired connector's timeline for one Home visit.
 *
 * Each connector keeps its own cursor; a page is one page from every
 * connector that still has more, merged newest first. A connector that fails
 * is dropped for the rest of the visit, so a stopped connector costs one
 * request per visit, not one per scroll.
 *
 * Loaded on demand by ConnectorProvider.
 */
export class ConnectorPager {
  private store: ConnectorStore;
  private native: NativeLocalConnectorCall | null;
  /** key → next cursor; '' is the first page; absent means done for this visit. */
  private cursors = new Map<string, string>();
  private started = false;

  constructor(
    injector: Injector,
    private errors: WritableSignal<string[]>,
  ) {
    this.store = injector.get(ConnectorStore);
    this.native = injector.get(PLATFORM_LOCAL_CONNECTOR);
  }

  reset(): void {
    this.cursors.clear();
    this.started = false;
  }

  async fetchPage(): Promise<FeedPage> {
    const connectors = this.store
      .enabled()
      .filter((c) => c.info.capabilities.includes('CAPABILITY_TIMELINE'));
    if (!this.started) {
      this.started = true;
      for (const c of connectors) this.cursors.set(c.key, '');
    }
    const due = connectors.filter((c) => this.cursors.has(c.key));
    if (!due.length) return { items: [], hasMore: false };

    const failures: string[] = [];
    const pages = await Promise.all(due.map((c) => this.readOne(c, failures)));
    if (failures.length) this.errors.update((errors) => [...errors, ...failures]);
    const items = pages.flat().sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    return { items, hasMore: this.cursors.size > 0 };
  }

  private async readOne(connector: PairedConnector, failures: string[]): Promise<Status[]> {
    try {
      const page = await readTimelinePage(
        connector,
        this.cursors.get(connector.key) ?? '',
        this.native,
      );
      if (page.next) this.cursors.set(connector.key, page.next);
      else this.cursors.delete(connector.key);
      return page.statuses;
    } catch (error: unknown) {
      this.cursors.delete(connector.key);
      failures.push(
        `${connector.info.network}: ${error instanceof Error ? error.message : String(error)}`,
      );
      return [];
    }
  }
}
