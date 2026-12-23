import { useEffect } from 'react';

import { widgetUndo as undo } from '@/features/widgets/editor/undo';

const TEXT_TYPES = new Set(['text', 'number', 'url', 'search']);

export const isTyping = (target: EventTarget | null) => {
  return (
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLInputElement && TEXT_TYPES.has(target.type))
  );
};

export function useUndo() {
  useEffect(() => {
    const listeners = new AbortController();
    const options = { capture: true, signal: listeners.signal };

    undo.record(true);

    const onKeyDown = (event: KeyboardEvent) => {
      if (isTyping(event.target)) {
        return;
      }

      if (!event.repeat) {
        undo.startStep();
      }

      if (!(event.ctrlKey || event.metaKey)) {
        return;
      }

      const key = event.key.toLowerCase();
      const redo = key === 'y' || (key === 'z' && event.shiftKey);

      if (redo || key === 'z') {
        event.preventDefault();

        if (redo) {
          undo.redo();
        } else {
          undo.undo();
        }
      }
    };

    window.addEventListener('pointerdown', undo.startStep, options);
    window.addEventListener('focusin', undo.startStep, options);
    window.addEventListener('keydown', onKeyDown, options);

    return () => {
      undo.record(false);
      listeners.abort();
    };
  }, []);

  return undo;
}
