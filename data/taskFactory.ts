import { faker } from '@faker-js/faker';

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskData = {
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string;
};

export function buildTask(overrides: Partial<TaskData> = {}): TaskData {
  const dueDate = faker.date.soon({ days: 30 }).toISOString().slice(0, 10);
  return {
    title: `E2E task ${faker.word.verb()} ${faker.string.alphanumeric(10)}`,
    description: faker.lorem.sentence(),
    priority: faker.helpers.arrayElement(['low', 'medium', 'high']),
    dueDate,
    ...overrides,
  };
}
