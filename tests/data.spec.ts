import { test, expect } from '../fixtures';
import { buildTask } from '../data/taskFactory';

test('buildTask returns unique titles and applies overrides @regression', async () => {
  const first = buildTask();
  const second = buildTask();
  const custom = buildTask({ title: 'Review release notes', priority: 'high' });

  expect(first.title).not.toBe(second.title);
  expect(custom.title).toBe('Review release notes');
  expect(custom.priority).toBe('high');
});
