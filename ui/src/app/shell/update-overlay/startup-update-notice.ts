import { Component, inject, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { MbButton } from '../../design-system/button/button';
import { PLATFORM_UPDATES } from '../../platform/http/platform-http';
import type { NativeUpdatesTransport } from '../../platform/http/connector-types';

const KEY = 'mockingbird_native_update_notice';
interface NoticeState {
  checked?: number;
  dismissed?: string;
}
function readState(): NoticeState {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export async function startupUpdate(updates: NativeUpdatesTransport | null) {
  if (!updates || navigator.onLine === false) return null;
  try {
    const claim = () => {
      const now = Date.now();
      const state = readState();
      if (
        typeof state.checked === 'number' &&
        state.checked <= now &&
        now - state.checked < 86_400_000
      )
        return false;
      localStorage.setItem(KEY, JSON.stringify({ ...state, checked: now }));
      return true;
    };
    if (!(await (navigator.locks ? navigator.locks.request(KEY, claim) : claim()))) return null;
    const result = await updates.check();
    const version = result.latest;
    const dismissed = readState().dismissed;
    if (
      !result.update_available ||
      !version ||
      !/^\d+\.\d+\.\d+$/.test(version) ||
      (typeof dismissed === 'string' &&
        /^\d+\.\d+\.\d+$/.test(dismissed) &&
        version.localeCompare(dismissed, 'en', { numeric: true }) <= 0) ||
      result.url !==
        'https://github.com/matthewdeanmartin/mawkingbird/releases/tag/native-v' + version
    )
      return null;
    return { version, url: result.url };
  } catch {
    return null;
  }
}

// i18n nativeUpdate.available: Mawkingbird Native {{version}} is available.
// i18n nativeUpdate.label: Desktop update
// i18n nativeUpdate.view: View release
// i18n nativeUpdate.dismiss: Dismiss
@Component({
  selector: 'app-startup-update-notice',
  imports: [MbButton, TranslocoPipe],
  template: `
    @if (notice(); as update) {
      <aside role="status" [attr.aria-label]="'nativeUpdate.label' | transloco">
        <span>{{ 'nativeUpdate.available' | transloco: { version: update.version } }}</span>
        <a
          mbButton
          variant="outline"
          [href]="update.url"
          target="_blank"
          rel="noopener noreferrer"
          >{{ 'nativeUpdate.view' | transloco }}</a
        >
        <button mbButton variant="link" (click)="dismiss()">
          {{ 'nativeUpdate.dismiss' | transloco }}
        </button>
      </aside>
    }
  `,
  styles: `
    aside {
      position: fixed;
      bottom: 1rem;
      inset-inline-end: 1rem;
      z-index: 1000;
      max-width: calc(100vw - 2rem);
      padding: 0.75rem;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.5rem;
      background: var(--col-bg);
      color: var(--text);
      border: 1px solid var(--border);
    }
  `,
})
export class StartupUpdateNotice {
  protected readonly notice = signal<{ version: string; url: string } | null>(null);
  constructor() {
    void startupUpdate(inject(PLATFORM_UPDATES)).then((result) => this.notice.set(result));
  }
  dismiss(): void {
    const dismissed = this.notice()?.version;
    this.notice.set(null);
    if (dismissed) {
      try {
        localStorage.setItem(KEY, JSON.stringify({ ...readState(), dismissed }));
      } catch {
        /* Storage unavailable. */
      }
    }
  }
}
