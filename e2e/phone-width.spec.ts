import { demo, expect, signedOut, test } from './support';
import type { Page } from '@playwright/test';

// A phone is 390 px wide. Nothing may scroll sideways, and the masthead (wordmark, links, email, Sign out) fits.
test.use({ viewport: { width: 390, height: 844 } });

async function expectNoSidewaysScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

test.describe('phone width', () => {
  test.describe('signed out', () => {
    test.use({ storageState: signedOut });

    test('@browse @phone fits the home page and a destination', async ({ page }) => {
      for (const path of ['/', '/destinations/fiji']) {
        await page.goto(path);
        await expect(page.getByRole('link', { name: 'Sign in' })).toBeInViewport({ ratio: 1 });
        await expectNoSidewaysScroll(page);
      }
    });
  });

  test('@browse @phone fits the masthead, with the email, on every page a traveller uses', async ({ page }) => {
    for (const path of ['/', '/destinations/fiji', '/book/fiji/reef-house', '/trips']) {
      await page.goto(path);
      const nav = page.getByRole('navigation', { name: 'Main' });
      await expect(nav.getByText(demo.username)).toBeInViewport({ ratio: 1 });
      await expect(nav.getByRole('button', { name: 'Sign out' })).toBeInViewport({ ratio: 1 });
      await expectNoSidewaysScroll(page);
    }
  });
});
