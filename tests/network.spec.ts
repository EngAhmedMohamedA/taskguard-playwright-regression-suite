import { test, expect } from '../fixtures';

test('tasks page shows No tasks yet for an empty API response @regression', async ({ page }) => {
  await page.route('**/api/tasks', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    await route.fulfill({ status: 200, json: [] });
  });
  await page.goto('/tasks');
  await expect(page.getByText('No tasks yet', { exact: true })).toBeVisible();
});

test('server error shows an alert with Try again @regression', async ({ page }) => {
  await page.route('**/api/tasks', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    await route.fulfill({ status: 500, json: { error: 'Internal Server Error' } });
  });
  await page.goto('/tasks');
  const alert = page.getByRole('alert');
  await expect(alert).toBeVisible();
  await expect(alert.getByRole('button', { name: 'Try again' })).toBeVisible();
});

test('network failure shows the same error alert with Try again @regression', async ({ page }) => {
  await page.route('**/api/tasks', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    await route.abort('failed');
  });
  await page.goto('/tasks');
  const alert = page.getByRole('alert');
  await expect(alert).toBeVisible();
  await expect(alert.getByText('Could not load tasks.')).toBeVisible();
  await expect(alert.getByRole('button', { name: 'Try again' })).toBeVisible();
});

test('slow API response shows Loading tasks before the list @regression', async ({ page }) => {
  await page.route('**/api/tasks', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    await new Promise((resolve) => setTimeout(resolve, 700));
    await route.fulfill({
      status: 200,
      json: [{ id: 9001, title: 'Slow task one', description: 'Arrives after the delay', priority: 'high', dueDate: '2030-12-01', done: false }],
    });
  });
  await page.goto('/tasks');
  const loading = page.getByText('Loading tasks...', { exact: true });
  await expect(loading).toBeVisible();
  await expect(page.getByRole('list', { name: 'Tasks' }).getByText('Slow task one')).toBeVisible();
  await expect(loading).toBeHidden();
});
