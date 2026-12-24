import { getSetting, setSetting } from '@/lib/settings';

import type { TodoItem } from '@/features/todo/settings';

export type Todo = TodoItem & { id: string };

export const withIds = (items: TodoItem[]): Todo[] => {
  return items.map((item, index) => ({ ...item, id: item.id ?? `item-${index}` }));
};

export function clearDone(scope: string | null) {
  const items = withIds(getSetting('todo.items', scope));
  const cleared = items.filter(({ done }) => done);

  setSetting(
    'todo.items',
    items.filter(({ done }) => !done),
    scope,
  );

  return () => {
    const current = withIds(getSetting('todo.items', scope));
    const missing = cleared.filter(({ id }) => !current.some((item) => item.id === id));

    setSetting('todo.items', [...current, ...missing], scope);
  };
}
