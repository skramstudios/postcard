import { defineConfig } from '@playwright/test';
import { baseURL } from './e2e/stack';

export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/global-setup.ts',
  // One worker by default: one browser working through the suite as a single CI job would. Every test owns its
  // data (its own dates, cleaned up by the test), so `--workers 4` on one stack passes, and so does the split
  // `./ops.sh e2e 1/4`, which divides the tests across shards.
  fullyParallel: true,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list']],
  use: { baseURL, locale: 'en-US', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
