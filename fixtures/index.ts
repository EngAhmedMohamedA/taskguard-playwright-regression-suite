import { test as base, expect, type Browser, type Page } from '@playwright/test';
import { TasksPage } from '../pages/TasksPage';

export type SeededTask = {
  id: number;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  dueDate: string;
  done: boolean;
};

type Fixtures = {
  tasksPage: TasksPage;
  seededTask: SeededTask;
  adminPage: Page;
  memberPage: Page;
  cleanupTitles: string[];
};

export const test = base.extend<Fixtures>({
  tasksPage: async ({ page }, use) => {
    const tasksPage = new TasksPage(page);
    await tasksPage.goto();
    await use(tasksPage);
  },

  seededTask: async ({ page }, use) => {
    const data = {
      title: `Fixture task ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      description: 'Created through the authenticated tasks API fixture',
      priority: 'medium' as const,
      dueDate: '2030-01-31',
    };
    const created = await page.request.post('/api/tasks', { data });
    if (created.status() !== 201) {
      throw new Error(`Task seeding expected HTTP 201, received ${created.status()}: ${await created.text()}`);
    }
    const task = (await created.json()) as SeededTask;
    try {
      await use(task);
    } finally {
      const deleted = await page.request.delete(`/api/tasks/${task.id}`);
      if (deleted.status() !== 204) {
        throw new Error(`Task cleanup expected HTTP 204 for task ${task.id}, received ${deleted.status()}`);
      }
    }
  },

  adminPage: async ({ browser }, use) => {
    const page = await openRolePage(browser, 'admin');
    await use(page);
    await page.context().close();
  },

  memberPage: async ({ browser }, use) => {
    const page = await openRolePage(browser, 'member');
    await use(page);
    await page.context().close();
  },

  cleanupTitles: async ({ page }, use) => {
    const titles: string[] = [];
    await use(titles);
    const listed = await page.request.get('/api/tasks');
    if (!listed.ok()) throw new Error(`Task cleanup could not list tasks: ${listed.status()}`);
    const tasks = (await listed.json()) as Array<{ id: number; title: string }>;
    for (const task of tasks.filter((candidate) => titles.includes(candidate.title))) {
      const deleted = await page.request.delete(`/api/tasks/${task.id}`);
      if (deleted.status() !== 204) {
        throw new Error(`Task cleanup failed for "${task.title}": ${deleted.status()}`);
      }
    }
  },
});

async function openRolePage(browser: Browser, role: 'admin' | 'member'): Promise<Page> {
  const context = await browser.newContext({ storageState: `playwright/.auth/${role}.json` });
  const page = await context.newPage();
  return page;
}

export { expect };\n