import { defineConfig } from '@playwright/test';

// The stack's URL; ops.sh e2e sets it from POSTCARD_PORT.
const baseURL = process.env.POSTCARD_URL ?? `http://localhost:${process.env.POSTCARD_PORT ?? 8780}`;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list']],
  use: { baseURL, locale: 'en-US', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
