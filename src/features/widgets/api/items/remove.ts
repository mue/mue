import { settingsStore } from '@/lib/settings';

import { followersOf } from '@/features/quote/api/links';
import { save, setEnabled } from '@/features/widgets/api/items/change';
import { inColumn, items, findWidget } from '@/features/widgets/api/items/read';
import { pairOf, siblingIn, splitPair } from '@/features/widgets/api/pairs';
import { isPrimary } from '@/features/widgets/registry/registry';
import { type WidgetItem } from '@/features/widgets/settings';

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
