import { useEffect } from 'react';
import { useStore } from 'zustand';

import { useSetting } from '@/lib/settings';
import { setMaximised, uiStore } from '@/lib/ui';

export function useMaximised(blocked: boolean, hasButton: boolean) {
  const background = useSetting('background.enabled');
  const maximised = useStore(uiStore, (state) => state.maximised);
  const ended = maximised && (blocked || !background);

  useEffect(() => {
    if (ended) {
      setMaximised(false);
    }
  }, [ended]);

  useEffect(() => {
    if (!hasButton) {
      setMaximised(false);
    }
  }, [hasButton]);

  useEffect(() => {
    if (!maximised) {
      return;
    }

    const onKeyDown = ({ key }: KeyboardEvent) => {
      if (key === 'Escape' && !document.querySelector('[role="menu"], [role="dialog"]')) {
        setMaximised(false);
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [maximised]);

  return maximised && !ended;
}
