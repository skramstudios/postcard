import { expect, signedOut, test, bannerText } from './support';

test.use({ storageState: signedOut });

const destinations = [
  { name: 'Aruba', resorts: ['Palmera Cove', 'Casa Divi', 'Sol y Brisa'] },
  { name: 'Fiji', resorts: ['Vale Lagoon', 'Reef House', 'Moana Ridge'] },
  { name: 'Grand Canyon', resorts: ['Rimstone Lodge', 'Juniper Station', 'Copper Mesa Inn'] },
  { name: 'Lake Louise', resorts: ['Larch Hollow', 'Glacier Point Lodge'] },
];

test.describe('browse', () => {
  test('@browse @home lists the four destinations', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Places worth writing home about');
    for (const { name } of destinations) {
      await expect(page.getByRole('link', { name: new RegExp(`^${name},`) })).toBeVisible();
    }
    await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(4);
  });

  test('@browse @banner shows the demo banner on the home page', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText(bannerText, { exact: true })).toBeVisible();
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

  for (const d of destinations) {
    test(`@browse @destination ${d.name} shows its resorts and the banner`, async ({ page }) => {
      await page.goto('/');
      await page.getByRole('link', { name: new RegExp(`^${d.name},`) }).click();
      await expect(page.getByRole('heading', { level: 1, name: d.name })).toBeVisible();
      await expect(page.getByText(bannerText, { exact: true })).toBeVisible();
      await expect(page.getByRole('heading', { level: 3 })).toHaveText(d.resorts);
      await expect(page.getByRole('img', { name: new RegExp(d.name) })).toBeVisible();
    });
  }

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

  test('@browse @destination an unknown destination is a 404', async ({ page }) => {
    const response = await page.goto('/destinations/atlantis');
    expect(response?.status()).toBe(404);
  });
});
