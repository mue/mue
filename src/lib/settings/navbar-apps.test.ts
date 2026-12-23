import { expect, it } from 'vitest';

import { schema } from '@/lib/settings';
import { fromLegacy } from '@/lib/settings/legacy';
import { moveNavbarApps } from '@/lib/settings/navbar-apps';
import { moveNavbarLists, withNavbarLists } from '@/lib/settings/navbar-lists';
import type { StoredValues } from '@/lib/storage/backend';

import type { WidgetItem } from '@/features/widgets/settings';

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
  const moved = moveNavbarApps(navbar({ enabled: true, pinned: true, links }, { hover: true }));

  expect(moved['settings:navbar']).toEqual({ hover: true });
  expect(moved).not.toHaveProperty('settings:quicklinks');
  expect(itemsOf(moved).slice(0, -1)).toEqual(schema.widgets.items);

  expect(buttonOf(moved)).toMatchObject({
    type: 'quicklinks',
    position: { anchor: 'top-right', x: 118, y: 16 },
    settings: { show: 'button', pinned: true, enabled: true, style: 'card', gridColumns: '4' },
  });

  expect(buttonOf(moved)?.settings?.links).toMatchObject(upgraded);
});

it('leaves room for only the navbar buttons that are shown, wherever the navbar is', () => {
  const positionWith = (rest: object, controls?: object) => {
    const values = navbar({ enabled: true, links }, rest);

    return buttonOf(
      moveNavbarApps(controls ? { ...values, 'settings:widgets': { controls } } : values),
    )?.position;
  };

  expect(positionWith({ refresh: false, maximise: false })).toMatchObject({ x: 16 });
  expect(positionWith({ refresh: false })).toMatchObject({ x: 67 });

  expect(positionWith({}, { navbar: { anchor: 'bottom-left', x: 20, y: 30 } })).toEqual({
    anchor: 'bottom-left',
    x: 122,
    y: 30,
  });
});

it('keeps hidden apps for later without adding anything to the page', () => {
  const moved = moveNavbarApps({
    ...navbar({ enabled: false, links }),
    'settings:quicklinks': { enabled: true, links: [{ name: 'Mine', url: 'https://mine.test' }] },
  });

  expect(moved).not.toHaveProperty('settings:widgets');

  expect(moved['settings:quicklinks']).toMatchObject({
    enabled: true,
    links: [{ name: 'Mine' }],
    appLinks: upgraded,
  });
});

it('does nothing without links or when already converted', () => {
  expect(moveNavbarApps(navbar({ enabled: true, pinned: false, links: [] }))).toEqual({
    'settings:navbar': {},
  });

  const values = navbar({ enabled: true, links });
  const converted = { ...values, ...moveNavbarLists(values) };

  expect(moveNavbarLists(converted)).toEqual({});
  expect(moveNavbarLists({ 'settings:navbar': { hover: true } })).toEqual({});
});

it('converts apps from 7.x', () => {
  const flat = { applinks: JSON.stringify(links), appsPinned: 'true', zoomNavbar: '150' };
  const shown = fromLegacy({ ...flat, appsEnabled: 'true', order: '["quote","time"]' });
  const hidden = fromLegacy({ ...flat, appsEnabled: 'false' });

  expect(shown['settings:navbar']).toEqual({ zoom: 150 });
  expect(buttonOf(shown)?.settings).toMatchObject({ pinned: true, zoom: 150, links: upgraded });
  expect(itemsOf(shown)[0]?.id).toBe('quote');

  expect(hidden).not.toHaveProperty('settings:widgets');
  expect(hidden['settings:quicklinks']).toMatchObject({ appLinks: upgraded });

  expect(fromLegacy({ appsEnabled: 'true', applinks: '[]' })).not.toHaveProperty(
    'settings:widgets',
  );
});

it('converts apps in a backup once', () => {
  const backup = withNavbarLists({ navbar: { hover: true, apps: { enabled: true, links } } });

  expect(backup).toMatchObject({ navbar: { hover: true } });
  expect(withNavbarLists(backup)).toEqual(backup);
});
