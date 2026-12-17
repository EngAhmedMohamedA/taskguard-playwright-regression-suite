import { test as setup, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

function credential(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Required environment variable ${name} is not set`);
  return value;
}

for (const role of ['admin', 'member'] as const) {
  const stateFile = `playwright/.auth/${role}.json`;
  setup(`authenticate as ${role}`, async ({ page }) => {
    const email = credential(`TASKGUARD_${role.toUpperCase()}_EMAIL`);
    const password = credential(`TASKGUARD_${role.toUpperCase()}_PASSWORD`);
    await page.goto('/login');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await mkdir(dirname(stateFile), { recursive: true });
    await page.context().storageState({ path: stateFile });
  });
}
