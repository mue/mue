import { beforeEach, expect, it } from 'vitest';

import { getSetting, setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { clearDone } from '@/features/todo/api/todos';

beforeEach(resetStorage);

it('brings cleared to-dos back without losing what changed since', () => {
  setSetting('todo.items', [
    { id: 'a', value: 'Milk', done: false },
    { id: 'b', value: 'Eggs', done: true },
  ]);

  const undo = clearDone(null);

  expect(getSetting('todo.items')).toEqual([{ id: 'a', value: 'Milk', done: false }]);

  setSetting('todo.items', [
    { id: 'a', value: 'Oat milk', done: false },
    { id: 'c', value: 'Bread', done: false },
  ]);

  undo();

  expect(getSetting('todo.items')).toEqual([
    { id: 'a', value: 'Oat milk', done: false },
    { id: 'c', value: 'Bread', done: false },
    { id: 'b', value: 'Eggs', done: true },
  ]);
});
