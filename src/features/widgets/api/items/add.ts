import { schema, setSetting, settingsStore } from '@/lib/settings';

import { quoteWithoutInfo } from '@/features/quote/api/links';
import { save, setEnabled } from '@/features/widgets/api/items/change';
import { createCopy } from '@/features/widgets/api/items/create';
import { pairPinned, bringInfo } from '@/features/widgets/api/items/quote-author';
import { items, isShown } from '@/features/widgets/api/items/read';
import {
  isButton,
  isPrimary,
  WIDGETS,
  type PrimaryType,
  type WidgetType,
} from '@/features/widgets/registry/registry';
import { type Position, type WidgetItem } from '@/features/widgets/settings';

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
