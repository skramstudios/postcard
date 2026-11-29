import { daysFromNow, expect, fillLogin, findStay, holdStay, signedOut, test } from './support';

const resort = (page: import('@playwright/test').Page, name: string) => page.getByRole('listitem').filter({ hasText: name });

test.describe('search dates', () => {
  test.describe('signed out', () => {
    test.use({ storageState: signedOut });

    test('@browse @search lists the resorts with a room for the dates', async ({ page, stayDates }) => {
      const stay = stayDates(4);
      await page.goto('/');
      await findStay(page, stay);
      await expect(page.getByRole('heading', { level: 3, name: `Available ${stay.checkIn} to ${stay.checkOut}` })).toBeVisible();
      for (const name of ['Palmera Cove', 'Casa Divi', 'Vale Lagoon', 'Rimstone Lodge', 'Glacier Point Lodge']) {
        await expect(resort(page, name)).toBeVisible();
      }
      await expect(resort(page, 'Casa Divi')).toContainText('$265 a night, 1 room left');
    });

    test('@browse @search asks for dates it can search', async ({ page, stayDates }) => {
      const { checkIn, checkOut } = stayDates();
      await page.goto('/');
      await findStay(page, { checkIn: daysFromNow(-3), checkOut: daysFromNow(-1) });
      await expect(page.getByRole('alert')).toContainText('Check-in cannot be in the past.');
      await findStay(page, { checkIn: checkOut, checkOut: checkIn });
      await expect(page.getByRole('alert')).toContainText('Check-out must be after check-in.');
    });

    test('@browse @search carries the dates through sign-in to the Book page', async ({ page, stayDates }) => {
      const stay = stayDates(2);
      await page.goto('/');
      await findStay(page, stay);
      await resort(page, 'Casa Divi').getByRole('link', { name: 'Book Casa Divi' }).click();
      await fillLogin(page);
      await expect(page.getByRole('heading', { level: 1, name: 'Book Casa Divi' })).toBeVisible();
      await expect(page.getByLabel('Check-in')).toHaveValue(stay.checkIn);
      await expect(page.getByLabel('Check-out')).toHaveValue(stay.checkOut);
    });
  });

  test('@browse @search leaves out a resort that is full on one of the nights', async ({ page, guestPage, stayDates }) => {
    const held = stayDates(3);
    await page.goto('/book/aruba/casa-divi');
    await holdStay(page, held);

    await guestPage.goto('/');
    await findStay(guestPage, { checkIn: stayDates(1, 2).checkIn, checkOut: stayDates(1, 6).checkOut });
    await expect(resort(guestPage, 'Palmera Cove')).toBeVisible();
    await expect(resort(guestPage, 'Casa Divi')).toHaveCount(0);
  });

  test('@browse @search offers a resort again from the day its last guest leaves', async ({ page, guestPage, stayDates }) => {
    const held = stayDates(2);
    await page.goto('/book/aruba/casa-divi');
    await holdStay(page, held);

    await guestPage.goto('/');
    await findStay(guestPage, stayDates(2, 2));
    await expect(resort(guestPage, 'Casa Divi')).toContainText('1 room left');
  });
});
