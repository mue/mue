import type { StoredValues } from '@/lib/storage/backend';

type Values = Record<string, unknown>;
type Item = { id: string; type?: string; settings: Values | null };

const HIDDEN_DETAILS = {
  description: false,
  cloudiness: false,
  humidity: false,
  visibility: false,
  windSpeed: false,
  atmosphericPressure: false,
};

export const FORMER_SETTINGS = {
  time: {
    analogue: {
      hourHand: true,
      minuteHand: true,
      secondHand: false,
      hourMarks: false,
      minuteMarks: false,
      round: false,
    },
  },
  date: { shortFormat: 'DMY', longFormat: 'DMY' },
  weather: { extraInfo: { showLocation: true, ...HIDDEN_DETAILS, windDirection: false } },
  quicklinks: {
    pinned: false,
    grouping: { enabled: false, showHeaders: true, collapsible: true },
  },
};

const defined = (values: Values) => {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));
};

function marksOf({ hourMarks, minuteMarks }: Values) {
  if (hourMarks === undefined && minuteMarks === undefined) {
    return undefined;
  }

  return minuteMarks ? 'all' : hourMarks ? 'hours' : 'none';
}

const CURRENT: Record<string, (settings: Values) => Values> = {
  time: ({ analogue, ...rest }) => {
    const { secondHand, round, ...others } = (analogue ?? {}) as Values;

    return { ...defined({ secondHand, round, marks: marksOf(others) }), ...rest };
  },
  date: ({ longFormat, shortFormat, ...rest }) => {
    return { ...defined({ format: rest.type === 'short' ? shortFormat : longFormat }), ...rest };
  },
  weather: ({ extraInfo, ...rest }) => {
    if (rest.type !== 'custom') {
      return rest;
    }

    const { showLocation: _, windDirection: _direction, ...chosen } = (extraInfo ?? {}) as Values;

    return { details: { ...HIDDEN_DETAILS, ...chosen }, ...rest, type: 'expanded' };
  },
  quicklinks: ({ pinned, grouping, bookmarkSync, ...rest }) => {
    const grouped = (grouping as Values | undefined)?.enabled;
    const syncBookmarks = (bookmarkSync as Values | undefined)?.enabled;

    return { ...defined({ keepOpen: pinned, grouped, syncBookmarks }), ...rest };
  },
  background: ({ dayPhotos, ...rest }) => ({ match: dayPhotos ? 'time' : 'none', ...rest }),
  app: (settings) => ({ tabIconStyle: 'custom', ...settings }),
};

const FORMER_KEYS: Record<string, string[]> = {
  ...Object.fromEntries(
    Object.entries(FORMER_SETTINGS).map(([type, settings]) => [type, Object.keys(settings)]),
  ),
  quicklinks: [...Object.keys(FORMER_SETTINGS.quicklinks), 'bookmarkSync'],
  background: ['dayPhotos'],
};

const isFormer = (type: string, settings: Values) => {
  return (
    FORMER_KEYS[type]?.some((key) => key in settings) ||
    (type === 'weather' && settings.type === 'custom') ||
    (type === 'app' && Boolean(settings.tabIcon) && !('tabIconStyle' in settings))
  );
};

export const currentSettings = (type: string, settings: Values) => {
  return isFormer(type, settings) ? CURRENT[type]!(settings) : settings;
};

export function currentItems<T extends Item>(items: T[]): T[] {
  const converted = items.map((item) => {
    const settings = item.type && item.settings && currentSettings(item.type, item.settings);

    return settings && settings !== item.settings ? { ...item, settings } : item;
  });

  return converted.some((item, index) => item !== items[index]) ? converted : items;
}

const currentSections = (sections: Record<string, Values>) => {
  return Object.fromEntries(
    Object.entries(sections).map(([type, settings]) => {
      return [type, settings && currentSettings(type, settings)];
    }),
  );
};

type Widgets = { items?: Item[] };

export function withCurrentSettings(settings: object) {
  const sections = currentSections(settings as Record<string, Values>);
  const widgets = sections.widgets as Widgets | undefined;

  return widgets?.items
    ? { ...sections, widgets: { ...widgets, items: currentItems(widgets.items) } }
    : sections;
}

type Backup = {
  before: { items: Item[]; sections: Record<string, Values> };
  added: Record<string, Values>;
};

function currentBackup(backup: Backup | object, items: Item[]) {
  if (!('before' in backup)) {
    return withCurrentSettings(backup);
  }

  const { before, added } = backup;
  const types = new Map(items.map(({ id, type }) => [id, type]));
  const typeOf = (id: string) => types.get(id) ?? id.split('-')[0]!;

  return {
    ...backup,
    before: {
      ...before,
      sections: currentSections(before.sections),
      items: before.items.map((item) => {
        return item.settings
          ? { ...item, settings: currentSettings(typeOf(item.id), item.settings) }
          : item;
      }),
    },
    added: Object.fromEntries(
      Object.entries(added).map(([id, settings]) => [id, currentSettings(typeOf(id), settings)]),
    ),
  };
}

const PREFIX = 'settings:';
const BACKUP = 'library:presetBackup';

export function updateFormer(values: StoredValues): StoredValues {
  const changed: StoredValues = {};

  for (const type of Object.keys(CURRENT)) {
    const settings = values[PREFIX + type] as Values | undefined;
    const current = settings && currentSettings(type, settings);

    if (current !== settings) {
      changed[PREFIX + type] = current;
    }
  }

  const widgets = values[`${PREFIX}widgets`] as Widgets | undefined;
  const items = widgets?.items ?? [];
  const converted = currentItems(items);
  const backup = values[BACKUP] as object | null | undefined;

  if (converted !== items) {
    changed[`${PREFIX}widgets`] = { ...widgets, items: converted };
  }

  if (backup) {
    const current = currentBackup(backup, items);

    if (JSON.stringify(current) !== JSON.stringify(backup)) {
      changed[BACKUP] = current;
    }
  }

  return changed;
}

export function withCurrentPaths(values: Values, prefix = ''): Values {
  const result = { ...values };

  for (const type of Object.keys(CURRENT)) {
    const start = `${prefix}${type}.`;
    const paths = Object.keys(values).filter((path) => path.startsWith(start));

    const settings = Object.fromEntries(
      paths.map((path) => [path.slice(start.length), values[path]]),
    );

    const current = currentSettings(type, settings);

    if (current === settings) {
      continue;
    }

    for (const path of paths) {
      delete result[path];
    }

    for (const [key, value] of Object.entries(current)) {
      result[start + key] = value;
    }
  }

  return result;
}
