import { schema, type Settings } from '@/lib/settings/schema';
import type { StoredValues } from '@/lib/storage/backend';

import { upgradeLinks } from '@/features/quicklinks/api/links/upgrade-links';
import type { QuickLink } from '@/features/quicklinks/api/types';
import { REFRESH_TARGETS } from '@/features/refresh/settings';
import { buttonSize, freeSlot, placeInRow } from '@/features/widgets/api/geometry';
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

  const { notes, todo, apps, keepOpen, ...navbar } = stored ?? {};
  const moved: StoredValues = { 'settings:navbar': undefined };

  if (notes?.text?.trim() && !('settings:notes' in values)) {
    moved['settings:notes'] = { text: notes.text, enabled: notes.enabled ?? true };
  }

  if (todo?.items?.length && !('settings:todo' in values)) {
    moved['settings:todo'] = { items: todo.items, enabled: todo.enabled ?? false };
  }

  const zoomed = defined({ zoom: navbar.zoom, hover: navbar.hover });

  const cards = (['notes', 'todo'] as const).filter((id) => {
    const key = `settings:${id}`;
    const section = (moved[key] ?? (keepOpen && values[key])) as { enabled?: boolean } | undefined;

    if (!section?.enabled) {
      return false;
    }

    moved[key] = { ...section, ...zoomed, show: 'button', keepOpen: keepOpen?.[id] ?? false };
    return true;
  });

  const background = values['settings:background'] as Partial<Settings['background']> | undefined;
  const converted = buttonSettings(navbar);

  const refresh = { ...schema.refresh, ...converted.refresh, ...sectionOf(values, 'refresh') };
  const maximise = { ...schema.maximise, ...converted.maximise, ...sectionOf(values, 'maximise') };

  const added = missing.map(({ id }) => id);
  const fresh = added.includes('refresh') || added.includes('maximise');

  const links = apps ? savedLinks(apps) : [];
  const zoom = navbar.zoom ?? refresh.zoom;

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
            keepOpen: apps.pinned ?? false,
            hover: navbar.hover ?? false,
            links,
            style: 'card',
            layout: 'grid',
            gridColumns: '4',
            zoom,
          },
        }
      : null;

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
  const order = fresh ? ['maximise', ...popups, 'refresh'] : [...popups, 'maximise', 'refresh'];

  const corner = settingsInCorner ? ['settingsButton'] : [];

  const places = placeInRow(
    [...order, ...corner].filter((id) => visible[id]),
    widgets.controls?.navbar ?? CORNER,
    zoom,
  );

  const placed = [...popups, ...(fresh ? ['maximise', 'refresh'] : []), ...corner];

  const next = [
    ...items.filter(({ id }) => !button || id !== APPS_ID),
    ...missing,
    ...(button ? [button] : []),
  ].map((item) => {
    const position = placed.includes(item.id) ? places[item.id] : undefined;

    if (item.id === APPS_ID && navbar.hover && item.settings) {
      return {
        ...item,
        position: position ?? item.position,
        settings: { hover: true, ...item.settings },
      };
    }

    return position ? { ...item, position } : item;
  });

  if (added.includes('settingsButton')) {
    const pinned = next.filter(({ id, type, position, settings }) => {
      const shown = type === 'quicklinks' ? settings?.show === 'button' : visible[id];

      return position && shown;
    });

    const beside = pinned
      .filter(({ id }) => id in visible)
      .toSorted((a, b) => a.position!.x - b.position!.x)[0]?.position;

    const size = buttonSize(zoom);
    const taken = pinned.map(({ position }) => ({ position: position!, size }));
    const hidden = next.filter(({ id }) => fresh && visible[id] === false);
    const cog = next.find(({ id }) => id === 'settingsButton')!;

    for (const item of [...(settingsInCorner ? [] : [cog]), ...hidden]) {
      const position = freeSlot(beside ?? CORNER, size, taken);

      next[next.indexOf(item)] = { ...item, position };
      taken.push({ position, size });
    }

    const buttons = [
      ...(visible.maximise ? [maximise] : []),
      ...(visible.refresh ? [refresh] : []),
    ];

    moved['settings:settingsButton'] = values['settings:settingsButton'] ?? {
      enabled: true,
      zoom: beside ? zoom : 100,
      hover: buttons.length > 0 && buttons.every(({ hover }) => hover),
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
