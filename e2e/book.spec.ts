import { expect, test, type Page } from '@playwright/test';
import demo from '../bootstrap/demo-user.json' with { type: 'json' };

// Every test signs in through Zitadel's own login page as the demo user stack-up created.
async function signIn(page: Page) {
  await page.goto('/');
  await page.getByRole('link', { name: 'Sign in' }).click();
  await page.getByRole('textbox', { name: 'Login Name' }).fill(demo.username);
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('textbox', { name: 'Password' }).fill(demo.password);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
}

// Each test owns a window of dates of its own, far from the others', and cancels what it held.
function window(slot: number, nights = 2) {
  const day = (offset: number) => {
    const d = new Date(Date.now() + offset * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  };
  const start = 60 + slot * 30;
  return { checkIn: day(start), checkOut: day(start + nights) };
}

async function holdStay(page: Page, checkIn: string, checkOut: string) {
  await page.getByLabel('Check-in').fill(checkIn);
  await page.getByLabel('Check-out').fill(checkOut);
  await page.getByRole('button', { name: 'Hold this stay' }).click();
}

test.describe('book', () => {
  test.describe.configure({ mode: 'serial' });

  test.afterEach(async ({ page }) => {
    await page.goto('/trips');
    if (!(await page.getByRole('button', { name: 'Sign out' }).isVisible())) return;
    const cancel = page.getByRole('button', { name: /^Cancel / });
    while ((await cancel.count()) > 0) {
      await cancel.first().click();
      await expect(page).toHaveURL(/\/trips$/);
    }
  });

  test('@book @signin sending a signed-out visitor to Book lands on the sign-in page', async ({ page }) => {
    await page.goto('/destinations/aruba');
    await page.getByRole('link', { name: 'Book Casa Divi' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Welcome Back!' })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Login Name' })).toBeVisible();
  });

  test('@book @signin My trips asks a signed-out visitor to sign in', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'My trips' }).click();
    await expect(page.getByRole('textbox', { name: 'Login Name' })).toBeVisible();
  });

  test('@book @signin signing in shows who you are, and signing out hides it', async ({ page }) => {
    await signIn(page);
    await expect(page.getByRole('navigation', { name: 'Main' })).toContainText(demo.username);
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
  });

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

  test('@book @stay refuses a check-out before check-in', async ({ page }) => {
    const { checkIn, checkOut } = window(1);
    await signIn(page);
    await page.goto('/book/aruba/casa-divi');
    await holdStay(page, checkOut, checkIn);
    await expect(page.getByRole('alert')).toContainText('Check-out must be after check-in.');
    await page.goto('/trips');
    await expect(page.getByText('No trips yet.')).toBeVisible();
  });

  test('@book @stay refuses a second stay on nights already held', async ({ page }) => {
    const first = window(2, 4);
    await signIn(page);
    await page.goto('/book/grand-canyon/rimstone-lodge');
    await holdStay(page, first.checkIn, first.checkOut);
    await expect(page).toHaveURL(/\/trips/);

    await page.goto('/book/lake-louise/larch-hollow');
    await holdStay(page, first.checkIn, first.checkOut);
    await expect(page.getByRole('alert')).toContainText('You already hold a stay on some of those nights.');
  });

  test('@book @stay cancelling a stay removes it from My trips', async ({ page }) => {
    const { checkIn, checkOut } = window(3);
    await signIn(page);
    await page.goto('/book/aruba/sol-y-brisa');
    await holdStay(page, checkIn, checkOut);
    await page.getByRole('button', { name: `Cancel Sol y Brisa, ${checkIn} to ${checkOut}` }).click();
    await expect(page.getByText('No trips yet.')).toBeVisible();
  });
});
