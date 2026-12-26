import { useEffect, useEffectEvent } from 'react';

import { isTyping } from '@/features/widgets/editor/undo/use-undo';

export function useEscape(onEscape: () => void) {
  const press = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented) {
      return;
    }

    if (isTyping(event.target)) {
      (event.target as HTMLElement).blur();
    } else {
      onEscape();
    }
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => press(event);

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
