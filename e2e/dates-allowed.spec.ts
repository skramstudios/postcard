import { expect, test } from '@playwright/test';
import { cancelLeftovers, holdStay, signIn, window } from './support';

test.describe('dates the server accepts, and the overlap it refuses', () => {
  test.afterEach(async ({ page }) => cancelLeftovers(page));

  test('@book @dates refuses a second stay on nights already held', async ({ page }) => {
    const first = window(3, 4);
    await signIn(page);
    await page.goto('/book/grand-canyon/rimstone-lodge');
    await holdStay(page, first.checkIn, first.checkOut);
    await expect(page).toHaveURL(/\/trips/);

    await page.goto('/book/lake-louise/larch-hollow');
    await holdStay(page, first.checkIn, first.checkOut);
    await expect(page.getByRole('alert')).toContainText('You already hold a stay on some of those nights.');
  });

  test('@book @dates allows a stay that starts the day another ends', async ({ page }) => {
    const first = window(4, 2);
    const second = window(4, 3, 2);
    await signIn(page);
    await page.goto('/book/aruba/palmera-cove');
    await holdStay(page, first.checkIn, first.checkOut);
    await expect(page).toHaveURL(/\/trips/);

    await page.goto('/book/fiji/moana-ridge');
    await holdStay(page, second.checkIn, second.checkOut);
    await expect(page).toHaveURL(/\/trips/);
    await expect(page.getByRole('listitem').filter({ hasText: 'Palmera Cove' })).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: 'Moana Ridge' })).toBeVisible();
  });

  test('@book @dates allows a stay of exactly 21 nights', async ({ page }) => {
    const { checkIn, checkOut } = window(5, 21);
    await signIn(page);
    await page.goto('/book/grand-canyon/copper-mesa-inn');
    await holdStay(page, checkIn, checkOut);
    await expect(page).toHaveURL(/\/trips/);
    await expect(page.getByRole('listitem').filter({ hasText: `${checkIn} to ${checkOut}` })).toContainText('21 nights');
  });
});
