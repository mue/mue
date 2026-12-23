import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { useT } from '@/lib/i18n';
import { getSetting, useSetting, useSettingActions, useWidgetScope } from '@/lib/settings';

import type { TodoItem } from '@/features/todo/settings';

export type Todo = TodoItem & { id: string };

const SETTLE_DELAY = 600;

const createId = () => Math.random().toString(36).slice(2, 10);

const withIds = (items: TodoItem[]): Todo[] => {
  return items.map((item, index) => ({ ...item, id: item.id ?? `item-${index}` }));
};

export function useTodo() {
  const t = useT();
  const scope = useWidgetScope();
  const stored = useSetting('todo.items');
  const { setSetting } = useSettingActions();

  const [settling, setSettling] = useState<string[]>([]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const items = useMemo(() => withIds(stored), [stored]);
  const active = items.filter(({ id, done }) => !done || settling.includes(id));
  const completed = items.filter(({ id, done }) => done && !settling.includes(id));

  const save = (next: TodoItem[]) => setSetting('todo.items', next);

  const change = (id: string, value: Partial<TodoItem>) => {
    save(items.map((item) => (item.id === id ? { ...item, ...value } : item)));
  };

  const stopSettling = (id: string) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setSettling((current) => current.filter((other) => other !== id));
  };

  const settle = (id: string) => {
    const current = withIds(getSetting('todo.items', scope));
    const item = current.find((other) => other.id === id);

    stopSettling(id);

    if (item?.done) {
      save([item, ...current.filter((other) => other !== item)]);
    }
  };

  const toggle = (item: Todo) => {
    if (!item.done) {
      change(item.id, { done: true });
      setSettling((current) => [...current, item.id]);
      timers.current.set(
        item.id,
        setTimeout(() => settle(item.id), SETTLE_DELAY),
      );
    } else if (settling.includes(item.id)) {
      stopSettling(item.id);
      change(item.id, { done: false });
    } else {
      save([...items.filter(({ id }) => id !== item.id), { ...item, done: false }]);
    }
  };

  const add = (value: string) => {
    const id = createId();

    save([...items, { id, value, done: false }]);
    return id;
  };

  const remove = (id: string) => {
    stopSettling(id);
    save(items.filter((item) => item.id !== id));
  };

  const reorder = (next: Todo[]) => save([...next, ...completed]);

  const clearCompleted = () => {
    save(items.filter(({ done }) => !done));

    toast(t('toasts.todo_cleared'), {
      action: { label: t('widgets.editor.undo'), onClick: () => save(items) },
    });
  };

  useEffect(() => {
    const pending = timers.current;

    return () => pending.forEach(clearTimeout);
  }, []);

  return { active, completed, change, toggle, add, remove, reorder, clearCompleted };
}
