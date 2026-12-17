import { test, expect } from '../fixtures';

test('member sees the Dashboard with the saved session @smoke', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});

test('member does not see the Users link @regression', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Users' })).toHaveCount(0);
});

test('member is denied access to the admin users page @regression', async ({ page }) => {
  await page.goto('/admin/users');
  await expect(page).toHaveURL(/\/admin\/users$/);
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
});

test('admin can open the Users page @smoke', async ({ adminPage }) => {
  await adminPage.goto('/');
  await adminPage.getByRole('link', { name: 'Users' }).click();
  await expect(adminPage.getByRole('heading', { name: 'Users' })).toBeVisible();
});

test('admin sees Users while a member is denied @regression', async ({ adminPage, memberPage }) => {
  await adminPage.goto('/admin/users');
  await memberPage.goto('/admin/users');
  await expect(adminPage.getByRole('heading', { name: 'Users' })).toBeVisible();
  await expect(memberPage.getByRole('heading', { name: 'Access denied' })).toBeVisible();
});
