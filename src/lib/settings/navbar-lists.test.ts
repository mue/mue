import { expect, it } from 'vitest';

import { schema } from '@/lib/settings';
import { fromLegacy } from '@/lib/settings/legacy';
import { moveNavbarLists } from '@/lib/settings/navbar-lists';

const moving = schema.widgets.items.filter(({ id }) => id === 'notes' || id === 'todo');
const older = schema.widgets.items.filter((item) => !moving.includes(item));
const todo = [{ value: 'Milk', done: false }];

it('moves notes and todos from the navbar into widgets', () => {
  const moved = moveNavbarLists({
    'settings:navbar': {
      notes: { enabled: true, text: 'Remember' },
      todo: { enabled: false, items: todo },
    },
    'settings:widgets': { push: false, items: older },
  });

  expect(moved).toEqual({
    'settings:notes': { enabled: true, text: 'Remember' },
    'settings:todo': { enabled: false, items: todo },
    'settings:widgets': { push: false, items: [...older, ...moving] },
  });
});

it('leaves widgets that have already moved alone', () => {
  const values = {
    'settings:navbar': { notes: { enabled: true, text: 'Old' } },
    'settings:notes': { enabled: true, text: 'New' },
    'settings:widgets': { items: schema.widgets.items },
  };

  expect(moveNavbarLists(values)).toEqual({});
});

it('shows notes from 7.x only when there is something in them', () => {
  expect(fromLegacy({ notes: 'Remember' })['settings:notes']).toEqual({
    enabled: true,
    text: 'Remember',
  });

  expect(fromLegacy({ notesEnabled: 'true' })['settings:notes']).toEqual({ enabled: false });

  expect(fromLegacy({ notesEnabled: 'false', notes: 'Hidden' })['settings:notes']).toEqual({
    enabled: false,
    text: 'Hidden',
  });
});
