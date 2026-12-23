import { expect, it } from 'vitest';

import { schema } from '@/lib/settings';
import { fromLegacy } from '@/lib/settings/legacy';
import { moveNavbar, withoutNavbar } from '@/lib/settings/navbar';
import type { StoredValues } from '@/lib/storage/backend';

import type { WidgetItem } from '@/features/widgets/settings';

const moving = schema.widgets.items.filter(({ id }) =>
  ['notes', 'todo', 'refresh', 'maximise'].includes(id),
);
const older = schema.widgets.items.filter((item) => !moving.includes(item));
const todo = [{ value: 'Milk', done: false }];

it('moves notes and todos from the navbar into widgets', () => {
  const moved = moveNavbar({
    'settings:navbar': {
      notes: { enabled: true, text: 'Remember' },
      todo: { enabled: false, items: todo },
    },
    'settings:widgets': { push: false, items: older },
  });

  expect(moved).toMatchObject({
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

  expect(moveNavbar(values)).not.toHaveProperty('settings:notes');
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

const links = [
  { key: 'a', name: 'Mail', url: 'https://mail.test' },
  { key: 'b', name: 'Music', url: 'https://music.test', icon: 'https://music.test/icon.png' },
];

const upgraded = [
  { ...links[0], iconType: 'auto', order: 0 },
  { ...links[1], iconType: 'custom_url', order: 1 },
];

const itemsOf = (values: StoredValues) => {
  return (values['settings:widgets'] as { items: WidgetItem[] } | undefined)?.items ?? [];
};

const buttonOf = (values: StoredValues) => {
  return itemsOf(values).find(({ id }) => id === 'quicklinks-apps');
};

const navbar = (apps: object, rest: object = {}) => ({ 'settings:navbar': { ...rest, apps } });

it('turns shown apps into a quick links button beside the navbar', () => {
  const moved = moveNavbar(navbar({ enabled: true, pinned: true, links }, { hover: true }));

  expect(moved).toHaveProperty('settings:navbar', undefined);
  expect(moved).not.toHaveProperty('settings:quicklinks');
  expect(buttonOf(moved)).toMatchObject({
    type: 'quicklinks',
    position: { anchor: 'top-right', x: 67, y: 16 },
    settings: { show: 'button', pinned: true, enabled: true, style: 'card', gridColumns: '4' },
  });

  expect(buttonOf(moved)?.settings?.links).toMatchObject(upgraded);
});

it('leaves room for only the navbar buttons that are shown, wherever the navbar is', () => {
  const positionWith = (rest: object, controls?: object) => {
    const values = navbar({ enabled: true, links }, rest);

    return buttonOf(moveNavbar(controls ? { ...values, 'settings:widgets': { controls } } : values))
      ?.position;
  };

  expect(positionWith({ refresh: false, maximise: false })).toMatchObject({ x: 16 });
  expect(positionWith({ refresh: false })).toMatchObject({ x: 16 });
  expect(positionWith({ maximise: false })).toMatchObject({ x: 67 });

  expect(positionWith({}, { navbar: { anchor: 'bottom-left', x: 20, y: 30 } })).toEqual({
    anchor: 'bottom-left',
    x: 71,
    y: 30,
  });
});

it('keeps hidden apps for later without adding anything to the page', () => {
  const moved = moveNavbar({
    ...navbar({ enabled: false, links }),
    'settings:quicklinks': { enabled: true, links: [{ name: 'Mine', url: 'https://mine.test' }] },
  });

  expect(buttonOf(moved)).toBeUndefined();

  expect(moved['settings:quicklinks']).toMatchObject({
    enabled: true,
    links: [{ name: 'Mine' }],
    appLinks: upgraded,
  });
});

it('adds nothing for apps without links, and converts only once', () => {
  expect(buttonOf(moveNavbar(navbar({ enabled: true, links: [] })))).toBeUndefined();

  const values = navbar({ enabled: true, links });
  const { 'settings:navbar': _, ...converted } = { ...values, ...moveNavbar(values) };

  expect(moveNavbar(converted)).toEqual({});
  expect(moveNavbar({ 'settings:time': { zoom: 120 } })).toEqual({});
});

it('converts apps from 7.x', () => {
  const flat = { applinks: JSON.stringify(links), appsPinned: 'true', zoomNavbar: '150' };
  const shown = fromLegacy({ ...flat, appsEnabled: 'true', order: '["quote","time"]' });
  const hidden = fromLegacy({ ...flat, appsEnabled: 'false' });

  expect(shown).toHaveProperty('settings:navbar', undefined);
  expect(buttonOf(shown)?.settings).toMatchObject({ pinned: true, zoom: 150, links: upgraded });
  expect(itemsOf(shown)[0]?.id).toBe('quote');

  expect(buttonOf(hidden)).toBeUndefined();
  expect(hidden['settings:quicklinks']).toMatchObject({ appLinks: upgraded });

  expect(buttonOf(fromLegacy({ appsEnabled: 'true', applinks: '[]' }))).toBeUndefined();
});

it('converts apps in a backup once', () => {
  const backup = withoutNavbar({ navbar: { hover: true, apps: { enabled: true, links } } });

  const { navbar: old, ...rest } = backup as Record<string, unknown>;

  expect(old).toBeUndefined();
  expect(rest).toMatchObject({ refresh: { hover: true }, maximise: { hover: true } });
  expect(withoutNavbar(rest)).toEqual(rest);
});

const placeOf = (values: StoredValues, id: string) => {
  return itemsOf(values).find((item) => item.id === id)?.position;
};

it('leaves a navbar that was never changed looking like a new install', () => {
  const moved = moveNavbar({ 'settings:widgets': { items: older } });

  expect(placeOf(moved, 'refresh')).toEqual({ anchor: 'top-right', x: 16, y: 16 });
  expect(placeOf(moved, 'maximise')).toEqual({ anchor: 'top-right', x: 67, y: 16 });
  expect(moved).toMatchObject({ 'settings:refresh': {}, 'settings:maximise': {} });
});

it('keeps the size, hover rule, refresh choice and hidden buttons', () => {
  const moved = moveNavbar({
    'settings:navbar': {
      zoom: 150,
      hover: true,
      maximise: false,
      refresh: true,
      refreshOption: 'quote',
    },
    'settings:widgets': { items: older },
  });

  expect(moved).toMatchObject({
    'settings:refresh': { enabled: true, target: 'quote', zoom: 150, hover: true },
    'settings:maximise': { enabled: false, zoom: 150, hover: true },
  });

  expect(placeOf(moved, 'refresh')).toMatchObject({ x: 16 });
  expect(placeOf(moved, 'maximise')).toMatchObject({ x: 77 });
});

it('puts a lone button exactly where the navbar was', () => {
  const alone = (values: object) => {
    return placeOf(moveNavbar({ 'settings:widgets': { items: older }, ...values }), 'maximise');
  };

  expect(alone({ 'settings:navbar': { refresh: false } })).toMatchObject({ x: 16 });
  expect(alone({ 'settings:navbar': {} })).toMatchObject({ x: 67 });
});

it.each([
  ['top-left', 30, 81],
  ['top', 4, 56],
  ['top-right', 81, 30],
  ['left', 30, 81],
  ['center', 4, 56],
  ['right', 81, 30],
  ['bottom-left', 30, 81],
  ['bottom', 4, 56],
  ['bottom-right', 81, 30],
] as const)('keeps the order of a navbar moved to %s', (anchor, maximise, refresh) => {
  const moved = moveNavbar({
    'settings:widgets': {
      items: older,
      controls: {
        navbar: { anchor, x: 30, y: 40 },
        photo: { anchor: 'top-left', x: 1, y: 2 },
      },
    },
  });

  expect(placeOf(moved, 'maximise')).toEqual({ anchor, x: maximise, y: 40 });
  expect(placeOf(moved, 'refresh')).toEqual({ anchor, x: refresh, y: 40 });

  expect(moved['settings:widgets']).toMatchObject({
    controls: { photo: { anchor: 'top-left', x: 1, y: 2 } },
  });
});

it('converts the 7.x navbar', () => {
  const values = fromLegacy({
    view: 'false',
    refresh: 'true',
    refreshOption: 'background',
    zoomNavbar: '100',
    navbarHover: 'true',
  });

  expect(values).toMatchObject({
    'settings:refresh': { enabled: true, target: 'background', hover: true },
    'settings:maximise': { enabled: false, hover: true },
  });

  expect(fromLegacy({ refreshOption: 'none' })['settings:refresh']).toEqual({ target: 'page' });
});

it('converts notes, todos, apps and buttons together, in their old order', () => {
  const moved = moveNavbar({
    'settings:navbar': {
      notes: { enabled: true, text: 'Remember' },
      todo: { enabled: true, items: todo },
      apps: { enabled: true, links },
      refreshOption: 'quotebackground',
    },
    'settings:widgets': { items: older },
  });

  expect(moved).toMatchObject({
    'settings:notes': { text: 'Remember' },
    'settings:todo': { items: todo },
    'settings:refresh': { target: 'quotebackground' },
  });

  expect(placeOf(moved, 'refresh')).toMatchObject({ x: 16 });
  expect(placeOf(moved, 'quicklinks-apps')).toMatchObject({ x: 67 });
  expect(placeOf(moved, 'maximise')).toMatchObject({ x: 118 });
  expect(new Set(itemsOf(moved).map(({ id }) => id)).size).toBe(itemsOf(moved).length);
});

it('leaves buttons that have been moved alone', () => {
  const items = [
    { id: 'refresh', type: 'refresh', position: null, column: 'group-1' },
    { id: 'maximise', type: 'maximise', position: { anchor: 'left', x: 1, y: 2 } },
  ];

  const moved = moveNavbar({ 'settings:widgets': { items } });

  expect(itemsOf(moved).slice(0, 2)).toEqual(items);
});
