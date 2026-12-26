import { getSetting, resetSetting, schema, setSetting, settingsStore } from '@/lib/settings';

import { followersOf } from '@/features/quote/api/links';
import { placeInRow } from '@/features/widgets/api/geometry/buttons';
import { columnOf, isPinnedButton, isSide } from '@/features/widgets/api/items/read';
import { isPair, pairGroup, pairOf, pairUp } from '@/features/widgets/api/pairs';
import { isButton, isZoomable, PRIMARY_TYPES, WIDGETS } from '@/features/widgets/registry/registry';
import type { Column, Position, PrimaryType, WidgetItem } from '@/features/widgets/settings';

type Layout = Partial<Record<PrimaryType, Column | Position>>;

export const LAYOUT_NAMES = ['default', 'clock', 'search', 'side', 'spread'] as const;

export type LayoutName = (typeof LAYOUT_NAMES)[number];

export const LAYOUTS: Record<LayoutName, Layout> = {
  default: {
    search: { anchor: 'top-left', x: 16, y: 16 },
    greeting: 'center',
    time: 'center',
    quote: 'center',
    quoteInfo: 'center',
  },
  clock: { time: 'center' },
  search: {
    time: 'center',
    search: 'center',
    quote: { anchor: 'bottom', x: 0, y: 16 },
    quoteInfo: 'center',
  },
  side: { greeting: 'left', time: 'left', date: 'left', quote: 'left', quoteInfo: 'left' },
  spread: {
    greeting: { anchor: 'top-left', x: 16, y: 16 },
    time: 'center',
    date: 'center',
    quote: { anchor: 'bottom', x: 0, y: 16 },
    quoteInfo: 'center',
  },
};

const CORNER = schema.widgets.items.find(({ id }) => id === 'settingsButton')!.position!;

const placeIn = (item: WidgetItem, place: Column | Position): WidgetItem => {
  return typeof place === 'string'
    ? { ...item, position: null, column: place }
    : { ...item, position: place };
};

const resetItem = (item: WidgetItem): WidgetItem => {
  const { type, width, height, settings } = item;
  const column = columnOf(item);

  return {
    ...item,
    position: null,
    column: isSide(column) ? 'center' : column,
    width: WIDGETS[type].size ? width : null,
    height: WIDGETS[type].size ? height : null,
    settings: isZoomable(type) ? { ...settings, zoom: schema[type].zoom } : settings,
  };
};

function putBack(before: WidgetItem[], created: string) {
  const current = getSetting('widgets.items').filter(({ id }) => id !== created);
  const known = new Set(before.map(({ id }) => id));

  const restored = before.map((item) => {
    const settings = current.find(({ id }) => id === item.id)?.settings;

    if (!settings || !item.settings) {
      return item;
    }

    return {
      ...item,
      settings: isZoomable(item.type) ? { ...settings, zoom: item.settings.zoom } : settings,
    };
  });

  setSetting('widgets.items', [...restored, ...current.filter(({ id }) => !known.has(id))]);
}

const holdsMain = (items: WidgetItem[], group: WidgetItem) => {
  return isPair(items, group) && pairOf(items, 'quote') === group;
};

function arrange(layout: Layout) {
  const items = getSetting('widgets.items');
  const controls = getSetting('widgets.controls');
  const zooms = PRIMARY_TYPES.map((type) => [type, getSetting(`${type}.zoom`)] as const);

  const defaults = schema.widgets.items;
  const placed = Object.entries(layout).map(([id, place]) => {
    return placeIn(
      defaults.find((item) => item.id === id)!,
      place,
    );
  });

  const others = defaults.filter(({ id }) => !(id in layout));
  const state = settingsStore.getState();
  const added = items.filter((item) => item.settings !== null && !holdsMain(items, item));
  const buttons = added.filter((item) => isPinnedButton(state, item)).map(({ id }) => id);
  const places = placeInRow(
    [...buttons.toReversed(), 'maximise', 'refresh', 'settingsButton'],
    CORNER,
  );

  const rearranged = added.map((item) => {
    return { ...resetItem(item), position: (buttons.includes(item.id) && places[item.id]) || null };
  });

  const arranged = [...placed, ...others, ...rearranged];
  const group = pairGroup('quote');

  setSetting('widgets.items', pairUp(arranged, 'quote', 'quoteInfo', group));
  resetSetting('widgets.controls');
  PRIMARY_TYPES.forEach((type) => resetSetting(`${type}.zoom`));

  return () => {
    putBack(items, group.id);
    setSetting('widgets.controls', controls);
    zooms.forEach(([type, zoom]) => setSetting(`${type}.zoom`, zoom));
  };
}

export const resetLayout = () => arrange({});

export function applyLayout(name: LayoutName) {
  const layout = LAYOUTS[name];
  const state = settingsStore.getState();
  const withoutInfo = state.quote.enabled && !followersOf(state, 'quote').length;
  const enabled = PRIMARY_TYPES.map((type) => [type, getSetting(`${type}.enabled`)] as const);
  const undoArrange = arrange(layout);

  PRIMARY_TYPES.filter((type) => !isButton(type)).forEach((type) => {
    setSetting(`${type}.enabled`, type in layout && !(type === 'quoteInfo' && withoutInfo));
  });

  return () => {
    undoArrange();
    enabled.forEach(([type, on]) => setSetting(`${type}.enabled`, on));
  };
}
