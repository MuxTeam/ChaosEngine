import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4175',
    browserName: 'chromium',
    launchOptions: process.env.CI ? {} : { channel: 'chrome' },
    viewport: { width: 1440, height: 1000 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'legacy-synthetic', testMatch: 'workflow.spec.ts' },
    { name: 'judge-transport', testMatch: 'judge.spec.ts', use: { baseURL: 'http://127.0.0.1:4176' } },
  ],
  webServer: [
    { command: 'npm run dev:e2e', url: 'http://127.0.0.1:4175', reuseExistingServer: !process.env.CI, timeout: 30_000 },
    { command: 'npm run dev:e2e-judge', url: 'http://127.0.0.1:4176', reuseExistingServer: !process.env.CI, timeout: 30_000 },
  ],
});
