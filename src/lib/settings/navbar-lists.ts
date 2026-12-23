import type { StoredValues } from '@/lib/storage/backend';

import { widgetSettings, type WidgetItem } from '@/features/widgets/settings';

type NavbarLists = {
  notes?: { enabled?: boolean; text?: string };
  todo?: { enabled?: boolean; items?: unknown[] };
};

export function moveNavbarLists(values: StoredValues): StoredValues {
  const { notes, todo } = (values['settings:navbar'] ?? {}) as NavbarLists;
  const items = (values['settings:widgets'] as { items?: WidgetItem[] } | undefined)?.items;
  const moved: StoredValues = {};

  if (notes?.text?.trim() && !('settings:notes' in values)) {
    moved['settings:notes'] = { text: notes.text, enabled: notes.enabled ?? true };
  }

  if (todo?.items?.length && !('settings:todo' in values)) {
    moved['settings:todo'] = { items: todo.items, enabled: todo.enabled ?? false };
  }

  const missing = widgetSettings.items.filter(
    ({ id }) => (id === 'notes' || id === 'todo') && !items?.some((item) => item.id === id),
  );

  if (items && missing.length) {
    moved['settings:widgets'] = {
      ...(values['settings:widgets'] as object),
      items: [...items, ...missing],
    };
  }

  return moved;
}
