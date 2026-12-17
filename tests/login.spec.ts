import { test, expect } from '../fixtures';

test.describe('logged-out login checks', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('login form shows labeled fields to a logged-out member @smoke', async ({ page }) => {
    await page.goto('/login');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  });

  test('wrong password shows Invalid email or password @regression', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('member@taskguard.test');
    await page.getByLabel('Password').fill('WrongPass999');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert')).toHaveText('Invalid email or password');
    await expect(page).toHaveURL(/\/login$/);
  });
});
