import type { Locator, Page } from '@playwright/test';
import { TaskItem } from '../components/TaskItem';
import type { TaskData } from '../data/taskFactory';

export class TasksPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly titleInput: Locator;
  readonly descriptionInput: Locator;
  readonly prioritySelect: Locator;
  readonly dueDateInput: Locator;
  readonly addTaskButton: Locator;
  readonly taskList: Locator;
  readonly emptyState: Locator;
  readonly loadingMessage: Locator;
  readonly errorAlert: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Tasks' });
    this.titleInput = page.getByLabel('Task title');
    this.descriptionInput = page.getByLabel('Description');
    this.prioritySelect = page.getByLabel('Priority');
    this.dueDateInput = page.getByLabel('Due date');
    this.addTaskButton = page.getByRole('button', { name: 'Add task' });
    this.taskList = page.getByRole('list', { name: 'Tasks' });
    this.emptyState = page.getByText('No tasks yet', { exact: true });
    this.loadingMessage = page.getByText('Loading tasks...', { exact: true });
    this.errorAlert = page.getByRole('alert');
  }

  async goto(): Promise<void> {
    await this.page.goto('/tasks');
  }

  async createTask(task: TaskData): Promise<void> {
    await this.titleInput.fill(task.title);
    await this.descriptionInput.fill(task.description);
    await this.prioritySelect.selectOption(task.priority);
    await this.dueDateInput.fill(task.dueDate);
    await this.addTaskButton.click();
  }

  taskByTitle(title: string): TaskItem {
    const root = this.taskList.getByRole('listitem').filter({ hasText: title });
    return new TaskItem(root);
  }
}
