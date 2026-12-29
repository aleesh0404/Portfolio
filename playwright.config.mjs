import { defineConfig } from '@playwright/test';

const url = 'http://127.0.0.1:4173/Portfolio/';
export default defineConfig({
  testDir: './tests',
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: url,
    browserName: 'chromium',
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
  },
  webServer: { command: 'node scripts/serve.mjs', url, reuseExistingServer: false },
});
