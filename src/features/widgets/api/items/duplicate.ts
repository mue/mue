import { settingsStore } from '@/lib/settings';

import { followersOf } from '@/features/quote/api/links';
import { BUTTON_GAP, buttonSize } from '@/features/widgets/api/geometry/buttons';
import { stagger } from '@/features/widgets/api/items/add';
import { save } from '@/features/widgets/api/items/change';
import { createCopy } from '@/features/widgets/api/items/create';
import {
  inColumn,
  items,
  isShown,
  findWidget,
  widgetZoom,
} from '@/features/widgets/api/items/read';
import { pairOf } from '@/features/widgets/api/pairs';
import { isButton } from '@/features/widgets/registry/registry';
import { type WidgetItem } from '@/features/widgets/settings';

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
