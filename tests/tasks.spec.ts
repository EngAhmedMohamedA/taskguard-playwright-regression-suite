import { test, expect } from '../fixtures';
import { buildTask } from '../data/taskFactory';

test('member creates a task from the form and sees it in the list @smoke', async ({ tasksPage, cleanupTitles }) => {
  const task = buildTask();
  cleanupTitles.push(task.title);
  await tasksPage.createTask(task);
  const item = tasksPage.taskByTitle(task.title);
  await expect(item.title).toHaveText(task.title);
  await expect(item.doneCheckbox).not.toBeChecked();
});

test('member marks an API-seeded task as Done @smoke', async ({ tasksPage, seededTask }) => {
  await tasksPage.goto();
  const item = tasksPage.taskByTitle(seededTask.title);
  await expect(item.title).toHaveText(seededTask.title);
  await item.doneCheckbox.check();
  await expect(item.doneCheckbox).toBeChecked();
});
