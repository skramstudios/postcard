import { expect, test } from '@playwright/test';
import { cancelLeftovers, day, holdStay, signIn, window } from './support';

test.describe('dates the server refuses', () => {
  test.afterEach(async ({ page }) => cancelLeftovers(page));

  test('@book @dates refuses a check-out before check-in', async ({ page }) => {
    const { checkIn, checkOut } = window(1);
    await signIn(page);
    await page.goto('/book/aruba/casa-divi');
    await holdStay(page, checkOut, checkIn);
    await expect(page.getByRole('alert')).toContainText('Check-out must be after check-in.');
    await page.goto('/trips');
    await expect(page.getByText('No trips yet.')).toBeVisible();
  });

  test('@book @dates refuses a check-in in the past', async ({ page }) => {
    await signIn(page);
    await page.goto('/book/fiji/reef-house');
    await holdStay(page, day(-5), day(-3));
    await expect(page.getByRole('alert')).toContainText('Check-in cannot be in the past.');
  });
});
