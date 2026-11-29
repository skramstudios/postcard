import { expect, test } from '@playwright/test';
import { cancelLeftovers, holdStay, signIn, window } from './support';

test.describe('book', () => {
  test.afterEach(async ({ page }) => cancelLeftovers(page));

  test('@book @stay books a stay and sees it in My trips', async ({ page }) => {
    const { checkIn, checkOut } = window(0);
    await signIn(page);
    await page.goto('/destinations/fiji');
    await page.getByRole('link', { name: 'Book Vale Lagoon' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Book Vale Lagoon' })).toBeVisible();
    await holdStay(page, checkIn, checkOut);

    await expect(page).toHaveURL(/\/trips/);
    await expect(page.getByRole('heading', { level: 1, name: 'My trips' })).toBeVisible();
    await expect(page.getByText('Stay held. Nothing was charged.')).toBeVisible();
    const trip = page.getByRole('listitem').filter({ hasText: `${checkIn} to ${checkOut}` });
    await expect(trip.getByRole('heading', { name: 'Vale Lagoon, Fiji' })).toBeVisible();
    await expect(trip).toContainText('2 nights');
  });
});
