import { expect, findStay, holdStay, test } from './support';

// Casa Divi has one room and Palmera Cove three (src/data/destinations.ts). The guest is a second traveller,
// so these are stays by different people on the same resort.
const full = 'That resort is full on some of those nights.';

test.describe('availability', () => {
  test('@book @availability refuses a stay when the resort is full, whoever holds the other', async ({ page, guestPage, stayDates }) => {
    const stay = stayDates(3);
    await page.goto('/book/aruba/casa-divi');
    await holdStay(page, stay);
    await expect(page).toHaveURL(/\/trips/);

    await guestPage.goto('/book/aruba/casa-divi');
    await holdStay(guestPage, stay);
    await expect(guestPage.getByRole('alert')).toContainText(full);
    await guestPage.goto('/trips');
    await expect(guestPage.getByRole('listitem').filter({ hasText: stay.checkIn })).toHaveCount(0);
  });

  test('@book @availability refuses a stay that overlaps one full night, though the others are free', async ({ page, guestPage, stayDates }) => {
    const held = stayDates(3);
    const overlapping = { checkIn: stayDates(1, 2).checkIn, checkOut: stayDates(1, 6).checkOut };
    await page.goto('/book/aruba/casa-divi');
    await holdStay(page, held);

    await guestPage.goto('/book/aruba/casa-divi');
    await holdStay(guestPage, overlapping);
    await expect(guestPage.getByRole('alert')).toContainText(full);
  });

  test('@book @availability allows a stay that begins the day another guest leaves', async ({ page, guestPage, stayDates }) => {
    const first = stayDates(2);
    const second = stayDates(2, 2);
    await page.goto('/book/aruba/casa-divi');
    await holdStay(page, first);

    await guestPage.goto('/book/aruba/casa-divi');
    await holdStay(guestPage, second);
    await expect(guestPage).toHaveURL(/\/trips/);
    await expect(guestPage.getByRole('listitem').filter({ hasText: `${second.checkIn} to ${second.checkOut}` })).toContainText('Casa Divi');
  });

  test('@book @availability takes a stay while a room is left, and counts the rooms down', async ({ page, guestPage, stayDates }) => {
    const first = stayDates(3);
    const second = stayDates(3, 1);
    const palmera = (p: typeof page) => p.getByRole('listitem').filter({ hasText: 'Palmera Cove' });

    await page.goto('/book/aruba/palmera-cove');
    await holdStay(page, first);
    await guestPage.goto('/');
    await findStay(guestPage, second);
    await expect(palmera(guestPage)).toContainText('2 rooms left');

    await guestPage.goto('/book/aruba/palmera-cove');
    await holdStay(guestPage, second);
    await expect(guestPage).toHaveURL(/\/trips/);
    await page.goto('/');
    await findStay(page, second);
    await expect(palmera(page)).toContainText('1 room left');
  });

  test('@book @availability gives the room back when its guest cancels', async ({ page, guestPage, stayDates }) => {
    const stay = stayDates(2);
    await page.goto('/book/aruba/casa-divi');
    await holdStay(page, stay);
    await page.getByRole('button', { name: `Cancel stay at Casa Divi, ${stay.checkIn} to ${stay.checkOut}` }).click();
    await expect(page.getByRole('listitem').filter({ hasText: `${stay.checkIn} to ${stay.checkOut}` })).toHaveCount(0);

    await guestPage.goto('/book/aruba/casa-divi');
    await holdStay(guestPage, stay);
    await expect(guestPage).toHaveURL(/\/trips/);
  });
});
