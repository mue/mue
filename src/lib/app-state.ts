import { createPersistedStore } from '@/lib/storage/persisted';

export type TourKind = 'new' | 'upgrade';

export const appState = createPersistedStore('state:app', {
  showWelcome: true,
  tour: null as TourKind | null,
  defaultPacksPending: false,
  librarySort: 'newest',
  libraryView: 'grid',
  recentColours: [] as string[],
});

export const getAppState = () => appState.getState();

export const setAppState = (changes: Partial<ReturnType<typeof getAppState>>) => {
  return appState.setState(changes);
};
