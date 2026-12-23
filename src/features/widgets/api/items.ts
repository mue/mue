import { useMemo } from 'react';

import {
  getSetting,
  readScoped,
  schema,
  setSetting,
  settingsStore,
  useSetting,
  type Settings,
} from '@/lib/settings';

import type { Column, PrimaryType, WidgetItem, WidgetType } from '@/features/widgets/settings';

export const EMBED_SIZE = { width: 400, height: 300 };
export const COLUMNS: Column[] = ['left', 'center', 'right'];

export const columnOf = (item: WidgetItem) => item.column ?? 'center';
export const anchorOf = (item: WidgetItem) => item.position?.anchor ?? columnOf(item);

export const inColumn = (items: WidgetItem[], column: Column) => {
  return items.filter((item) => item.position === null && columnOf(item) === column);
};

const items = () => getSetting('widgets.items');
const save = (next: WidgetItem[]) => setSetting('widgets.items', next);

export const isShown = (state: Settings, { type, settings }: WidgetItem) => {
  return settings !== null || (type !== 'embed' && state[type].enabled);
};

export function useShownWidgets() {
  const all = useSetting('widgets.items');

  const enabled = {
    search: useSetting('search.enabled'),
    greeting: useSetting('greeting.enabled'),
    time: useSetting('time.enabled'),
    quicklinks: useSetting('quicklinks.enabled'),
    quote: useSetting('quote.enabled'),
    date: useSetting('date.enabled'),
    message: useSetting('message.enabled'),
    weather: useSetting('weather.enabled'),
  };

  const shown = JSON.stringify(enabled);

  return useMemo(() => {
    const visible = JSON.parse(shown) as Record<PrimaryType, boolean>;

    return all.filter(
      ({ type, settings }) => settings !== null || (type !== 'embed' && visible[type]),
    );
  }, [all, shown]);
}

export const findWidget = (id: string | null | undefined) => {
  return items().find((item) => item.id === id);
};

const setEnabled = (type: PrimaryType, enabled: boolean) => {
  return setSetting(`${type}.enabled`, enabled);
};

const createId = (type: WidgetType) => `${type}-${Math.random().toString(36).slice(2, 10)}`;

function createCopy(type: WidgetType, settings: object): WidgetItem {
  return {
    id: createId(type),
    type,
    position: null,
    width: type === 'embed' ? EMBED_SIZE.width : null,
    height: type === 'embed' ? EMBED_SIZE.height : null,
    settings: structuredClone(
      type === 'embed' ? settings : { ...settings, enabled: true },
    ) as Record<string, unknown>,
  };
}

export function addWidget(type: WidgetType) {
  const primary = items().find((item) => item.id === type);

  if (primary && type !== 'embed' && !isShown(settingsStore.getState(), primary)) {
    setEnabled(type, true);
    return primary.id;
  }

  const copy = createCopy(type, schema[type]);

  save([...items(), copy]);
  return copy.id;
}

export function duplicateWidget(id: string) {
  const all = items();
  const index = all.findIndex((item) => item.id === id);
  const original = all[index];

  if (!original) {
    return null;
  }

  const { type, position, column, width, height } = original;
  const settings = original.settings ?? settingsStore.getState()[type];

  const copy: WidgetItem = {
    ...createCopy(type, settings),
    position: position && { ...position, x: position.x + 24, y: position.y + 24 },
    column,
    width,
    height,
  };

  save(all.toSpliced(index + 1, 0, copy));
  return copy.id;
}

export function removeWidget(id: string) {
  const all = items();
  const index = all.findIndex((item) => item.id === id);
  const item = all[index];

  if (!item) {
    return () => {};
  }

  const { type } = item;

  if (item.settings === null && type !== 'embed') {
    setEnabled(type, false);
    return () => setEnabled(type, true);
  }

  save(all.toSpliced(index, 1));

  return () => {
    const current = items();

    if (!current.some((other) => other.id === id)) {
      save(current.toSpliced(index, 0, item));
    }
  };
}

export function updateWidget(
  id: string,
  changes: Partial<Pick<WidgetItem, 'position' | 'width' | 'height'>>,
) {
  return save(items().map((item) => (item.id === id ? { ...item, ...changes } : item)));
}

export function moveToColumn(id: string, index: number, column: Column = 'center') {
  const state = settingsStore.getState();
  const moved = findWidget(id);

  if (!moved) {
    return;
  }

  const others = items().filter((item) => item.id !== id);
  const stack = inColumn(others, column).filter((item) => isShown(state, item));
  const next = stack[index];
  const last = stack.at(-1);

  const at = next ? others.indexOf(next) : last ? others.indexOf(last) + 1 : others.length;

  save(others.toSpliced(at, 0, { ...moved, position: null, column }));
}

export function reorderWidgets(shown: WidgetItem[]) {
  const order = [...shown];
  const ids = new Set(shown.map((item) => item.id));

  return save(items().map((item) => (ids.has(item.id) ? order.shift()! : item)));
}

export const widgetZoom = (id: string, type: WidgetType) => {
  return type === 'embed'
    ? 100
    : (readScoped(settingsStore.getState(), `${type}.zoom`, id) as number);
};

export function setWidgetZoom(id: string, type: WidgetType, zoom: number) {
  if (type !== 'embed') {
    setSetting(`${type}.zoom`, zoom, id);
  }
}
