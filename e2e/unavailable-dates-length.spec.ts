import { expect, test } from '@playwright/test';
import { cancelLeftovers, holdStay, signIn, window } from './support';

test.describe('dates the server refuses, and blanks', () => {
  test.afterEach(async ({ page }) => cancelLeftovers(page));

  test('@book @dates refuses a stay longer than 21 nights', async ({ page }) => {
    const { checkIn, checkOut } = window(2, 22);
    await signIn(page);
    await page.goto('/book/grand-canyon/juniper-station');
    await holdStay(page, checkIn, checkOut);
    await expect(page.getByRole('alert')).toContainText('A stay can be at most 21 nights.');
  });

  test('@book @dates asks for both dates when they are left blank', async ({ page }) => {
    await signIn(page);
    await page.goto('/book/lake-louise/larch-hollow');
    await holdStay(page, '', '');
    await expect(page.getByRole('alert')).toContainText('Pick a check-in date.');
    await expect(page.getByRole('alert')).toContainText('Pick a check-out date.');
  });
});
