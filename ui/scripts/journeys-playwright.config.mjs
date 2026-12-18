import { defineConfig } from '@playwright/test';
import { artifactDir } from './artifacts.mjs';
export default defineConfig({
  testDir: '.',
  testMatch: 'provider-journeys.browser.mjs',
  outputDir: artifactDir('provider-journeys'),
  forbidOnly: true,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4178',
    locale: 'en-US',
    viewport: { width: 1440, height: 1000 },
    serviceWorkers: 'block',
    actionTimeout: 7000,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
});
