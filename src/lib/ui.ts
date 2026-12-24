import { createStore } from 'zustand/vanilla';

import type { SetupDialog } from '@/features/setups/dialog';

type UiState = {
  setupDialog: SetupDialog | null;
  waitingDialogs: SetupDialog[];
  setupsUsed: boolean;
  backgroundRequest: number;
  quoteRequest: number;
  sharedQuote: string | null;
  welcome: 'preview' | 'done' | null;
  maximised: boolean;
  maximisedBy: string | null;
  renaming: string | null;
  placing: string | null;
  dialogs: number;
  photoOpen: boolean;
  videoPaused: boolean | null;
  keybindHelp: boolean;
  achievement: string | null;
};

export const uiStore = createStore<UiState>()(() => ({
  setupDialog: null,
  waitingDialogs: [],
  setupsUsed: false,
  backgroundRequest: 0,
  quoteRequest: 0,
  sharedQuote: null,
  welcome: null,
  maximised: false,
  maximisedBy: null,
  renaming: null,
  placing: null,
  dialogs: 0,
  photoOpen: false,
  videoPaused: null,
  keybindHelp: false,
  achievement: null,
}));

export const requestNewBackground = () => {
  return uiStore.setState((state) => ({ backgroundRequest: state.backgroundRequest + 1 }));
};

export const requestNewQuote = () => {
  return uiStore.setState((state) => ({ quoteRequest: state.quoteRequest + 1 }));
};

export const setSharedQuote = (sharedQuote: string | null) => uiStore.setState({ sharedQuote });

export const setWelcomeStatus = (welcome: UiState['welcome']) => uiStore.setState({ welcome });

export const setSetupDialog = (setupDialog: SetupDialog | null) => {
  return uiStore.setState({ setupDialog, setupsUsed: true });
};

export const queueSetupDialog = (dialog: SetupDialog) => {
  return uiStore.setState(({ setupDialog, waitingDialogs }) => {
    return setupDialog
      ? { waitingDialogs: [...waitingDialogs, dialog] }
      : { setupDialog: dialog, setupsUsed: true };
  });
};

export const closeSetupDialog = () => {
  return uiStore.setState(({ waitingDialogs: [next = null, ...rest] }) => {
    return { setupDialog: next, waitingDialogs: rest };
  });
};

export const setRenaming = (renaming: string | null) => uiStore.setState({ renaming });

export const setPlacing = (placing: string | null) => uiStore.setState({ placing });

export const setMaximised = (maximised: boolean, by: string | null = null) => {
  uiStore.setState({ maximised, maximisedBy: maximised ? by : null });
};

export const setPhotoOpen = (photoOpen: boolean) => uiStore.setState({ photoOpen });

export const setVideoPaused = (videoPaused: boolean) => uiStore.setState({ videoPaused });

export const setKeybindHelp = (keybindHelp: boolean) => uiStore.setState({ keybindHelp });

export const setAchievement = (achievement: string | null) => uiStore.setState({ achievement });

export function countDialog() {
  const change = (by: number) => uiStore.setState(({ dialogs }) => ({ dialogs: dialogs + by }));

  change(1);
  return () => change(-1);
}
