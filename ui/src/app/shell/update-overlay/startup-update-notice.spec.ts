import { TestBed } from '@angular/core/testing';
import { afterEach, expect, it, vi } from 'vitest';
import { PLATFORM_UPDATES } from '../../platform/http/platform-http';
import { StartupUpdateNotice, startupUpdate } from './startup-update-notice';

const release = (latest: string) => ({
  latest,
  current: '0.3.0',
  update_available: true,
  notes: null,
  url: 'https://github.com/matthewdeanmartin/mawkingbird/releases/tag/native-v' + latest,
});
afterEach(() => {
  localStorage.removeItem('mockingbird_native_update_notice');
  vi.useRealTimers();
  vi.restoreAllMocks();
});
it('shows the release link and remembers dismissal across launches until a later version', async () => {
  const check = vi.fn().mockResolvedValue(release('0.4.0'));
  TestBed.configureTestingModule({
    providers: [{ provide: PLATFORM_UPDATES, useValue: { check } }],
  });
  const fixture = TestBed.createComponent(StartupUpdateNotice);
  await fixture.whenStable();
  fixture.detectChanges();
  expect(fixture.nativeElement.querySelector('a').href).toBe(release('0.4.0').url);
  fixture.nativeElement.querySelector('button').click();
  expect(await startupUpdate({ check })).toBeNull();
  expect(check).toHaveBeenCalledTimes(1);
  vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 86_400_001);
  expect(await startupUpdate({ check })).toBeNull();
  vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 86_400_001);
  check.mockResolvedValue(release('0.5.0'));
  expect((await startupUpdate({ check }))?.version).toBe('0.5.0');
});
it('skips web and offline launches, throttles network failures, and refuses a mismatched page', async () => {
  const check = vi.fn().mockRejectedValue(new Error('rate limit'));
  expect(await startupUpdate(null)).toBeNull();
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  expect(await startupUpdate({ check })).toBeNull();
  expect(check).not.toHaveBeenCalled();
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  expect(await startupUpdate({ check })).toBeNull();
  expect(await startupUpdate({ check })).toBeNull();
  expect(check).toHaveBeenCalledTimes(1);
  vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 86_400_001);
  check.mockResolvedValue({ ...release('0.4.0'), url: release('0.3.0').url });
  expect(await startupUpdate({ check })).toBeNull();
});
