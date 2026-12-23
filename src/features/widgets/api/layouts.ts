import { getSetting, resetSetting, schema, setSetting } from '@/lib/settings';

import { columnOf, isPrimary, isSide } from '@/features/widgets/api/items';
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
  },
  clock: { time: 'center' },
  search: {
    time: 'center',
    search: 'center',
    quote: { anchor: 'bottom', x: 0, y: 16 },
  },
  side: { greeting: 'left', time: 'left', date: 'left', quote: 'left' },
  spread: {
    greeting: { anchor: 'top-left', x: 16, y: 16 },
    time: 'center',
    date: 'center',
    quote: { anchor: 'bottom', x: 0, y: 16 },
  },
};

const PRIMARY_TYPES = schema.widgets.items.map(({ type }) => type).filter(isPrimary);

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
    width: type === 'embed' ? width : null,
    height: type === 'embed' ? height : null,
    settings: isPrimary(type) ? { ...settings, zoom: schema[type].zoom } : settings,
  };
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
  const added = items.filter(({ settings }) => settings !== null).map(resetItem);

  setSetting('widgets.items', [...placed, ...others, ...added]);
  resetSetting('widgets.controls');
  PRIMARY_TYPES.forEach((type) => resetSetting(`${type}.zoom`));

  return () => {
    setSetting('widgets.items', items);
    setSetting('widgets.controls', controls);
    zooms.forEach(([type, zoom]) => setSetting(`${type}.zoom`, zoom));
  };
}

export const resetLayout = () => arrange({});

export function applyLayout(name: LayoutName) {
  const layout = LAYOUTS[name];
  const enabled = PRIMARY_TYPES.map((type) => [type, getSetting(`${type}.enabled`)] as const);
  const undoArrange = arrange(layout);

  PRIMARY_TYPES.forEach((type) => setSetting(`${type}.enabled`, type in layout));

  return () => {
    undoArrange();
    enabled.forEach(([type, on]) => setSetting(`${type}.enabled`, on));
  };
}
