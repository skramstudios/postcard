import { expect, test } from '@playwright/test';
import { cancelLeftovers, demo, fillLogin, signIn } from './support';

test.describe('sign in', () => {
  test.afterEach(async ({ page }) => cancelLeftovers(page));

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

  test('@book @signin a resort that does not exist is a 404', async ({ page }) => {
    const response = await page.goto('/book/aruba/no-such-resort');
    expect(response?.status()).toBe(404);
  });

  test('@book @signin signing in from a Book link returns to that resort', async ({ page }) => {
    await page.goto('/book/fiji/reef-house');
    await fillLogin(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Book Reef House' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  });
});
