import type { Locator } from '@playwright/test';

export class TaskItem {
  readonly root: Locator;
  readonly title: Locator;
  readonly doneCheckbox: Locator;
  readonly deleteButton: Locator;

  constructor(root: Locator) {
    this.root = root;
    this.title = root.getByTestId('task-title');
    this.doneCheckbox = root.getByRole('checkbox', { name: 'Done' });
    this.deleteButton = root.getByRole('button', { name: 'Delete' });
  }
}
