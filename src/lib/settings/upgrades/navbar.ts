import { schema, type Settings } from '@/lib/settings/schema';
import type { StoredValues } from '@/lib/storage/backend';

import { upgradeLinks } from '@/features/quicklinks/api/links/upgrade-links';
import type { QuickLink } from '@/features/quicklinks/api/types';
import { REFRESH_TARGETS } from '@/features/refresh/settings';
import { buttonSize, freeSlot, placeInRow } from '@/features/widgets/api/geometry/buttons';
import { widgetSettings, type Position, type WidgetItem } from '@/features/widgets/settings';

export type Navbar = {
  zoom?: number;
  hover?: boolean;
  maximise?: boolean;
  refresh?: boolean;
  refreshOption?: string;
  notes?: { enabled?: boolean; text?: string };
  todo?: { enabled?: boolean; items?: unknown[] };
  keepOpen?: { notes: boolean; todo: boolean };
  apps?: { enabled?: boolean; pinned?: boolean; links?: QuickLink[] };
};

type Widgets = Partial<Omit<Settings['widgets'], 'controls'>> & {
  controls?: { navbar?: Position; photo?: Position };
};

const APPS_ID = 'quicklinks-apps';
const BUTTON_IDS = ['maximise', 'refresh', 'settingsButton'];
const MOVED_IDS = ['notes', 'todo', ...BUTTON_IDS];
const CORNER: Position = { anchor: 'top-right', x: 16, y: 16 };

export const withoutButtons = (items: WidgetItem[]) => {
  return items.filter(({ id }) => !BUTTON_IDS.includes(id));
};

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

const sectionOf = (values: StoredValues, section: 'refresh' | 'maximise') => {
  return values[`settings:${section}`] as { enabled?: boolean; zoom?: number } | undefined;
};

function savedLinks({ links }: NonNullable<Navbar['apps']>) {
  const saved = Array.isArray(links) ? links.filter((link) => link?.url) : [];

  return upgradeLinks(saved.map((link, index) => ({ ...link, key: link.key ?? `${index}` })));
}

function moveCards(values: StoredValues, { notes, todo, keepOpen, zoom, hover }: Navbar) {
  const moved: StoredValues = {};

  if (notes?.text?.trim() && !('settings:notes' in values)) {
    moved['settings:notes'] = { text: notes.text, enabled: notes.enabled ?? true };
  }

  if (todo?.items?.length && !('settings:todo' in values)) {
    moved['settings:todo'] = { items: todo.items, enabled: todo.enabled ?? false };
  }

  const cards = (['notes', 'todo'] as const).filter((id) => {
    const key = `settings:${id}`;
    const section = (moved[key] ?? (keepOpen && values[key])) as { enabled?: boolean } | undefined;

    if (!section?.enabled) {
      return false;
    }

    moved[key] = {
      ...section,
      ...defined({ zoom, hover }),
      show: 'button',
      keepOpen: keepOpen?.[id] ?? false,
    };

    return true;
  });

  return { moved, cards };
}

function keepHiddenApps(values: StoredValues, links: QuickLink[]): StoredValues {
  const quicklinks = (values['settings:quicklinks'] ?? {}) as Partial<Settings['quicklinks']>;

  return {
    'settings:quicklinks': {
      ...quicklinks,
      appLinks: [...(quicklinks.appLinks ?? []), ...links],
    },
  };
}

function appsButton(links: QuickLink[], { apps, hover }: Navbar, zoom: number): WidgetItem {
  return {
    id: APPS_ID,
    type: 'quicklinks',
    position: null,
    width: null,
    height: null,
    settings: {
      ...schema.quicklinks,
      enabled: true,
      show: 'button',
      keepOpen: apps?.pinned ?? false,
      hover: hover ?? false,
      links,
      style: 'card',
      layout: 'grid',
      gridColumns: '4',
      zoom,
    },
  };
}

const withHover = (item: WidgetItem): WidgetItem => {
  return item.id === APPS_ID && item.settings
    ? { ...item, settings: { hover: true, ...item.settings } }
    : item;
};

type Row = { items: WidgetItem[]; visible: Record<string, boolean>; zoom: number };

function besideTheRow({ items, visible, zoom }: Row, ids: string[]) {
  const pinned = items.filter(({ id, type, position, settings }) => {
    return position && (type === 'quicklinks' ? settings?.show === 'button' : visible[id]);
  });

  const beside = pinned
    .filter(({ id }) => id in visible)
    .toSorted((a, b) => a.position!.x - b.position!.x)[0]?.position;

  const size = buttonSize(zoom);
  const taken = pinned.map(({ position }) => ({ position: position!, size }));
  const places = new Map<string, Position>();

  for (const id of ids) {
    const position = freeSlot(beside ?? CORNER, size, taken);

    places.set(id, position);
    taken.push({ position, size });
  }

  return {
    alone: !beside,
    items: items.map((item) => ({ ...item, position: places.get(item.id) ?? item.position })),
  };
}

export function moveNavbar(values: StoredValues, { settingsInCorner = false } = {}): StoredValues {
  const stored = values['settings:navbar'] as Navbar | undefined;
  const widgets = (values['settings:widgets'] ?? {}) as Widgets;
  const items = widgets.items ?? withoutButtons(widgetSettings.items);

  const missing = widgetSettings.items.filter(
    ({ id }) => MOVED_IDS.includes(id) && !items.some((item) => item.id === id),
  );

  if (!stored && !missing.length) {
    return {};
  }

  const navbar = stored ?? {};
  const { apps } = navbar;
  const background = values['settings:background'] as Partial<Settings['background']> | undefined;
  const converted = buttonSettings(navbar);

  const refresh = { ...schema.refresh, ...converted.refresh, ...sectionOf(values, 'refresh') };
  const maximise = { ...schema.maximise, ...converted.maximise, ...sectionOf(values, 'maximise') };

  const added = missing.map(({ id }) => id);
  const fresh = added.includes('refresh') || added.includes('maximise');
  const zoom = navbar.zoom ?? refresh.zoom;
  const links = apps ? savedLinks(apps) : [];
  const button = links.length && apps?.enabled ? appsButton(links, navbar, zoom) : null;

  const { moved, cards } = moveCards(values, navbar);

  moved['settings:navbar'] = undefined;

  if (links.length && !apps?.enabled) {
    Object.assign(moved, keepHiddenApps(values, links));
  }

  if (fresh) {
    moved['settings:refresh'] = values['settings:refresh'] ?? converted.refresh;
    moved['settings:maximise'] = values['settings:maximise'] ?? converted.maximise;
  }

  const visible: Record<string, boolean> = {
    maximise: maximise.enabled && (background?.enabled ?? true),
    refresh: refresh.enabled,
    [APPS_ID]: true,
    ...Object.fromEntries(cards.map((id) => [id, true])),
    settingsButton: settingsInCorner,
  };

  const popups = [...cards, ...(button ? [APPS_ID] : [])];
  const corner = settingsInCorner ? ['settingsButton'] : [];
  const row = fresh ? ['maximise', ...popups, 'refresh'] : [...popups, 'maximise', 'refresh'];
  const placed = [...popups, ...(fresh ? ['maximise', 'refresh'] : []), ...corner];

  const places = placeInRow(
    [...row, ...corner].filter((id) => visible[id]),
    widgets.controls?.navbar ?? CORNER,
    zoom,
  );

  let next = [
    ...items.filter(({ id }) => !button || id !== APPS_ID),
    ...missing,
    ...(button ? [button] : []),
  ].map((item) => {
    const position = placed.includes(item.id) ? places[item.id] : undefined;
    const widget = navbar.hover ? withHover(item) : item;

    return position ? { ...widget, position } : widget;
  });

  if (added.includes('settingsButton')) {
    const hidden = next.map(({ id }) => id).filter((id) => fresh && visible[id] === false);

    const waiting = settingsInCorner
      ? hidden
      : ['settingsButton', ...hidden.filter((id) => id !== 'settingsButton')];

    const beside = besideTheRow({ items: next, visible, zoom }, waiting);

    const shown = [...(visible.maximise ? [maximise] : []), ...(visible.refresh ? [refresh] : [])];

    next = beside.items;

    moved['settings:settingsButton'] = values['settings:settingsButton'] ?? {
      enabled: true,
      zoom: beside.alone ? 100 : zoom,
      hover: shown.length > 0 && shown.every(({ hover }) => hover),
    };
  }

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
