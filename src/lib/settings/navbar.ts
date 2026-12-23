import { schema, type Settings } from '@/lib/settings/schema';
import type { StoredValues } from '@/lib/storage/backend';

import type { QuickLink } from '@/features/quicklinks/api/types';
import { upgradeLinks } from '@/features/quicklinks/api/upgrade-links';
import { REFRESH_TARGETS } from '@/features/refresh/settings';
import { placeInRow } from '@/features/widgets/api/geometry';
import { widgetSettings, type Position, type WidgetItem } from '@/features/widgets/settings';

export type Navbar = {
  zoom?: number;
  hover?: boolean;
  maximise?: boolean;
  refresh?: boolean;
  refreshOption?: string;
  notes?: { enabled?: boolean; text?: string };
  todo?: { enabled?: boolean; items?: unknown[] };
  apps?: { enabled?: boolean; pinned?: boolean; links?: QuickLink[] };
};

type Widgets = Partial<Omit<Settings['widgets'], 'controls'>> & {
  controls?: { navbar?: Position; photo?: Position };
};

const APPS_ID = 'quicklinks-apps';
const MOVED_IDS = ['notes', 'todo', 'refresh', 'maximise'];
const CORNER: Position = { anchor: 'top-right', x: 16, y: 16 };

const defined = (values: object) => {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));
};

export function buttonSettings({ zoom, hover, maximise, refresh, refreshOption }: Navbar) {
  const target =
    refreshOption && (REFRESH_TARGETS.find((option) => option === refreshOption) ?? 'page');

  return {
    refresh: defined({ enabled: refresh, target, zoom, hover }),
    maximise: defined({ enabled: maximise, zoom, hover }),
  };
}

function savedLinks({ links }: NonNullable<Navbar['apps']>) {
  const saved = Array.isArray(links) ? links.filter((link) => link?.url) : [];

  return upgradeLinks(saved.map((link, index) => ({ ...link, key: link.key ?? `${index}` })));
}

export function moveNavbar(values: StoredValues): StoredValues {
  const stored = values['settings:navbar'] as Navbar | undefined;
  const widgets = (values['settings:widgets'] ?? {}) as Widgets;
  const items = widgets.items ?? widgetSettings.items;

  const missing = widgetSettings.items.filter(
    ({ id }) => MOVED_IDS.includes(id) && !items.some((item) => item.id === id),
  );

  if (!stored && !missing.length) {
    return {};
  }

  const { notes, todo, apps, ...navbar } = stored ?? {};
  const moved: StoredValues = { 'settings:navbar': undefined };

  if (notes?.text?.trim() && !('settings:notes' in values)) {
    moved['settings:notes'] = { text: notes.text, enabled: notes.enabled ?? true };
  }

  if (todo?.items?.length && !('settings:todo' in values)) {
    moved['settings:todo'] = { items: todo.items, enabled: todo.enabled ?? false };
  }

  const background = values['settings:background'] as Partial<Settings['background']> | undefined;
  const newButtons = missing.some(({ id }) => id === 'refresh' || id === 'maximise');

  const separate =
    'settings:refresh' in values || 'settings:maximise' in values || (!stored && !newButtons);

  const links = apps ? savedLinks(apps) : [];
  const zoom = navbar.zoom ?? 100;

  if (links.length && !apps?.enabled) {
    const quicklinks = (values['settings:quicklinks'] ?? {}) as Partial<Settings['quicklinks']>;

    moved['settings:quicklinks'] = {
      ...quicklinks,
      appLinks: [...(quicklinks.appLinks ?? []), ...links],
    };
  }

  const button: WidgetItem | null =
    links.length && apps?.enabled
      ? {
          id: APPS_ID,
          type: 'quicklinks',
          position: null,
          width: null,
          height: null,
          settings: {
            ...schema.quicklinks,
            enabled: true,
            show: 'button',
            pinned: apps.pinned ?? false,
            links,
            style: 'card',
            layout: 'grid',
            gridColumns: '4',
            zoom,
          },
        }
      : null;

  if (!separate) {
    const buttons = buttonSettings(navbar);

    moved['settings:refresh'] = buttons.refresh;
    moved['settings:maximise'] = buttons.maximise;
  }

  const appsButton = button ? [{ id: APPS_ID, shown: true }] : [];

  const row = [
    ...(separate ? appsButton : []),
    { id: 'maximise', shown: (navbar.maximise ?? true) && (background?.enabled ?? true) },
    ...(separate ? [] : appsButton),
    { id: 'refresh', shown: navbar.refresh ?? true },
  ];

  const places = placeInRow(
    row.filter(({ shown }) => shown).map(({ id }) => id),
    row.filter(({ shown }) => !shown).map(({ id }) => id),
    widgets.controls?.navbar ?? CORNER,
    zoom,
  );

  const placed = [...(button ? [APPS_ID] : []), ...(separate ? [] : ['maximise', 'refresh'])];

  const next = [
    ...items.filter(({ id }) => !button || id !== APPS_ID),
    ...missing,
    ...(button ? [button] : []),
  ].map((item) => {
    const position = placed.includes(item.id) ? places[item.id] : undefined;

    return position ? { ...item, position } : item;
  });

  const { navbar: _, ...controls } = widgets.controls ?? {};

  moved['settings:widgets'] = { ...widgets, controls, items: next };

  return moved;
}

export function withoutNavbar(settings: object) {
  const values = Object.fromEntries(
    Object.entries(settings).map(([section, value]) => [`settings:${section}`, value]),
  );

  const moved = Object.entries(moveNavbar(values)).map(([key, value]) => {
    return [key.slice('settings:'.length), value];
  });

  return { ...settings, ...Object.fromEntries(moved) };
}
