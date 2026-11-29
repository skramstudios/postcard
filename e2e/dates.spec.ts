import { daysFromNow, expect, holdStay, test } from './support';

test.describe('dates', () => {
  test('@book @dates refuses a check-out before check-in', async ({ page, stayDates }) => {
    const { checkIn, checkOut } = stayDates();
    await page.goto('/book/aruba/casa-divi');
    await holdStay(page, { checkIn: checkOut, checkOut: checkIn });
    await expect(page.getByRole('alert')).toContainText('Check-out must be after check-in.');
    await page.goto('/trips');
    await expect(page.getByRole('listitem').filter({ hasText: checkOut })).toHaveCount(0);
  });

  test('@book @dates refuses a check-in in the past', async ({ page }) => {
    await page.goto('/book/fiji/reef-house');
    await holdStay(page, { checkIn: daysFromNow(-5), checkOut: daysFromNow(-3) });
    await expect(page.getByRole('alert')).toContainText('Check-in cannot be in the past.');
  });

  test('@book @dates refuses a stay longer than 21 nights', async ({ page, stayDates }) => {
    await page.goto('/book/grand-canyon/juniper-station');
    await holdStay(page, stayDates(22));
    await expect(page.getByRole('alert')).toContainText('A stay can be at most 21 nights.');
  });

  test('@book @dates asks for both dates when they are left blank', async ({ page }) => {
    await page.goto('/book/lake-louise/larch-hollow');
    await holdStay(page, { checkIn: '', checkOut: '' });
    await expect(page.getByRole('alert')).toContainText('Pick a check-in date.');
    await expect(page.getByRole('alert')).toContainText('Pick a check-out date.');
  });

  test('@book @dates allows a stay of exactly 21 nights', async ({ page, stayDates }) => {
    const { checkIn, checkOut } = stayDates(21);
    await page.goto('/book/grand-canyon/copper-mesa-inn');
    await holdStay(page, { checkIn, checkOut });
    await expect(page).toHaveURL(/\/trips/);
    await expect(page.getByRole('listitem').filter({ hasText: `${checkIn} to ${checkOut}` })).toContainText('21 nights');
  });

  test('@book @dates refuses a second stay on nights the traveller already holds', async ({ page, stayDates }) => {
    const first = stayDates(4);
    await page.goto('/book/grand-canyon/rimstone-lodge');
    await holdStay(page, first);
    await expect(page).toHaveURL(/\/trips/);

    await page.goto('/book/lake-louise/larch-hollow');
    await holdStay(page, first);
    await expect(page.getByRole('alert')).toContainText('You already hold a stay on some of those nights.');
  });

  test('@book @dates allows a stay that starts the day another ends', async ({ page, stayDates }) => {
    const first = stayDates(2);
    const second = stayDates(3, 2);
    await page.goto('/book/aruba/palmera-cove');
    await holdStay(page, first);
    await expect(page).toHaveURL(/\/trips/);

    await page.goto('/book/fiji/moana-ridge');
    await holdStay(page, second);
    await expect(page).toHaveURL(/\/trips/);
    await expect(page.getByRole('listitem').filter({ hasText: `${first.checkIn} to ${first.checkOut}` })).toContainText('Palmera Cove');
    await expect(page.getByRole('listitem').filter({ hasText: `${second.checkIn} to ${second.checkOut}` })).toContainText('Moana Ridge');
  });
});
