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

import { followersOf, quoteWithoutInfo } from '@/features/quote/api/links';
import { BUTTON_GAP, buttonSize, type PinnedButton } from '@/features/widgets/api/geometry';
import { pairGroup, pairOf, pairUp, siblingIn, splitPair } from '@/features/widgets/api/pairs';
import {
  isButton,
  isPrimary,
  isZoomable,
  WIDGETS,
  type PrimaryType,
  type WidgetType,
} from '@/features/widgets/registry/registry';
import {
  isControl,
  type Column,
  type Position,
  type WidgetItem,
} from '@/features/widgets/settings';

export const COLUMNS: Column[] = ['left', 'center', 'right'];

export const columnOf = (item: WidgetItem) => item.column ?? 'center';
export const isSide = (column: string): column is Column => {
  return (COLUMNS as string[]).includes(column);
};

export const anchorOf = (item: WidgetItem) => {
  const column = columnOf(item);

  return item.position?.anchor ?? (isSide(column) ? column : 'center');
};

export const inColumn = (items: WidgetItem[], column: string) => {
  return items.filter((item) => item.position === null && columnOf(item) === column);
};

const items = () => getSetting('widgets.items');
const save = (next: WidgetItem[]) => setSetting('widgets.items', next);

export const isShown = (state: Settings, { type, settings, hidden }: WidgetItem) => {
  return settings !== null ? !hidden : isPrimary(type) && state[type].enabled;
};

export function useShownWidgets() {
  return useStore(
    settingsStore,
    useShallow((state) => state.widgets.items.filter((item) => isShown(state, item))),
  );
}

const HIDES_BEHIND_BUTTON = new Set<WidgetType>(['notes', 'todo', 'quicklinks']);

export const isShownAsButton = (state: Settings, { id, type }: WidgetItem) => {
  return HIDES_BEHIND_BUTTON.has(type) && readScoped(state, `${type}.show`, id) === 'button';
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

export function createCopy(type: WidgetType, settings: object): WidgetItem {
  return {
    id: createId(type),
    type,
    position: null,
    width: WIDGETS[type].size?.width ?? null,
    height: WIDGETS[type].size?.height ?? null,
    settings: structuredClone(
      isPrimary(type) ? { ...settings, enabled: true } : settings,
    ) as Record<string, unknown>,
  };
}

const defaultItem = (type: PrimaryType) => schema.widgets.items.find(({ id }) => id === type)!;

const DOWN = { x: 0, y: 48 };
const ACROSS = { x: 51, y: 0 };

export function stagger(start: Position, step = DOWN): Position {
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

export function addVariant(type: WidgetType, variant: string) {
  const { place, settings } = WIDGETS[type].variants![variant]!;

  const copy = {
    ...createCopy(type, { ...schema[type], ...settings }),
    position: stagger(place),
  };

  save([...items(), copy]);
  return copy.id;
}

function showAgain({ id, type }: WidgetItem) {
  const { place } = WIDGETS[type];

  save(
    items().map((item) => {
      return item.id === id
        ? { ...item, hidden: undefined, position: place ? stagger(place) : null, column: undefined }
        : item;
    }),
  );

  return id;
}

const infoCopy = (quote: string): WidgetItem => {
  return createCopy('quoteInfo', { ...schema.quoteInfo, quote });
};

function pairPinned(quote: string, info: string) {
  const follower = findWidget(info);

  if (follower?.position === null && columnOf(follower) === 'center') {
    save(pairUp(items(), quote, info, { ...pairGroup(quote), id: createId('group') }));
  }
}

function bringInfo(quote: string) {
  const state = settingsStore.getState();

  if (followersOf(state, quote).length) {
    return;
  }

  const primary = items().find(({ id }) => id === 'quoteInfo');

  if (quote === 'quote' && primary && !isShown(state, primary)) {
    setSetting('quoteInfo.quote', quote);
    setEnabled('quoteInfo', true);
    pairPinned(quote, primary.id);
    return;
  }

  const index = items().findIndex(({ id }) => id === quote);
  const info = { ...infoCopy(quote), column: items()[index]?.column };

  save(items().toSpliced(index + 1, 0, info));
  pairPinned(quote, info.id);
}

export function addWidget(type: WidgetType) {
  const link = quoteWithoutInfo(settingsStore.getState());
  const id = addOne(type);

  if (type === 'quote') {
    bringInfo(id);
  }

  if (type === 'quoteInfo') {
    setSetting('quoteInfo.quote', link, id);
    pairPinned(link, id);
  }

  return id;
}

function addOne(type: WidgetType) {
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

  const kept = items().find((item) => item.hidden && item.type === type && type !== 'group');

  if (kept) {
    return showAgain(kept);
  }

  const { kind, place = null } = WIDGETS[isButton(type) ? 'settingsButton' : type];
  const start = kind ? place : null;

  const copy = {
    ...createCopy(type, schema[type]),
    position: start && stagger(start, isButton(type) ? ACROSS : DOWN),
  };

  save([...items(), copy]);
  return copy.id;
}

function relink(copies: Map<string, string>) {
  const isCopy = new Set(copies.values());

  save(
    items().map((item) => {
      const link = copies.get(String(item.settings?.quote));

      return link && item.type === 'quoteInfo' && isCopy.has(item.id)
        ? { ...item, settings: { ...item.settings, quote: link } }
        : item;
    }),
  );
}

export function duplicateWidget(id: string) {
  const all = items();
  const pair = pairOf(all, id);
  const copies = new Map<string, string>();

  if (findWidget(id)?.type !== 'quote') {
    const copy = duplicateOne(id, copies);

    relink(copies);
    return copy;
  }

  if (pair) {
    duplicateOne(pair.id, copies);
    relink(copies);
    return copies.get(id) ?? null;
  }

  const [follower] = followersOf(settingsStore.getState(), id);
  const beside = follower && all.indexOf(follower) === all.findIndex((item) => item.id === id) + 1;
  const copy = duplicateOne(id, copies);
  const info = follower && duplicateOne(follower.id, copies);

  if (copy && info && beside) {
    const moved = findWidget(info)!;
    const rest = items().filter((item) => item !== moved);

    save(rest.toSpliced(rest.findIndex((item) => item.id === copy) + 1, 0, moved));
  }

  relink(copies);
  return copy;
}

function duplicateOne(id: string, copies: Map<string, string>) {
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
    .map((item) => {
      const member = {
        ...createCopy(item.type, item.settings ?? state[item.type]),
        column: copy.id,
        width: item.width,
        height: item.height,
      };

      copies.set(item.id, member.id);
      return member;
    });

  copies.set(id, copy.id);
  save(all.toSpliced(index + 1, 0, copy, ...members));
  return copy.id;
}

export function removeWidget(id: string) {
  const before = items();
  const pair = pairOf(before, id);
  const isQuote = findWidget(id)?.type === 'quote';

  const followers = isQuote ? followersOf(settingsStore.getState(), id).map((item) => item.id) : [];
  const stays = pair && (isQuote ? id : siblingIn(before, pair, id)?.id);

  if (pair && stays) {
    save(splitPair(before, pair.id, { [stays]: pair.position }));
  }

  const steps = [...followers, id].map(removeOne);
  const after = items();

  return () => {
    const untouched = items() === after;

    steps.toReversed().forEach((undo) => undo());

    if (untouched) {
      save(before);
    }
  };
}

function removeOne(id: string) {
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
  return isZoomable(type)
    ? (readScoped(settingsStore.getState(), `${type}.zoom`, id) as number)
    : 100;
};

export function setWidgetZoom(id: string, type: WidgetType, zoom: number) {
  if (isZoomable(type)) {
    setSetting(`${type}.zoom`, zoom, id);
  }
}
