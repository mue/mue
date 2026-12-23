import { useMemo } from 'react';
import { useStore } from 'zustand';
import { useShallow } from 'zustand/react/shallow';

import {
  getSetting,
  readScoped,
  schema,
  setSetting,
  settingsStore,
  type Settings,
} from '@/lib/settings';

import { BUTTON_GAP, buttonSize, type PinnedButton } from '@/features/widgets/api/geometry';
import {
  isControl,
  type Column,
  type Position,
  type PrimaryType,
  type WidgetItem,
  type WidgetType,
} from '@/features/widgets/settings';

export const EMBED_SIZE = { width: 400, height: 300 };
export const COLUMNS: Column[] = ['left', 'center', 'right'];

export const columnOf = (item: WidgetItem) => item.column ?? 'center';
export const isSide = (column: string): column is Column => {
  return (COLUMNS as string[]).includes(column);
};

export const anchorOf = (item: WidgetItem) => {
  const column = columnOf(item);

  return item.position?.anchor ?? (isSide(column) ? column : 'center');
};

export const isPrimary = (type: WidgetType): type is PrimaryType =>
  type !== 'embed' && type !== 'group';

const CARDS = ['notes', 'todo', 'countdown', 'pomodoro', 'news'] as const satisfies PrimaryType[];

export const isCard = (type: WidgetType): type is (typeof CARDS)[number] => {
  return (CARDS as readonly WidgetType[]).includes(type);
};

const BUTTONS = ['refresh', 'maximise', 'settingsButton'] as const satisfies PrimaryType[];

export const isButton = (type: WidgetType): type is (typeof BUTTONS)[number] => {
  return (BUTTONS as readonly WidgetType[]).includes(type);
};

export const inColumn = (items: WidgetItem[], column: string) => {
  return items.filter((item) => item.position === null && columnOf(item) === column);
};

const items = () => getSetting('widgets.items');
const save = (next: WidgetItem[]) => setSetting('widgets.items', next);

export const isShown = (state: Settings, { type, settings }: WidgetItem) => {
  return settings !== null || (isPrimary(type) && state[type].enabled);
};

export function useShownWidgets() {
  return useStore(
    settingsStore,
    useShallow((state) => state.widgets.items.filter((item) => isShown(state, item))),
  );
}

export const isShownAsButton = (state: Settings, { id, type }: WidgetItem) => {
  return type === 'quicklinks' && readScoped(state, 'quicklinks.show', id) === 'button';
};

export const isPinnedButton = (state: Settings, item: WidgetItem) => {
  return item.position !== null && (isButton(item.type) || isShownAsButton(state, item));
};

const pinnedButtons = (state: Settings): PinnedButton[] => {
  return state.widgets.items
    .filter((item) => isShown(state, item) && isPinnedButton(state, item))
    .filter(({ type }) => type !== 'maximise' || state.background.enabled)
    .map(({ id, type, position }) => ({
      position: position!,
      size: buttonSize(readScoped(state, `${type}.zoom`, id) as number),
    }));
};

export function usePinnedButtons() {
  const buttons = useStore(settingsStore, (state) => JSON.stringify(pinnedButtons(state)));

  return useMemo(() => JSON.parse(buttons) as PinnedButton[], [buttons]);
}

export const useShownAsButton = (item: WidgetItem | undefined) => {
  return useStore(settingsStore, (state) => item !== undefined && isShownAsButton(state, item));
};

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
      isPrimary(type) ? { ...settings, enabled: true } : settings,
    ) as Record<string, unknown>,
  };
}

const defaultItem = (type: PrimaryType) => schema.widgets.items.find(({ id }) => id === type)!;

const DOWN = { x: 0, y: 48 };
const ACROSS = { x: 51, y: 0 };

function stagger(start: Position, step = DOWN): Position {
  const state = settingsStore.getState();

  const taken = items().some(
    (item) =>
      isShown(state, item) &&
      item.position?.anchor === start.anchor &&
      item.position.x === start.x &&
      item.position.y === start.y,
  );

  return taken ? stagger({ ...start, x: start.x + step.x, y: start.y + step.y }, step) : start;
}

export function addWorldClock() {
  const copy = {
    ...createCopy('time', { ...schema.time, type: 'world' }),
    position: stagger({ anchor: 'left', x: 16, y: 0 }),
  };

  save([...items(), copy]);
  return copy.id;
}

export function addWidget(type: WidgetType) {
  const primary = items().find((item) => item.id === type);

  if (!primary && isPrimary(type)) {
    save([...items(), defaultItem(type)]);
    setEnabled(type, true);
    return type;
  }

  if (primary && isPrimary(type) && !isShown(settingsStore.getState(), primary)) {
    setEnabled(type, true);
    return primary.id;
  }

  const start =
    isCard(type) || isButton(type)
      ? defaultItem(isButton(type) ? 'settingsButton' : type).position
      : null;

  const copy = {
    ...createCopy(type, schema[type]),
    position: start && stagger(start, isButton(type) ? ACROSS : DOWN),
  };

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

  const across = isButton(type)
    ? { x: Math.round(buttonSize(widgetZoom(id, type)) + BUTTON_GAP), y: 0 }
    : null;

  const copy: WidgetItem = {
    ...createCopy(type, settings),
    position:
      position &&
      (across
        ? stagger({ ...position, x: position.x + across.x }, across)
        : { ...position, x: position.x + 24, y: position.y + 24 }),
    column,
    width,
    height,
  };

  const state = settingsStore.getState();

  const members = inColumn(all, id)
    .filter((item) => type === 'group' && isShown(state, item))
    .map((item) => ({
      ...createCopy(item.type, item.settings ?? state[item.type]),
      column: copy.id,
      width: item.width,
      height: item.height,
    }));

  save(all.toSpliced(index + 1, 0, copy, ...members));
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

  if (item.settings === null && isPrimary(type)) {
    setEnabled(type, false);
    return () => setEnabled(type, true);
  }

  const members = new Set(type === 'group' ? inColumn(all, id).map((member) => member.id) : []);

  const moveMembers = (list: WidgetItem[], column: string) => {
    return list.map((other) => (members.has(other.id) ? { ...other, column } : other));
  };

  save(moveMembers(all.toSpliced(index, 1), 'center'));

  return () => {
    const current = items();

    if (!current.some((other) => other.id === id)) {
      save(moveMembers(current, id).toSpliced(index, 0, item));
    }
  };
}

export function updateWidget(
  id: string,
  changes: Partial<Pick<WidgetItem, 'position' | 'width' | 'height'>>,
) {
  return save(items().map((item) => (item.id === id ? { ...item, ...changes } : item)));
}

export function placeAll(positions: Record<string, Position>) {
  const ids = Object.keys(positions);

  if (ids.some((id) => !isControl(id))) {
    save(
      items().map((item) => {
        const position = positions[item.id];

        return position ? { ...item, position } : item;
      }),
    );
  }

  const controls = Object.fromEntries(Object.entries(positions).filter(([id]) => isControl(id)));

  if (Object.keys(controls).length) {
    setSetting('widgets.controls', { ...getSetting('widgets.controls'), ...controls });
  }
}

export function moveToColumn(id: string, index: number, column = 'center') {
  const state = settingsStore.getState();
  const moved = findWidget(id);

  if (!moved) {
    return;
  }

  const others = items().filter((item) => item.id !== id);
  const stack = inColumn(others, column).filter((item) => isShown(state, item));
  const current = inColumn(items(), column).filter((item) => isShown(state, item));

  if (current.indexOf(moved) === Math.min(index, stack.length)) {
    return;
  }

  const next = stack[index];
  const last = stack.at(-1);

  const at = next ? others.indexOf(next) : last ? others.indexOf(last) + 1 : others.length;

  save(others.toSpliced(at, 0, { ...moved, position: null, column }));
}

export const widgetZoom = (id: string, type: WidgetType) => {
  return isPrimary(type)
    ? (readScoped(settingsStore.getState(), `${type}.zoom`, id) as number)
    : 100;
};

export function setWidgetZoom(id: string, type: WidgetType, zoom: number) {
  if (isPrimary(type)) {
    setSetting(`${type}.zoom`, zoom, id);
  }
}
