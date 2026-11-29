import { expect, test } from '@playwright/test';
import { bannerText } from './support';

test.describe('browse home', () => {
  test('@browse @home lists the four destinations', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Places worth writing home about');
    for (const name of ['Aruba', 'Fiji', 'Grand Canyon', 'Lake Louise']) {
      await expect(page.getByRole('link', { name: new RegExp(`^${name},`) })).toBeVisible();
    }
    await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(4);
  });

  test('@browse @banner shows the demo banner on the home page', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('status')).toHaveText(bannerText);
  });

  test('@browse @navigation goes home, to a destination, and back', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /^Fiji,/ }).click();
    await expect(page).toHaveURL(/\/destinations\/fiji$/);
    await page.getByRole('link', { name: 'Back to all destinations' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Places worth writing home about');
    await page.getByRole('link', { name: 'Postcard' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('@browse @destination every resort shows a nightly price and a Book link', async ({ page }) => {
    for (const slug of ['aruba', 'fiji', 'grand-canyon', 'lake-louise']) {
      await page.goto(`/destinations/${slug}`);
      const resorts = page.getByRole('listitem').filter({ has: page.getByRole('heading', { level: 3 }) });
      const count = await resorts.count();
      expect(count).toBeGreaterThanOrEqual(2);
      await expect(resorts.getByText(/^From \$\d+ a night$/)).toHaveCount(count);
      await expect(resorts.getByRole('link', { name: /^Book / })).toHaveCount(count);
    }
  });
});
