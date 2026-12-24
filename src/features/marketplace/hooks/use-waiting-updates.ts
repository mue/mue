import { useStore } from 'zustand';

import { appState } from '@/lib/app-state';

import { useLibrary } from '@/features/marketplace/library';

export function useWaitingUpdates() {
  const waiting = useStore(appState, (state) => state.updatesWaiting);

  return useLibrary(({ installed }) => {
    return installed.filter(({ id, updated_at }) => {
      return id && waiting[id] && waiting[id] !== updated_at;
    }).length;
  });
}
