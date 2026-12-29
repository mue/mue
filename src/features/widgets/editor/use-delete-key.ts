import { useEffect, useEffectEvent } from 'react';

import { uiStore } from '@/lib/ui';
import { editingText } from '@/utils/page/editing-text';

const DELETE_KEYS = new Set(['Delete', 'Backspace']);

const usesKeysItself = (target: EventTarget | null) => {
  return (
    editingText(target) ||
    (target instanceof Element &&
      target.closest('[role="menu"], [role="listbox"], [role="dialog"]') !== null)
  );
};

export function useDeleteKey(onDelete: () => void) {
  const press = useEffectEvent((event: KeyboardEvent) => {
    if (!DELETE_KEYS.has(event.key) || event.defaultPrevented || event.repeat) {
      return;
    }

    if (uiStore.getState().dialogs > 0 || usesKeysItself(event.target)) {
      return;
    }

    event.preventDefault();
    onDelete();
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => press(event);

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
