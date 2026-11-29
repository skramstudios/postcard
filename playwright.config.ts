import { defineConfig } from '@playwright/test';

// The stack's URL; ops.sh e2e sets it from POSTCARD_PORT.
const baseURL = process.env.POSTCARD_URL ?? `http://localhost:${process.env.POSTCARD_PORT ?? 8780}`;

export default defineConfig({
  testDir: 'e2e',
  // One queue by default: one worker, one browser, working through the suite as a single CI job would.
  // The split is `./ops.sh e2e 1/4`; shards divide whole spec files (in name order, by test count), so the
  // files below each mix quick specs with signed-in ones. Every spec owns its data: a shard passes alone.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list']],
  use: { baseURL, locale: 'en-US', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
