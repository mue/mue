import { createStore } from 'zustand/vanilla';

type UiState = {
  backgroundRequest: number;
  quoteRequest: number;
  sharedQuote: string | null;
  welcome: 'preview' | 'done' | null;
  maximised: boolean;
  renaming: string | null;
  placing: string | null;
  dialogs: number;
  photoOpen: boolean;
  keybindHelp: boolean;
};

export const uiStore = createStore<UiState>()(() => ({
  backgroundRequest: 0,
  quoteRequest: 0,
  sharedQuote: null,
  welcome: null,
  maximised: false,
  renaming: null,
  placing: null,
  dialogs: 0,
  photoOpen: false,
  keybindHelp: false,
}));

export const requestNewBackground = () => {
  return uiStore.setState((state) => ({ backgroundRequest: state.backgroundRequest + 1 }));
};

export const requestNewQuote = () => {
  return uiStore.setState((state) => ({ quoteRequest: state.quoteRequest + 1 }));
};

export const setSharedQuote = (sharedQuote: string | null) => uiStore.setState({ sharedQuote });

export const setWelcomeStatus = (welcome: UiState['welcome']) => uiStore.setState({ welcome });

export const setRenaming = (renaming: string | null) => uiStore.setState({ renaming });

export const setPlacing = (placing: string | null) => uiStore.setState({ placing });

export const setMaximised = (maximised: boolean) => uiStore.setState({ maximised });

export const setPhotoOpen = (photoOpen: boolean) => uiStore.setState({ photoOpen });

export const setKeybindHelp = (keybindHelp: boolean) => uiStore.setState({ keybindHelp });

export function countDialog() {
  const change = (by: number) => uiStore.setState(({ dialogs }) => ({ dialogs: dialogs + by }));

  change(1);
  return () => change(-1);
}
