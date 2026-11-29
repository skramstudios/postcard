import { expect, test } from '@playwright/test';
import { bannerText } from './support';

const destinations = [
  { name: 'Aruba', resorts: ['Palmera Cove', 'Casa Divi', 'Sol y Brisa'] },
  { name: 'Fiji', resorts: ['Vale Lagoon', 'Reef House', 'Moana Ridge'] },
  { name: 'Grand Canyon', resorts: ['Rimstone Lodge', 'Juniper Station', 'Copper Mesa Inn'] },
  { name: 'Lake Louise', resorts: ['Larch Hollow', 'Glacier Point Lodge'] },
];

test.describe('browse destinations', () => {
  for (const d of destinations) {
    test(`@browse @destination ${d.name} shows its resorts and the banner`, async ({ page }) => {
      await page.goto('/');
      await page.getByRole('link', { name: new RegExp(`^${d.name},`) }).click();
      await expect(page.getByRole('heading', { level: 1, name: d.name })).toBeVisible();
      await expect(page.getByRole('status')).toHaveText(bannerText);
      await expect(page.getByRole('heading', { level: 3 })).toHaveText(d.resorts);
      await expect(page.getByRole('img', { name: new RegExp(d.name) })).toBeVisible();
    });
  }

  test('@browse @destination an unknown destination is a 404', async ({ page }) => {
    const response = await page.goto('/destinations/atlantis');
    expect(response?.status()).toBe(404);
  });
});
