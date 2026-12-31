import type { Settings } from '@/lib/settings';
import { schema } from '@/lib/settings/schema';

import { ADDED_LATER, keysOf, pick, pickLook } from '@/features/setups/api/format/look';
import { isShown } from '@/features/widgets/api/items/read';
import {
  isPrimary,
  PRIMARY_TYPES,
  WIDGETS,
  type PrimaryType,
  type WidgetType,
} from '@/features/widgets/registry/registry';
import type { WidgetItem } from '@/features/widgets/settings';

type Values = Record<string, unknown>;

type Placed = Pick<
  WidgetItem,
  'id' | 'position' | 'column' | 'width' | 'height' | 'hidden' | 'settings'
>;

export type Snapshot = {
  look: ReturnType<typeof pickLook>;
  controls: Settings['widgets']['controls'];
  items: Placed[];
  sections: Record<string, Values>;
};

export type Added = Record<string, Values>;

export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const without = (values: Values, keys: string[]) => {
  return Object.fromEntries(Object.entries(values).filter(([key]) => !keys.includes(key)));
};

const lookKeys = (type: WidgetType) => [
  ...keysOf(type, ['look']),
  ...(WIDGETS[type].links ?? []),
  ...(isPrimary(type) ? ['enabled'] : []),
];

const personal = (type: WidgetType, settings: Values) => {
  return pick(settings, keysOf(type, ['content', 'private']));
};

const placedOf = ({ id, type, position, column, width, height, hidden, settings }: WidgetItem) => ({
  id,
  position,
  column,
  width,
  height,
  hidden,
  settings: settings && pick(settings, lookKeys(type)),
});

export function takeSnapshot(state: Settings): Snapshot {
  const { items, controls } = state.widgets;

  const sections = PRIMARY_TYPES.map((type) => {
    return [type, pick(state[type] as Values, lookKeys(type))] as const;
  });

  return {
    look: pickLook(state),
    controls,
    sections: Object.fromEntries(sections),
    items: items.map(placedOf),
  };
}

export const shownIds = (state: Settings) => {
  return state.widgets.items.filter((item) => isShown(state, item)).map(({ id }) => id);
};

const addedSince = (state: Settings, shown: string[] | undefined) => {
  return new Set(shown && shownIds(state).filter((id) => !shown.includes(id)));
};

export type Changes = { added: Added; shown?: string[] };

export function withAddedSince(before: Snapshot, state: Settings, { shown }: Changes): Snapshot {
  const since = addedSince(state, shown);

  const items = state.widgets.items.filter(({ id }) => since.has(id));
  const known = new Set(before.items.map(({ id }) => id));
  const current = new Map(items.map((item) => [item.id, placedOf(item)]));

  const sections = items
    .filter(({ settings }) => settings === null)
    .map(({ type }) => [type, pick(state[type] as Values, lookKeys(type))] as const);

  return {
    ...before,
    sections: { ...before.sections, ...Object.fromEntries(sections) },
    items: [
      ...before.items.map((item) => current.get(item.id) ?? item),
      ...[...current.values()].filter(({ id }) => !known.has(id)),
    ],
  };
}

export function restoreSnapshot(
  state: Settings,
  snapshot: Snapshot,
  { added, shown }: Changes,
): Settings {
  const { items } = state.widgets;
  const known = new Set(snapshot.items.map(({ id }) => id));
  const since = addedSince(state, shown);

  const restored = snapshot.items.flatMap(({ settings, ...placed }) => {
    const item = items.find(({ id }) => id === placed.id);

    if (!item || since.has(item.id)) {
      return item ? [item] : [];
    }

    return [{ ...item, ...placed, settings: item.settings && { ...item.settings, ...settings } }];
  });

  const isUntouched = ({ id, type, settings }: WidgetItem) => {
    const before = added[id];

    return before && settings && same(personal(type, settings), personal(type, before));
  };

  const others = items
    .filter((item) => !known.has(item.id))
    .filter((item) => since.has(item.id) || !isUntouched(item))
    .map((item) => ({
      ...item,
      hidden: item.id in added && !since.has(item.id) ? true : undefined,
    }));

  const sections = Object.entries(snapshot.sections)
    .filter(([type]) => !since.has(type))
    .map(([type, look]) => [type, { ...state[type as PrimaryType], ...look }] as const);

  const { background: unsetBackground, photoInfo: _, ...unsetApp } = pickLook(schema);
  const { background, photoInfo, ...app } = {
    ...without(unsetApp, ADDED_LATER.app),
    ...snapshot.look,
  };

  return {
    ...state,
    ...Object.fromEntries(sections),
    app: { ...state.app, ...app },
    background: {
      ...state.background,
      ...without(unsetBackground, ADDED_LATER.background),
      ...background,
    },
    photoInfo: { ...state.photoInfo, ...photoInfo },
    widgets: { ...state.widgets, controls: snapshot.controls, items: [...restored, ...others] },
  };
}

export type SetupBackup = Changes & {
  setup: string;
  before: Snapshot;
  enabled: Record<string, boolean>;
  packs?: string[];
};
