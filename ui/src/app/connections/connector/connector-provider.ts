import { inject, Injectable, Injector, signal } from '@angular/core';
import { defer, from, Observable, of } from 'rxjs';
import { FeedPage, FeedProvider, lastPage } from '../provider';
import { connectorTimelinePaired, refreshConnectorPresence } from './connector-presence';
import type { ConnectorPager } from './connector-pager';

/**
 * Paired connectors as one Home source.
 *
 * Linked only while at least one paired connector is enabled and offers a
 * timeline. With none paired this provider sends nothing and loads nothing:
 * the registry injects it on every startup, so it holds only the presence
 * check, and the pager, client and adapter load on the first Home page.
 */
@Injectable({ providedIn: 'root' })
export class ConnectorProvider implements FeedProvider {
  private injector = inject(Injector);
  private pager: Promise<ConnectorPager> | null = null;

  readonly id = 'connector' as const;
  readonly label = 'Connectors';
  readonly badge = '🔌 Connectors';
  readonly linked = connectorTimelinePaired.asReadonly();
  readonly errors = signal<string[]>([]);

  constructor() {
    refreshConnectorPresence();
  }

  reset(): void {
    this.errors.set([]);
    void this.pager?.then((pager) => pager.reset());
  }

  fetchPage(): Observable<FeedPage> {
    if (!this.linked()) return of(lastPage());
    return defer(() => from(this.load().then((pager) => pager.fetchPage())));
  }

  private load(): Promise<ConnectorPager> {
    this.pager ??= import('./connector-pager').then(
      (m) => new m.ConnectorPager(this.injector, this.errors),
    );
    return this.pager;
  }
}
