import { groupSettings } from '@/features/widgets/group/group-widget';
import type { Position, WidgetItem } from '@/features/widgets/settings';

export const pairGroup = (quote: string): WidgetItem => ({
  id: `group-${quote}`,
  type: 'group',
  position: null,
  width: null,
  height: null,
  settings: { ...groupSettings, background: 'none' },
});

const membersOf = (items: WidgetItem[], group: string) => {
  return items.filter(({ position, column }) => position === null && column === group);
};

export function isPair(items: WidgetItem[], { id, type, position, settings }: WidgetItem) {
  if (type !== 'group' || !position || settings?.background !== 'none' || settings.description) {
    return false;
  }

  const types = membersOf(items, id).map((member) => member.type);

  return types.length === 2 && types.includes('quote') && types.includes('quoteInfo');
}

export function pairOf(items: WidgetItem[], id: string | null) {
  const item = items.find((other) => other.id === id);
  const group = item?.position === null && items.find((other) => other.id === item.column);

  return group && isPair(items, group) ? group : undefined;
}

export const siblingIn = (items: WidgetItem[], group: WidgetItem, id: string) => {
  return membersOf(items, group.id).find((member) => member.id !== id);
};

export function splitPair(
  items: WidgetItem[],
  group: string,
  places: Record<string, Position | null>,
) {
  return items
    .filter(({ id }) => id !== group)
    .map((item) => {
      return item.column === group
        ? { ...item, position: places[item.id] ?? null, column: undefined }
        : item;
    });
}

export function pairUp(items: WidgetItem[], quote: string, info: string, group: WidgetItem) {
  const pinned = items.find(({ id }) => id === quote);
  const follower = items.find(({ id }) => id === info);

  if (!pinned?.position || !follower) {
    return items;
  }

  const inGroup = { position: null, column: group.id };

  return items
    .filter((item) => item !== follower)
    .flatMap((item) => {
      return item === pinned
        ? [
            { ...group, position: pinned.position },
            { ...pinned, ...inGroup },
            { ...follower, ...inGroup },
          ]
        : [item];
    });
}

export function isInRow(items: WidgetItem[], id: string | null) {
  const item = items.find((other) => other.id === id);
  const group = item?.position === null && items.find((other) => other.id === item.column);

  return Boolean(group && group.type === 'group' && group.settings?.direction === 'row');
}
