import { expect, holdStay, test } from './support';

const cancelButton = (resort: string, stay: { checkIn: string; checkOut: string }) =>
  `Cancel stay at ${resort}, ${stay.checkIn} to ${stay.checkOut}`;

test.describe('my trips', () => {
  test('@book @trips lists stays in the order of their check-in dates', async ({ page, stayDates }) => {
    const later = stayDates(2, 10);
    const earlier = stayDates(2);
    await page.goto('/book/aruba/sol-y-brisa');
    await holdStay(page, later);
    await page.goto('/book/fiji/reef-house');
    await holdStay(page, earlier);
    // The traveller's other stays (other tests, running now) are in the list too; these two are the ones named by date.
    const mine = page.getByRole('listitem').filter({ hasText: new RegExp(`${earlier.checkIn} to|${later.checkIn} to`) });
    await expect(mine.getByRole('heading', { level: 2 })).toHaveText(['Reef House, Fiji', 'Sol y Brisa, Aruba']);
  });

  test('@book @trips shows the nights and about what the stay costs', async ({ page, stayDates }) => {
    const stay = stayDates(3);
    await page.goto('/book/aruba/casa-divi');
    await holdStay(page, stay);
    await expect(page.getByRole('listitem').filter({ hasText: `${stay.checkIn} to ${stay.checkOut}` })).toContainText('3 nights, about $795');
  });

  test('@book @trips says a stay was held only once, not on the next visit', async ({ page, stayDates }) => {
    const stay = stayDates(1);
    await page.goto('/book/lake-louise/glacier-point-lodge');
    await holdStay(page, stay);
    await expect(page.getByRole('status')).toHaveText('Stay held. Nothing was charged.');
    await expect(page.getByRole('listitem').filter({ hasText: `${stay.checkIn} to ${stay.checkOut}` })).toContainText('1 night,');
    await page.getByRole('link', { name: 'My trips' }).click();
    await expect(page.getByRole('status')).toHaveCount(0);
  });

  test('@book @cancel cancelling a stay removes it from My trips', async ({ page, stayDates }) => {
    const stay = stayDates(2);
    await page.goto('/book/aruba/sol-y-brisa');
    await holdStay(page, stay);
    const trip = page.getByRole('listitem').filter({ hasText: `${stay.checkIn} to ${stay.checkOut}` });
    await expect(trip).toHaveCount(1);
    await page.getByRole('button', { name: cancelButton('Sol y Brisa', stay) }).click();
    await expect(trip).toHaveCount(0);
  });

  test('@book @cancel cancelling one stay leaves the other, and frees its nights', async ({ page, stayDates }) => {
    const a = stayDates(3);
    const b = stayDates(2, 20);
    await page.goto('/book/fiji/vale-lagoon');
    await holdStay(page, a);
    await page.goto('/book/aruba/palmera-cove');
    await holdStay(page, b);
    await page.getByRole('button', { name: cancelButton('Vale Lagoon', a) }).click();
    const tripOn = (stay: { checkIn: string; checkOut: string }) =>
      page.getByRole('listitem').filter({ hasText: `${stay.checkIn} to ${stay.checkOut}` });
    await expect(tripOn(a)).toHaveCount(0);
    await expect(tripOn(b)).toContainText('Palmera Cove, Aruba');

    await page.goto('/book/grand-canyon/rimstone-lodge');
    await holdStay(page, a);
    await expect(tripOn(a)).toContainText('Rimstone Lodge, Grand Canyon');
    await expect(tripOn(b)).toBeVisible();
  });
});
