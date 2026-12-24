import type { Settings } from '@/lib/settings';

import { pick, pickLook } from '@/features/setups/api/look';
import {
  isPrimary,
  PRIMARY_TYPES,
  WIDGETS,
  type PrimaryType,
  type WidgetType,
} from '@/features/widgets/definitions';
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

export const keysOf = (type: WidgetType, kinds: string[]) => {
  return Object.entries(WIDGETS[type].sharing)
    .filter(([, sharing]) => kinds.includes(sharing))
    .map(([key]) => key);
};

const lookKeys = (type: WidgetType) => [
  ...keysOf(type, ['look']),
  ...(isPrimary(type) ? ['enabled'] : []),
];

const personal = (type: WidgetType, settings: Values) => {
  return pick(settings, keysOf(type, ['content', 'private']));
};

export function takeSnapshot(state: Settings): Snapshot {
  const { items, controls } = state.widgets;

  const sections = PRIMARY_TYPES.map((type) => {
    return [type, pick(state[type] as Values, lookKeys(type))] as const;
  });

  return {
    look: pickLook(state),
    controls,
    sections: Object.fromEntries(sections),
    items: items.map(({ id, type, position, column, width, height, hidden, settings }) => ({
      id,
      position,
      column,
      width,
      height,
      hidden,
      settings: settings && pick(settings, lookKeys(type)),
    })),
  };
}

export function restoreSnapshot(state: Settings, snapshot: Snapshot, added: Added = {}): Settings {
  const { items } = state.widgets;
  const known = new Set(snapshot.items.map(({ id }) => id));

  const restored = snapshot.items.flatMap(({ settings, ...placed }) => {
    const item = items.find(({ id }) => id === placed.id);

    return item
      ? [{ ...item, ...placed, settings: item.settings && { ...item.settings, ...settings } }]
      : [];
  });

  const isUntouched = ({ id, type, settings }: WidgetItem) => {
    const before = added[id];

    return before && settings && same(personal(type, settings), personal(type, before));
  };

  const others = items
    .filter((item) => !known.has(item.id) && !isUntouched(item))
    .map((item) => (item.id in added ? { ...item, hidden: true } : item));

  const sections = Object.entries(snapshot.sections).map(([type, look]) => {
    return [type, { ...state[type as PrimaryType], ...look }] as const;
  });

  const { background, ...app } = snapshot.look;

  return {
    ...state,
    ...Object.fromEntries(sections),
    app: { ...state.app, ...app },
    background: { ...state.background, ...background },
    widgets: { ...state.widgets, controls: snapshot.controls, items: [...restored, ...others] },
  };
}

export type SetupBackup = {
  setup: string;
  before: Snapshot;
  added: Added;
  enabled: Record<string, boolean>;
};
