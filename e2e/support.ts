import { expect, type Page } from '@playwright/test';
import demo from '../bootstrap/demo-user.json' with { type: 'json' };

export const bannerText = 'Demo site, nothing is booked';
export { demo };

// Fills Zitadel's own login page as the demo user stack-up created.
export async function fillLogin(page: Page) {
  await page.getByRole('textbox', { name: 'Login Name' }).fill(demo.username);
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('textbox', { name: 'Password' }).fill(demo.password);
  await page.getByRole('button', { name: 'Next' }).click();
}

export async function signIn(page: Page) {
  await page.goto('/');
  await page.getByRole('link', { name: 'Sign in' }).click();
  await fillLogin(page);
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
}

// Every spec that writes owns a date window of its own: a slot number nobody else uses, far in the
// future. Slots below are unique across the suite, so any shard passes alone, on one stack or four.
export function day(offset: number): string {
  return new Date(Date.now() + offset * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function window(slot: number, nights = 2, startOffset = 0) {
  const start = 60 + slot * 30 + startOffset;
  return { checkIn: day(start), checkOut: day(start + nights) };
}

/** Fills the booking form. The browser's own date checks are switched off so the server's rules are what answers. */
export async function holdStay(page: Page, checkIn: string, checkOut: string) {
  await page.locator('form.stay-form').evaluate((f) => ((f as HTMLFormElement).noValidate = true));
  await page.getByLabel('Check-in').fill(checkIn);
  await page.getByLabel('Check-out').fill(checkOut);
  await page.getByRole('button', { name: 'Hold this stay' }).click();
}

/** Cancels every stay the demo user holds, so the next spec starts from nothing. */
export async function cancelLeftovers(page: Page) {
  await page.goto('/trips');
  if (!(await page.getByRole('button', { name: 'Sign out' }).isVisible())) return;
  const cancel = page.getByRole('button', { name: /^Cancel / });
  while ((await cancel.count()) > 0) {
    await cancel.first().click();
    await expect(page).toHaveURL(/\/trips$/);
  }
}
