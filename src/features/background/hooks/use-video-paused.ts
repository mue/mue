import { useStore } from 'zustand';

import { useSetting } from '@/lib/settings';
import { uiStore } from '@/lib/ui';

export function useVideoPaused() {
  const animations = useSetting('app.animations');
  const chosen = useStore(uiStore, (state) => state.videoPaused);

  return chosen ?? (!animations || window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
