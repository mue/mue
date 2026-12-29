import type { StoredValues } from '@/lib/storage/backend';

export const BUTTON_IDS = ['maximise', 'refresh', 'settingsButton'];
export const MOVED_IDS = ['notes', 'todo', ...BUTTON_IDS];

export function needsNavbarMove(values: StoredValues) {
  const widgets = values['settings:widgets'] as { items?: { id: string }[] } | undefined;
  const items = widgets?.items;

  if (values['settings:navbar'] || !items) {
    return true;
  }

  return MOVED_IDS.some((id) => !items.some((item) => item.id === id));
}
