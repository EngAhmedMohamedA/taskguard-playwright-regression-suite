import { test as base, expect, request, type APIRequestContext } from '@playwright/test';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Required environment variable ${name} is not set`);
  return value;
}

const test = base.extend<{ api: APIRequestContext }>({
  api: async ({ baseURL }, use) => {
    if (!baseURL) throw new Error('Playwright baseURL is not configured');
    const context = await request.newContext({ baseURL });
    const login = await context.post('/login', {
      form: {
        email: required('TASKGUARD_MEMBER_EMAIL'),
        password: required('TASKGUARD_MEMBER_PASSWORD'),
      },
      maxRedirects: 0,
    });
    expect(login.status()).toBe(302);
    await use(context);
    await context.dispose();
  },
});

test('tasks API rejects unauthenticated requests', async ({ request }) => {
  const response = await request.get('/api/tasks');
  expect(response.status()).toBe(401);
});

test('tasks API rejects an unsupported priority', async ({ api }) => {
  const response = await api.post('/api/tasks', {
    data: { title: 'Invalid task', priority: 'urgent' },
  });
  expect(response.status()).toBe(400);
  expect(await response.json()).toEqual({ error: 'Priority must be low, medium or high' });
});

test('tasks API creates, reads, updates and deletes a task', async ({ api }) => {
  const created = await api.post('/api/tasks', {
    data: {
      title: `API regression ${Date.now()}`,
      description: 'Created by the API regression suite',
      priority: 'high',
      dueDate: '2030-12-31',
    },
  });
  expect(created.status()).toBe(201);
  const task = await created.json() as { id: number; title: string; done: boolean };
  expect(task.title).toContain('API regression');
  expect(task.done).toBe(false);

  try {
    const read = await api.get(`/api/tasks/${task.id}`);
    expect(read.status()).toBe(200);
    expect((await read.json()).id).toBe(task.id);

    const updated = await api.patch(`/api/tasks/${task.id}`, { data: { done: true } });
    expect(updated.status()).toBe(200);
    expect((await updated.json()).done).toBe(true);
  } finally {
    const deleted = await api.delete(`/api/tasks/${task.id}`);
    expect(deleted.status()).toBe(204);
  }
});
