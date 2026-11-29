import { expect, holdStay, test } from './support';

test.describe('book', () => {
  test('@book @stay books a stay and sees it in My trips', async ({ page, stayDates }) => {
    const stay = stayDates(2);
    await page.goto('/destinations/fiji');
    await page.getByRole('link', { name: 'Book Vale Lagoon' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Book Vale Lagoon' })).toBeVisible();
    await holdStay(page, stay);

    await expect(page).toHaveURL(/\/trips/);
    await expect(page.getByRole('heading', { level: 1, name: 'My trips' })).toBeVisible();
    await expect(page.getByRole('status')).toHaveText('Stay held. Nothing was charged.');
    const trip = page.getByRole('listitem').filter({ hasText: `${stay.checkIn} to ${stay.checkOut}` });
    await expect(trip.getByRole('heading', { name: 'Vale Lagoon, Fiji' })).toBeVisible();
    await expect(trip).toContainText('2 nights');
  });
});
