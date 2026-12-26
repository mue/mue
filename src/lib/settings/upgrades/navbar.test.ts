import { describe, expect, it } from 'vitest';

import { schema } from '@/lib/settings';
import { fromLegacy } from '@/lib/settings/upgrades/legacy/convert';
import { moveNavbar, withoutNavbar } from '@/lib/settings/upgrades/navbar';
import type { StoredValues } from '@/lib/storage/backend';

import type { WidgetItem } from '@/features/widgets/settings';

const MOVED = ['notes', 'todo', 'refresh', 'maximise', 'settingsButton'];
const APPS = 'quicklinks-apps';

const older = schema.widgets.items.filter(({ id }) => !MOVED.includes(id));
const moving = schema.widgets.items.filter(({ id }) => MOVED.includes(id));

const todo = [{ value: 'Milk', done: false }];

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

const find = (values: StoredValues, id: string) => itemsOf(values).find((item) => item.id === id);
const placeOf = (values: StoredValues, id: string) => find(values, id)?.position;

const xOf = (values: StoredValues, ...ids: string[]) => ids.map((id) => placeOf(values, id)?.x);

const moveFrom = (navbar: object, widgets: object = {}) => {
  return moveNavbar({
    'settings:navbar': navbar,
    'settings:widgets': { items: older, ...widgets },
  });
};

const later = ({ 'settings:navbar': _, ...values }: StoredValues) => values;

describe('notes and todos', () => {
  it('become widgets', () => {
    const moved = moveFrom(
      { notes: { enabled: true, text: 'Remember' }, todo: { enabled: false, items: todo } },
      { push: false },
    );

    expect(moved).toMatchObject({
      'settings:notes': { enabled: true, text: 'Remember' },
      'settings:todo': { enabled: false, items: todo },
      'settings:widgets': { push: false },
    });

    expect(itemsOf(moved).map(({ id }) => id)).toEqual([...older, ...moving].map(({ id }) => id));
  });

  it.each([
    ['moved before', { notes: { enabled: true, text: 'Old' } }],
    ['on the page already', { hover: true }],
  ])('stay as they are when %s', (_name, navbar) => {
    const moved = moveNavbar({
      'settings:navbar': navbar,
      'settings:notes': { enabled: true, text: 'New' },
      'settings:widgets': { items: schema.widgets.items },
    });

    expect(moved).not.toHaveProperty('settings:notes');
  });

  it.each([
    [{ notes: 'Hi' }, { enabled: true, text: 'Hi', show: 'button', keepOpen: false }],
    [{ notesEnabled: 'true' }, { enabled: false }],
    [
      { notesEnabled: 'false', notes: 'Hi' },
      { enabled: false, text: 'Hi' },
    ],
  ])('from 7.x show only with something in them: %j', (flat, notes) => {
    expect(fromLegacy(flat)['settings:notes']).toEqual(notes);
  });

  it('from 7.x stay behind buttons in the corner', () => {
    const flat = {
      notes: 'Remember',
      notesEnabled: 'true',
      todo: JSON.stringify(todo),
      todoEnabled: 'true',
      todoPinned: 'true',
      zoomNavbar: '150',
      navbarHover: 'true',
    };

    const look = { show: 'button', zoom: 150, hover: true };
    const values = fromLegacy(flat);
    const xs = xOf(values, 'settingsButton', 'refresh', 'todo', 'notes', 'maximise') as number[];

    expect(values).toMatchObject({
      'settings:notes': { ...look, keepOpen: false, text: 'Remember' },
      'settings:todo': { ...look, keepOpen: true },
    });

    expect(xs).toEqual([...new Set(xs)].toSorted((a, b) => a - b));

    const hidden = fromLegacy({ ...flat, todoEnabled: 'false' });

    expect(hidden['settings:todo']).not.toHaveProperty('show');
    expect(placeOf(hidden, 'todo')).toEqual({ anchor: 'top-left', x: 16, y: 80 });
  });
});

describe('apps', () => {
  const apps = { enabled: true, links };

  it('become a quick links button when they were shown', () => {
    const moved = moveFrom({ hover: true, apps: { ...apps, pinned: true } });

    expect(moved).toHaveProperty('settings:navbar', undefined);
    expect(moved).not.toHaveProperty('settings:quicklinks');

    expect(find(moved, APPS)).toMatchObject({
      type: 'quicklinks',
      position: { anchor: 'top-right', x: 67, y: 16 },
      settings: {
        enabled: true,
        show: 'button',
        keepOpen: true,
        hover: true,
        style: 'card',
        gridColumns: '4',
        links: upgraded,
      },
    });
  });

  it('are kept for later when they were hidden', () => {
    const moved = moveNavbar({
      'settings:navbar': { apps: { ...apps, enabled: false } },
      'settings:quicklinks': { enabled: true, links: [{ name: 'Mine' }] },
    });

    expect(find(moved, APPS)).toBeUndefined();

    expect(moved['settings:quicklinks']).toMatchObject({
      enabled: true,
      links: [{ name: 'Mine' }],
      appLinks: upgraded,
    });
  });

  it.each([
    [{ refresh: false, maximise: false }, 16],
    [{ refresh: false }, 16],
    [{ maximise: false }, 67],
  ])('leave room only for the buttons shown: %j', (navbar, x) => {
    expect(xOf(moveFrom({ ...navbar, apps }), APPS)).toEqual([x]);
  });

  it('follow the navbar to where it was moved', () => {
    const controls = { navbar: { anchor: 'bottom-left', x: 20, y: 30 } };

    expect(placeOf(moveFrom({ apps }, { controls }), APPS)).toEqual({
      anchor: 'bottom-left',
      x: 71,
      y: 30,
    });
  });

  it('add nothing without links', () => {
    expect(find(moveFrom({ apps: { enabled: true, links: [] } }), APPS)).toBeUndefined();
    expect(find(fromLegacy({ appsEnabled: 'true', applinks: '[]' }), APPS)).toBeUndefined();
  });

  it('are converted from 7.x', () => {
    const flat = { applinks: JSON.stringify(links), appsPinned: 'true', zoomNavbar: '150' };
    const shown = fromLegacy({ ...flat, appsEnabled: 'true', order: '["quote","time"]' });
    const hidden = fromLegacy({ ...flat, appsEnabled: 'false' });

    expect(shown).toHaveProperty('settings:navbar', undefined);
    expect(itemsOf(shown)[0]?.id).toBe('quote');

    expect(find(shown, APPS)?.settings).toMatchObject({
      keepOpen: true,
      zoom: 150,
      links: upgraded,
    });

    expect(find(hidden, APPS)).toBeUndefined();
    expect(hidden['settings:quicklinks']).toMatchObject({ appLinks: upgraded });
  });

  it('take on the hover rule when they were converted before it', () => {
    const { hover: _, ...settings } = find(moveFrom({ apps }), APPS)!.settings!;
    const earlier = { ...find(moveFrom({ apps }), APPS)!, settings };
    const moved = moveFrom({ hover: true }, { items: [...older, earlier] });

    expect(find(moved, APPS)?.settings?.hover).toBe(true);
    expect(find(moveFrom({ apps }), APPS)?.settings?.hover).toBe(false);
  });
});

describe('buttons', () => {
  it.each([
    ['nothing was changed', { 'settings:widgets': { items: older } }],
    ['widgets were never changed', { 'settings:time': { zoom: 120 } }],
  ])('look like a new install when %s', (_name, values) => {
    const moved = moveNavbar(values);

    expect(placeOf(moved, 'refresh')).toEqual({ anchor: 'top-right', x: 16, y: 16 });
    expect(xOf(moved, 'refresh', 'maximise', 'settingsButton')).toEqual([16, 67, 118]);
    expect(moved).toMatchObject({ 'settings:refresh': {}, 'settings:maximise': {} });
  });

  it('keep their size, hover rule, refresh choice and whether they show', () => {
    const moved = moveFrom({ zoom: 150, hover: true, maximise: false, refreshOption: 'quote' });

    expect(moved).toMatchObject({
      'settings:refresh': { target: 'quote', zoom: 150, hover: true },
      'settings:maximise': { enabled: false, zoom: 150, hover: true },
    });

    expect(xOf(moved, 'refresh', 'settingsButton', 'maximise')).toEqual([16, 77, 138]);
  });

  it('put a lone button exactly where the navbar was', () => {
    expect(xOf(moveFrom({ refresh: false }), 'maximise')).toEqual([16]);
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
  ] as const)('keep their order at %s', (anchor, maximise, refresh) => {
    const photo = { anchor: 'top-left', x: 1, y: 2 };
    const moved = moveFrom({}, { controls: { navbar: { anchor, x: 30, y: 40 }, photo } });

    expect(placeOf(moved, 'maximise')).toEqual({ anchor, x: maximise, y: 40 });
    expect(placeOf(moved, 'refresh')).toEqual({ anchor, x: refresh, y: 40 });
    expect(moved['settings:widgets']).toMatchObject({ controls: { photo } });
  });

  it('stay where they were moved to', () => {
    const items = [
      { id: 'refresh', type: 'refresh', position: null, column: 'group-1' },
      { id: 'maximise', type: 'maximise', position: { anchor: 'left', x: 1, y: 2 } },
    ];

    expect(itemsOf(moveNavbar({ 'settings:widgets': { items } })).slice(0, 2)).toEqual(items);
  });

  it('are converted from 7.x', () => {
    const flat = { view: 'false', refresh: 'true', refreshOption: 'background' };

    expect(fromLegacy({ ...flat, navbarHover: 'true' })).toMatchObject({
      'settings:refresh': { enabled: true, target: 'background', hover: true },
      'settings:maximise': { enabled: false, hover: true },
    });

    expect(fromLegacy({ refreshOption: 'none' })['settings:refresh']).toEqual({ target: 'page' });
  });
});

describe('settings button', () => {
  it('takes the corner for people coming from 7.x', () => {
    const values = fromLegacy({ appsEnabled: 'true', applinks: JSON.stringify(links) });

    expect(placeOf(values, 'settingsButton')).toEqual({ anchor: 'top-right', x: 16, y: 16 });
    expect(xOf(values, 'refresh', APPS, 'maximise')).toEqual([67, 118, 170]);
  });

  it('goes beside buttons that were already widgets', () => {
    const placed = [
      { id: 'maximise', type: 'maximise', position: { anchor: 'left', x: 71, y: 40 } },
      { id: 'refresh', type: 'refresh', position: { anchor: 'left', x: 20, y: 40 } },
    ];

    const moved = moveNavbar({ 'settings:widgets': { items: [...older, ...placed] } });

    expect(itemsOf(moved)).toEqual(expect.arrayContaining(placed));
    expect(placeOf(moved, 'settingsButton')).toEqual({ anchor: 'left', x: 122, y: 40 });
    expect(moved).not.toHaveProperty('settings:refresh');
  });

  it('matches the hover rule and size of the other buttons', () => {
    const look = { hover: true, zoom: 150 };

    expect(moveFrom(look)['settings:settingsButton']).toEqual({ enabled: true, ...look });
  });

  it('has its own look, and its own place, when there are no others', () => {
    const moved = moveFrom({ hover: true, refresh: false, maximise: false });

    expect(moved['settings:settingsButton']).toEqual({ enabled: true, hover: false, zoom: 100 });
    expect(placeOf(moved, 'settingsButton')).toEqual({ anchor: 'top-right', x: 16, y: 16 });
    expect(new Set(xOf(moved, 'settingsButton', 'refresh', 'maximise')).size).toBe(3);
  });

  it('goes past an apps button that is already there', () => {
    const converted = moveFrom({ apps: { enabled: true, links } });
    const items = itemsOf(converted).filter(({ id }) => id !== 'settingsButton');

    expect(xOf(converted, 'settingsButton')).toEqual([169]);
    expect(xOf(moveNavbar({ 'settings:widgets': { items } }), 'settingsButton')).toEqual([169]);
  });
});

describe('everything together', () => {
  const navbar = {
    notes: { enabled: true, text: 'Remember' },
    todo: { enabled: true, items: todo },
    apps: { enabled: true, links },
    refreshOption: 'quotebackground',
  };

  it('keeps the old order', () => {
    const moved = moveFrom(navbar);
    const ids = itemsOf(moved).map(({ id }) => id);

    expect(xOf(moved, 'refresh', APPS, 'todo', 'notes', 'maximise')).toEqual([
      16, 67, 118, 170, 221,
    ]);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('happens only once', () => {
    const moved = later(moveFrom(navbar));

    expect(moveNavbar(moved)).toEqual({});
    expect(moveNavbar({ ...moved, 'settings:settingsButton': { enabled: false } })).toEqual({});
  });

  it('happens only once in a backup', () => {
    const { navbar: old, ...rest } = withoutNavbar({
      navbar: { hover: true, apps: navbar.apps },
    }) as Record<string, unknown>;

    expect(old).toBeUndefined();
    expect(rest).toMatchObject({ refresh: { hover: true }, maximise: { hover: true } });
    expect(withoutNavbar(rest)).toEqual(rest);
  });
});
