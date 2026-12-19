import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { MbButton } from '../../../design-system/button/button';
import { MbControl, MbField } from '../../../design-system/field/field';
import {
  MbItemList,
  MbItemMeta,
  MbItemRow,
  MbItemTitle,
} from '../../../design-system/item-list/item-list';
import { MbContentLink } from '../../../design-system/metadata/metadata';
import { MbNotice } from '../../../design-system/notice/notice';
import { MbPageHeader } from '../../../design-system/page-header/page-header';
import { MbToolbar, MbToolbarButton } from '../../../design-system/toolbar/toolbar';
import {
  ConnectorError,
  ConnectorFailure,
  fetchConnectorInfo,
} from '../../../connections/connector/connector-client';
import {
  connectorBaseUrl,
  ConnectorStore,
  PairedConnector,
} from '../../../connections/connector/connector-store';
import { CONNECTION_SCOPE_COPY } from '../connection-catalog';
import { PLATFORM_LOCAL_CONNECTOR } from '../../../platform/http/platform-http';

/** The protocol documentation, for people writing a connector. */
export const CONNECTOR_DOCS_URL =
  'https://github.com/matthewdeanmartin/mawkingbird/blob/main/connector/PROTOCOL.md';

// i18n settings.connections.connector.title: 🔌 Connectors
// i18n settings.connections.connector.intro: Read posts from another network through a connector running on your computer.
// i18n settings.connections.connector.docs: How to write a connector
// i18n settings.connections.connector.addressLabel: Connector address
// i18n settings.connections.connector.tokenLabel: Pairing token
// i18n settings.connections.connector.pair: Pair
// i18n settings.connections.connector.paired: Paired with {{network}}.
// i18n settings.connections.connector.listLabel: Paired connectors
// i18n settings.connections.connector.actions: Actions for {{network}}
// i18n settings.connections.connector.showInHome: Show in Home
// i18n settings.connections.connector.check: Check
// i18n settings.connections.connector.remove: Remove
// i18n settings.connections.connector.checked: {{network}} is working.
// i18n settings.connections.connector.noTimeline: This connector has no timeline for Home.
// i18n settings.connections.connector.error.address: Use a 127.0.0.1 or localhost address with a port, like http://127.0.0.1:7460.
// i18n settings.connections.connector.error.unreachable: Couldn't reach the connector. Check that it is running and allows this site.
// i18n settings.connections.connector.error.timeout: The connector didn't answer in time.
// i18n settings.connections.connector.error.unauthenticated: The connector refused this pairing token.
// i18n settings.connections.connector.error.forbidden: The connector doesn't allow this site. Add {{origin}} to its allowed origins.
// i18n settings.connections.connector.error.version: This connector needs a different version of Mawkingbird.
// i18n settings.connections.connector.error.protocol: The connector's answer couldn't be read.

/** Settings → Connections → Connectors: pair, check and remove local connectors. */
@Component({
  selector: 'app-connection-connector',
  imports: [
    FormsModule,
    RouterLink,
    TranslocoPipe,
    MbButton,
    MbControl,
    MbContentLink,
    MbField,
    MbItemList,
    MbItemMeta,
    MbItemRow,
    MbItemTitle,
    MbNotice,
    MbPageHeader,
    MbToolbar,
    MbToolbarButton,
  ],
  templateUrl: './connection-connector.html',
  styleUrls: ['../connection-page.css', './connection-connector.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class ConnectionConnector {
  protected store = inject(ConnectorStore);
  private transloco = inject(TranslocoService);
  private native = inject(PLATFORM_LOCAL_CONNECTOR);

  protected readonly docsUrl = CONNECTOR_DOCS_URL;
  protected readonly scopeDetail = CONNECTION_SCOPE_COPY.browser.detail;

  protected address = signal('http://127.0.0.1:7460');
  protected token = signal('');
  protected busy = signal(false);
  protected notice = signal<string | null>(null);
  protected error = signal<string | null>(null);

  async pair(): Promise<void> {
    if (this.busy()) return;
    this.notice.set(null);
    this.error.set(null);
    const url = connectorBaseUrl(this.address());
    if (!url) {
      this.error.set(this.t('error.address'));
      return;
    }
    this.busy.set(true);
    try {
      const token = this.token().trim();
      const info = await fetchConnectorInfo({ url, token }, this.native);
      this.store.pair(url, token, info);
      this.token.set('');
      this.notice.set(this.t('paired', { network: info.network }));
    } catch (err: unknown) {
      this.error.set(this.describe(err));
    } finally {
      this.busy.set(false);
    }
  }

  async check(connector: PairedConnector): Promise<void> {
    if (this.busy()) return;
    this.notice.set(null);
    this.error.set(null);
    this.busy.set(true);
    try {
      const info = await fetchConnectorInfo(connector, this.native);
      this.store.updateInfo(connector.key, info);
      this.notice.set(this.t('checked', { network: info.network }));
    } catch (err: unknown) {
      this.error.set(`${connector.info.network}: ${this.describe(err)}`);
    } finally {
      this.busy.set(false);
    }
  }

  toggle(connector: PairedConnector): void {
    this.store.setEnabled(connector.key, !connector.enabled);
  }

  remove(connector: PairedConnector): void {
    this.store.remove(connector.key);
    this.notice.set(null);
  }

  protected hasTimeline(connector: PairedConnector): boolean {
    return connector.info.capabilities.includes('CAPABILITY_TIMELINE');
  }

  private describe(err: unknown): string {
    const failure: ConnectorFailure = err instanceof ConnectorError ? err.failure : 'protocol';
    switch (failure) {
      case 'unreachable':
      case 'timeout':
      case 'unauthenticated':
      case 'version':
        return this.t(`error.${failure}`);
      case 'forbidden':
        return this.t('error.forbidden', { origin: location.origin });
      default:
        return this.t('error.protocol');
    }
  }

  private t(key: string, params?: Record<string, string>): string {
    return this.transloco.translate<string>(`settings.connections.connector.${key}`, params);
  }
}
