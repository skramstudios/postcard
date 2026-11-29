import { expect, test } from '@playwright/test';
import { cancelLeftovers, holdStay, signIn, window } from './support';

test.describe('my trips', () => {
  test.afterEach(async ({ page }) => cancelLeftovers(page));

  test('@book @trips lists stays in the order of their check-in dates', async ({ page }) => {
    const later = window(6, 2, 10);
    const earlier = window(6, 2);
    await signIn(page);
    await page.goto('/book/aruba/sol-y-brisa');
    await holdStay(page, later.checkIn, later.checkOut);
    await page.goto('/book/fiji/reef-house');
    await holdStay(page, earlier.checkIn, earlier.checkOut);
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Reef House, Fiji', 'Sol y Brisa, Aruba']);
  });

  test('@book @trips shows the nights and about what the stay costs', async ({ page }) => {
    const { checkIn, checkOut } = window(7, 3);
    await signIn(page);
    await page.goto('/book/aruba/casa-divi');
    await holdStay(page, checkIn, checkOut);
    await expect(page.getByRole('listitem').filter({ hasText: `${checkIn} to ${checkOut}` })).toContainText('3 nights, about $795');
  });

  test('@book @trips says a stay was held only once, not on the next visit', async ({ page }) => {
    const { checkIn, checkOut } = window(8, 1);
    await signIn(page);
    await page.goto('/book/lake-louise/glacier-point-lodge');
    await holdStay(page, checkIn, checkOut);
    await expect(page.getByText('Stay held. Nothing was charged.')).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: `${checkIn} to ${checkOut}` })).toContainText('1 night,');
    await page.getByRole('link', { name: 'My trips' }).click();
    await expect(page.getByText('Stay held. Nothing was charged.')).toBeHidden();
  });
});
