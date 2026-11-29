import { MbButton } from '../../design-system/button/button';
import { PLATFORM_ARCHIVE_MAINTENANCE } from '../../platform/http/platform-http';
import { AppDialogs } from '../../shell/app-dialogs';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AccountDataRef, inspectAccountData } from '../../accounts/account-data';
import { Auth } from '../../platform/session/auth';
import {
  clearIndexedDbStore,
  DatabaseInfo,
  IndexedDbReport,
  inspectIndexedDb,
  StoreInfo,
} from '../../observability/indexed-db-inspector';
import {
  formatBytes,
  StorageEntry,
  StorageReport,
} from '../../observability/local-storage-inspector';
import { AnonymousAccount } from '../../accounts/anonymous/anonymous-account';
import { PageDiagnostics } from '../../platform/diagnostics/page-diagnostics';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

interface StorageAccount {
  key: string;
  label: string;
  detail: string;
  scope: AccountDataRef;
  active: boolean;
}

/** Browser storage manager for every saved account plus origin-wide IndexedDB caches. */
/** English source strings; see scripts/extract-i18n.mjs. */
// i18n settings.storage.title: Local storage
// i18n settings.storage.intro: Inspect account-scoped data without switching the active account.
// i18n settings.storage.clearAccount: Clear this account
// i18n settings.storage.account: Account
// i18n settings.storage.account.aria: Storage account
// i18n settings.storage.active: (active)
// i18n settings.storage.summary: {{count}} keys · {{size}}
// i18n settings.storage.deleteKey: Delete {{key}}
// i18n settings.storage.empty: This account has no local storage.
// i18n settings.storage.idb: IndexedDB
// i18n settings.storage.idb.hint: Shared browser caches, grouped by schema category. Sizes are approximate serialized payload sizes.
// i18n settings.storage.scanning: Scanning…
// i18n settings.storage.refresh: Refresh
// i18n settings.storage.records: {{count}} records
// i18n settings.storage.unknown: unknown
// i18n settings.storage.sizeUnavailable: size unavailable
// i18n settings.storage.deleteCategory: Delete category
// i18n settings.storage.idb.empty: No IndexedDB data is stored for this site.
// i18n settings.storage.idb.scanning: Scanning IndexedDB…
// i18n nativeArchive.title: Local Mastodon archive
// i18n nativeArchive.review: Review and clear archive
// i18n nativeArchive.working: Checking archive…
// i18n nativeArchive.empty: This account’s local Mastodon archive is empty.
// i18n nativeArchive.confirmTitle: Clear local archive?
// i18n nativeArchive.confirm: Clear archive
// i18n nativeArchive.account: Clear the local Mastodon archive for {{label}} (account {{remote}} on {{server}})?
// i18n nativeArchive.counts: {{posts}} posts, {{profiles}} profiles and their local history will be cleared ({{rows}} rows, including follows, read marks and analytics).
// i18n nativeArchive.estimate: Estimated stored text and JSON for this account: {{payload}}. All accounts together use {{total}} on disk. The space freed may differ.
// i18n nativeArchive.retention: Collection can resume as you use the app. Existing migration backups and imported Twitter archives are kept.
// i18n nativeArchive.unknown: Disk size unavailable.
// i18n nativeArchive.space: Shared archive now uses {{size}}. Space freed: {{freed}}.
// i18n nativeArchive.lowSpace: Compaction skipped because free space was low or unavailable.
// i18n nativeArchive.busy: Compaction skipped because the database was busy.
// i18n nativeArchive.failed: Compaction failed.
// i18n nativeArchive.cleared: Cleared {{rows}} rows.
// i18n nativeArchive.error: Could not clear the archive. Try again.
@Component({
  selector: 'app-settings-storage',
  imports: [FormsModule, TranslocoPipe, MbButton],
  templateUrl: './settings-storage.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './settings-storage.css',
})
export class SettingsStorage {
  private readonly i18n = inject(TranslocoService);
  private readonly dialogs = inject(AppDialogs);

  private readonly destroy = inject(DestroyRef);
  private readonly archive = inject(PLATFORM_ARCHIVE_MAINTENANCE);
  protected readonly archiveBusy = signal(false);
  protected readonly archiveMessage = signal('');
  protected readonly archiveAccount = computed(() => {
    const account = this.selected();
    const scope = account?.scope;
    return this.archive &&
      account &&
      scope &&
      typeof scope === 'object' &&
      scope.kind === 'mastodon' &&
      scope.token.startsWith('native-mastodon:') &&
      scope.accountId
      ? { label: account.label, server: scope.server, handle: scope.token, remote: scope.accountId }
      : null;
  });

  async reviewArchive(): Promise<void> {
    const account = this.archiveAccount();
    if (!this.archive || !account || this.archiveBusy()) return;
    this.archiveBusy.set(true);
    this.archiveMessage.set('');
    const stillSelected = () =>
      !this.destroy.destroyed &&
      this.archiveAccount()?.handle === account.handle &&
      this.archiveAccount()?.remote === account.remote;
    try {
      const preview = await this.archive.preview(account.handle, account.remote);
      if (!stillSelected()) return;
      if (!preview.rows) {
        this.archiveMessage.set(this.i18n.translate('nativeArchive.empty'));
        return;
      }
      const warning = [
        this.i18n.translate('nativeArchive.account', {
          label: account.label,
          remote: account.remote,
          server: account.server,
        }),
        this.i18n.translate('nativeArchive.counts', {
          posts: preview.posts,
          profiles: preview.profiles,
          rows: preview.rows,
        }),
        this.i18n.translate('nativeArchive.estimate', {
          payload: formatBytes(preview.payloadBytes),
          total: formatBytes(preview.databaseBytes),
        }),
        this.i18n.translate('nativeArchive.retention'),
      ].join('\n\n');
      if (
        !(await this.dialogs.confirm(warning, {
          title: this.i18n.translate('nativeArchive.confirmTitle'),
          confirmLabel: this.i18n.translate('nativeArchive.confirm'),
          danger: true,
        })) ||
        !stillSelected()
      )
        return;
      const result = await this.archive.purge(
        account.handle,
        account.remote,
        preview.rows,
        preview.payloadBytes,
      );
      if (!stillSelected()) return;
      const space =
        result.afterBytes === null
          ? this.i18n.translate('nativeArchive.unknown')
          : this.i18n.translate('nativeArchive.space', {
              size: formatBytes(result.afterBytes),
              freed: formatBytes(Math.max(0, result.beforeBytes - result.afterBytes)),
            });
      const detail = {
        complete: '',
        space: this.i18n.translate('nativeArchive.lowSpace'),
        busy: this.i18n.translate('nativeArchive.busy'),
        failed: this.i18n.translate('nativeArchive.failed'),
      }[result.compaction];
      this.archiveMessage.set(
        [this.i18n.translate('nativeArchive.cleared', { rows: result.deletedRows }), space, detail]
          .filter(Boolean)
          .join(' '),
      );
    } catch (error) {
      if (stillSelected())
        this.archiveMessage.set(
          error && typeof error === 'object' && 'message' in error
            ? String(error.message)
            : this.i18n.translate('nativeArchive.error'),
        );
    } finally {
      this.archiveBusy.set(false);
    }
  }

  private readonly auth = inject(Auth);
  private readonly anonymous = inject(AnonymousAccount);
  private readonly diagnostics = inject(PageDiagnostics);

  protected readonly formatBytes = formatBytes;
  protected readonly accounts = computed<StorageAccount[]>(() => {
    const activeToken = this.auth.token();
    const rows = this.auth.sessions().map((session): StorageAccount => {
      const account = session.account;
      const host = (session.server ?? '').replace(/^https?:\/\//, '') || 'this server';
      return {
        key: `mastodon:${session.id}`,
        label: account?.display_name || account?.username || 'Unverified account',
        detail: account?.acct ? `@${account.acct}` : host,
        scope: {
          kind: 'mastodon',
          token: session.token,
          accountId: session.account?.id,
          server: session.server,
        },
        active: this.auth.mode() === 'mastodon' && session.token === activeToken,
      };
    });
    for (const identity of this.auth.blueskyAccounts()) {
      if (!identity.did) continue;
      rows.push({
        key: identity.key,
        label: identity.account?.display_name || identity.account?.username || 'Bluesky account',
        detail: identity.account?.acct ? `@${identity.account.acct}` : identity.did,
        scope: { kind: 'bluesky', did: identity.did },
        active:
          this.auth.mode() === 'bluesky' && this.auth.account()?.id === `bsky:${identity.did}`,
      });
    }
    rows.push({
      key: 'anonymous',
      label: 'Anonymous (local)',
      detail: `@${this.anonymous.account().acct}`,
      scope: { kind: 'anonymous' },
      active: this.auth.mode() === 'anonymous',
    });
    return rows;
  });

  protected readonly selectedAccount = signal(this.initialAccountKey());
  protected readonly storage = signal<StorageReport>(this.inspectSelectedAccount());
  protected readonly idb = signal<IndexedDbReport | null>(null);
  protected readonly idbLoading = signal(false);
  protected readonly idbError = signal('');

  constructor() {
    void this.refreshIndexedDb();
  }

  protected selectAccount(key: string): void {
    this.archiveMessage.set('');
    this.selectedAccount.set(key);
    this.storage.set(this.inspectSelectedAccount());
  }

  async deleteKey(entry: StorageEntry): Promise<void> {
    if (
      !(await this.dialogs.confirm(
        `Delete local storage key "${entry.key}"? This can't be undone.`,
      ))
    ) {
      return;
    }
    localStorage.removeItem(entry.key);
    this.storage.set(this.inspectSelectedAccount());
  }

  async clearAll(): Promise<void> {
    const entries = this.storage().entries;
    const account = this.selected();
    if (
      !entries.length ||
      !(await this.dialogs.confirm(
        `Clear all local storage for ${account?.label ?? 'this account'}? This can't be undone.`,
      ))
    ) {
      return;
    }
    for (const entry of entries) {
      localStorage.removeItem(entry.key);
    }
    if (account?.active) {
      location.reload();
    } else {
      this.storage.set(this.inspectSelectedAccount());
    }
  }

  protected async refreshIndexedDb(): Promise<void> {
    this.idbLoading.set(true);
    this.idbError.set('');
    try {
      this.idb.set(await inspectIndexedDb());
    } finally {
      this.idbLoading.set(false);
    }
  }

  protected async clearStore(database: DatabaseInfo, store: StoreInfo): Promise<void> {
    const label = this.storeLabel(database.name, store.name);
    if (
      !store.count ||
      !(await this.dialogs.confirm(
        `Delete all ${store.count} records in ${label}? This can't be undone.`,
      ))
    ) {
      return;
    }
    this.idbLoading.set(true);
    this.idbError.set('');
    try {
      await clearIndexedDbStore(database.name, store.name);
      this.idb.set(await inspectIndexedDb());
    } catch (error: unknown) {
      this.diagnostics.error('Storage', 'indexeddb-delete:error', error, {
        database: database.name,
        store: store.name,
      });
      this.idbError.set(
        error instanceof Error ? error.message : 'IndexedDB data could not be deleted.',
      );
    } finally {
      this.idbLoading.set(false);
    }
  }

  protected storeLabel(database: string, store: string): string {
    const known: Record<string, string> = {
      'mockingbird_rss/feeds': 'RSS feed cache',
      'mockingbird_rss/profile_probes': 'Checked websites (friends’ blogs)',
      'mockingbird_rss/friend_opml': 'Friends’ blogs, as OPML',
      'mockingbird_twitter/timelines': 'Twitter timeline cache',
      'mockingbird_translations/translations': 'Saved translations',
    };
    return known[`${database}/${store}`] ?? `${database} / ${store}`;
  }

  protected quotaLabel(): string {
    const quota = this.idb()?.quota;
    if (!quota || quota.usage === null) {
      return 'Browser storage usage unavailable';
    }
    return quota.quota === null
      ? `${formatBytes(quota.usage)} used`
      : `${formatBytes(quota.usage)} of ${formatBytes(quota.quota)} used`;
  }

  private initialAccountKey(): string {
    if (this.auth.mode() === 'mastodon') {
      const token = this.auth.token();
      const active = this.auth.sessions().find((session) => session.token === token);
      if (active) {
        return `mastodon:${active.id}`;
      }
    }
    if (this.auth.mode() === 'bluesky') {
      const active = this.auth
        .blueskyAccounts()
        .find((account) => account.account?.id === this.auth.account()?.id);
      if (active) return active.key;
    }
    return 'anonymous';
  }

  private selected(): StorageAccount | undefined {
    return this.accounts().find((account) => account.key === this.selectedAccount());
  }

  private inspectSelectedAccount(): StorageReport {
    const account = this.selected();
    return account ? inspectAccountData(account.scope) : { entries: [], totalBytes: 0 };
  }
}
