import { createPersistedStore } from '@/lib/storage/persisted';

export const appState = createPersistedStore('state:app', {
  showWelcome: true,
  defaultPacksPending: false,
  sidebarCollapsed: false,
  librarySort: 'newest',
  libraryView: 'grid',
});

export const getAppState = () => appState.getState();

export const setAppState = (changes: Partial<ReturnType<typeof getAppState>>) => {
  return appState.setState(changes);
};
