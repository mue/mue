import { useSyncExternalStore } from 'react';

import { settingsStore } from '@/lib/settings';

import { hasPrevious } from '@/features/background/api/shown/photo-steps';
import { backgroundState, shownBackground } from '@/features/background/state';
import { libraryStore } from '@/features/marketplace/library';

function subscribe(changed: () => void) {
  const stops = [backgroundState, shownBackground, settingsStore, libraryStore].map((store) => {
    return store.subscribe(changed);
  });

  return () => stops.forEach((stop) => stop());
}

export const useHasPrevious = () => useSyncExternalStore(subscribe, hasPrevious);
