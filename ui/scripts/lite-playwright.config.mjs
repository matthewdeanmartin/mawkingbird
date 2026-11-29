import { defineConfig } from '@playwright/test';
import { artifactDir } from './artifacts.mjs';

export default defineConfig({
  testDir: '.',
  testMatch: 'lite-reading.browser.mjs',
  outputDir: artifactDir('lite-reading-browser'),
  forbidOnly: true,
  retries: 0,
  workers: 1,
  reporter: 'dot',
  use: {
    browserName: 'chromium',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    actionTimeout: 10_000,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
});
