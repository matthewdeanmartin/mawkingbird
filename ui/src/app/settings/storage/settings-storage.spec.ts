import { AppDialogs } from '../../shell/app-dialogs';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeSuffixForToken } from '../../platform/session/account-scope';
import { SettingsStorage } from './settings-storage';
import { PLATFORM_ARCHIVE_MAINTENANCE } from '../../platform/http/platform-http';

afterEach(() => vi.restoreAllMocks());

describe('SettingsStorage', () => {
  let fixture: ComponentFixture<SettingsStorage>;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('mastodon_mock_account_mode', 'anonymous');
    localStorage.setItem('mockingbird_anonymous_follows', '[]');
    localStorage.setItem('mockingbird_rss_feeds_anonymous', '[]');
    localStorage.setItem('mockingbird_rss_feeds_other', '[]');
    localStorage.setItem(
      'mastodon_mock_sessions',
      JSON.stringify([
        {
          id: 'other',
          server: 'https://example.social',
          account: {
            id: '2',
            username: 'other',
            acct: 'other@example.social',
            display_name: 'Other',
          },
        },
      ]),
    );
    localStorage.setItem('mastodon_mock_session_tokens', JSON.stringify({ other: 'token-other' }));
    localStorage.setItem(`mockingbird_rss_feeds${scopeSuffixForToken('token-other')}`, '["saved"]');
    fixture = TestBed.createComponent(SettingsStorage);
    fixture.detectChanges();
  });

  it('inspects another saved account without switching the active account', async () => {
    const select = (fixture.nativeElement as HTMLElement).querySelector<HTMLSelectElement>(
      '[aria-label="Storage account"]',
    )!;
    select.value = 'mastodon:other';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect((fixture.nativeElement as HTMLElement).querySelector('code')?.title).toBe(
      `mockingbird_rss_feeds${scopeSuffixForToken('token-other')}`,
    );
    expect(text).toContain(
      `mockingbird_rss_feeds${scopeSuffixForToken('token-other')}`.slice(0, 30),
    );
    expect(text).not.toContain('mockingbird_anonymous_follows');
    expect(localStorage.getItem('mastodon_mock_account_mode')).toBe('anonymous');
    expect(localStorage.getItem('mastodon_mock_token')).toBeNull();
  });

  it('shows only storage belonging to the active account', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('mockingbird_anonymous_follows');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector(
        'code[title="mockingbird_rss_feeds_anonymous"]',
      ),
    ).not.toBeNull();
    expect(text).not.toContain('mockingbird_rss_feeds_other');
    expect(text).not.toContain('mastodon_mock_sessions');
  });

  it('deletes an individual account key', async () => {
    vi.spyOn(AppDialogs.prototype, 'confirm').mockResolvedValue(true);
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('[aria-label="Delete mockingbird_anonymous_follows"]')!
      .click();
    await Promise.resolve();
    expect(localStorage.getItem('mockingbird_anonymous_follows')).toBeNull();
    expect(localStorage.getItem('mastodon_mock_sessions')).toContain('other');
  });
});

describe('Native Mastodon archive', () => {
  const preview = vi.fn();
  const purge = vi.fn();
  let fixture: ComponentFixture<SettingsStorage>;
  beforeEach(async () => {
    localStorage.clear();
    localStorage.setItem(
      'mastodon_mock_sessions',
      JSON.stringify([
        {
          id: 'birds',
          server: 'https://social.example',
          account: { id: '7', username: 'birds', acct: 'birds', display_name: 'Birds' },
        },
      ]),
    );
    localStorage.setItem(
      'mastodon_mock_session_tokens',
      JSON.stringify({ birds: 'native-mastodon:birds' }),
    );
    TestBed.overrideProvider(PLATFORM_ARCHIVE_MAINTENANCE, { useValue: { preview, purge } });
    preview
      .mockReset()
      .mockResolvedValue({
        rows: 11,
        posts: 3,
        profiles: 2,
        payloadBytes: 200000,
        databaseBytes: 1073741824,
      });
    purge
      .mockReset()
      .mockResolvedValue({
        deletedRows: 11,
        beforeBytes: 1073741824,
        afterBytes: 1073741824,
        compaction: 'space',
      });
    fixture = TestBed.createComponent(SettingsStorage);
    fixture.detectChanges();
    const picker = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    picker.value = 'mastodon:birds';
    picker.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  });
  it('shows the selected account and both sizes before any deletion, and honours cancellation', async () => {
    const confirm = vi.spyOn(TestBed.inject(AppDialogs), 'confirm').mockResolvedValue(false);
    await fixture.componentInstance.reviewArchive();
    expect(preview).toHaveBeenCalledWith('native-mastodon:birds', '7');
    const [message, options] = confirm.mock.calls[0];
    expect(message).toContain('Birds');
    expect(message).toContain('3 posts, 2 profiles');
    expect(message).toContain('195.3 KB');
    expect(message).toContain('1.00 GB');
    expect(options?.danger).toBe(true);
    expect(purge).not.toHaveBeenCalled();
  });
  it('reports committed deletion separately from skipped compaction', async () => {
    vi.spyOn(TestBed.inject(AppDialogs), 'confirm').mockResolvedValue(true);
    await fixture.componentInstance.reviewArchive();
    fixture.detectChanges();
    expect(purge).toHaveBeenCalledWith('native-mastodon:birds', '7', 11, 200000);
    expect(fixture.nativeElement.textContent).toContain('Cleared 11 rows');
    expect(fixture.nativeElement.textContent).toContain('Compaction skipped');
  });
});
