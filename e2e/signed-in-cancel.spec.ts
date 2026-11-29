import { expect, test } from '@playwright/test';
import { cancelLeftovers, holdStay, signIn, window } from './support';

test.describe('cancel', () => {
  test.afterEach(async ({ page }) => cancelLeftovers(page));

  test('@book @cancel cancelling a stay removes it from My trips', async ({ page }) => {
    const { checkIn, checkOut } = window(9);
    await signIn(page);
    await page.goto('/book/aruba/sol-y-brisa');
    await holdStay(page, checkIn, checkOut);
    await page.getByRole('button', { name: `Cancel Sol y Brisa, ${checkIn} to ${checkOut}` }).click();
    await expect(page.getByText('No trips yet.')).toBeVisible();
  });

  test('@book @cancel cancelling one stay leaves the other, and frees its nights', async ({ page }) => {
    const a = window(10, 3);
    const b = window(10, 2, 20);
    await signIn(page);
    await page.goto('/book/fiji/vale-lagoon');
    await holdStay(page, a.checkIn, a.checkOut);
    await page.goto('/book/aruba/palmera-cove');
    await holdStay(page, b.checkIn, b.checkOut);
    await page.getByRole('button', { name: `Cancel Vale Lagoon, ${a.checkIn} to ${a.checkOut}` }).click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Palmera Cove, Aruba']);

    await page.goto('/book/grand-canyon/rimstone-lodge');
    await holdStay(page, a.checkIn, a.checkOut);
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Rimstone Lodge, Grand Canyon', 'Palmera Cove, Aruba']);
  });
});
