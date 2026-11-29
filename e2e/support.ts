import { expect, test as base, type Browser, type BrowserContext, type Page } from '@playwright/test';
import demo from '../bootstrap/demo-user.json' with { type: 'json' };
import guest from '../bootstrap/other-user.json' with { type: 'json' };
import type { Stay } from '../src/lib/booking';
import { baseURL } from './stack';

export const bannerText = 'Demo site, nothing is booked';
export { demo, guest };

type Traveller = { username: string; password: string };
type State = Awaited<ReturnType<BrowserContext['storageState']>>;
export const signedOut: State = { cookies: [], origins: [] };

/** Fills Zitadel's own login page as a traveller stack-up created. */
export async function fillLogin(page: Page, who: Traveller = demo) {
  await page.getByRole('textbox', { name: 'Login Name' }).fill(who.username);
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('textbox', { name: 'Password' }).fill(who.password);
  await page.getByRole('button', { name: 'Next' }).click();
}

/** The full sign-in, from the home page: for the tests about signing in. The rest start signed in (storageState). */
export async function signIn(page: Page, who: Traveller = demo) {
  await page.goto('/');
  await page.getByRole('link', { name: 'Sign in' }).click();
  await fillLogin(page, who);
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
}

async function signedInState(browser: Browser, who: Traveller): Promise<State> {
  // browser.newContext() inherits the running test's storageState, so say "signed out" outright.
  const context = await browser.newContext({ baseURL, storageState: signedOut });
  try {
    await signIn(await context.newPage(), who);
    return await context.storageState();
  } finally {
    await context.close();
  }
}

/** Fills the stay form on a Book page. The browser's own date checks are switched off so the server's rules answer. */
export async function holdStay(page: Page, stay: Stay) {
  await fillForm(page, 'Stay dates', stay, 'Hold this stay');
}

/** Fills the home page's search form the same way. */
export async function findStay(page: Page, stay: Stay) {
  await fillForm(page, 'Find a stay', stay, 'Show available resorts');
}

async function fillForm(page: Page, name: string, stay: Stay, button: string) {
  const form = page.getByRole('form', { name });
  await form.evaluate((f) => ((f as HTMLFormElement).noValidate = true));
  await form.getByLabel('Check-in').fill(stay.checkIn);
  await form.getByLabel('Check-out').fill(stay.checkOut);
  await form.getByRole('button', { name: button }).click();
}

const DAY_MS = 24 * 60 * 60 * 1000;
const day = (offset: number) => new Date(Date.now() + offset * DAY_MS).toISOString().slice(0, 10);
export const today = () => day(0);
export const daysFromNow = day;

// A test's stays fall in a block of dates of its own, picked at random: 64 days each, over some 7000 years, so two
// tests (in one run, or in shards started at once) hold the same resort on the same night about once in 40000 pairs.
const BLOCK_DAYS = 64;
const BLOCKS = 40_000;

/** Cancels the stays whose dates this test made, and nothing else the traveller holds. */
async function cancelOwn(page: Page, made: Stay[]) {
  await page.goto('/trips');
  for (const { checkIn, checkOut } of made) {
    const cancel = page.getByRole('button', { name: `${checkIn} to ${checkOut}` });
    while ((await cancel.count()) > 0) {
      const before = await cancel.count();
      await cancel.first().click();
      await expect(cancel).toHaveCount(before - 1);
    }
  }
}

export const test = base.extend<
  {
    /** The dates of one stay, in this test's own block; the test cancels them when it ends, pass or fail. */
    stayDates: (nights?: number, startOffset?: number) => Stay;
    /** A page signed in as the guest, the second traveller. */
    guestPage: Page;
  },
  { demoState: State; guestState: State }
>({
  // Each worker signs in once per traveller; every test's context starts from that state.
  demoState: [async ({ browser }, use) => use(await signedInState(browser, demo)), { scope: 'worker' }],
  guestState: [async ({ browser }, use) => use(await signedInState(browser, guest)), { scope: 'worker' }],
  storageState: async ({ demoState }, use) => use(demoState),

  // Depends on both travellers' pages, so it is torn down first, while they are open: the cleanup uses them.
  stayDates: async ({ page, guestPage }, use) => {
    const made: Stay[] = [];
    const block = 60 + Math.floor(Math.random() * BLOCKS) * BLOCK_DAYS;
    await use((nights = 2, startOffset = 0) => {
      const stay = { checkIn: day(block + startOffset), checkOut: day(block + startOffset + nights) };
      made.push(stay);
      return stay;
    });
    if (made.length > 0) {
      await cancelOwn(page, made);
      await cancelOwn(guestPage, made);
    }
  },

  // Playwright closes the contexts a test opens when the test ends.
  guestPage: async ({ browser, guestState }, use) => {
    const context = await browser.newContext({ baseURL, storageState: guestState });
    await use(await context.newPage());
  },
});

export { expect };
