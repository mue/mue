import { createStore } from 'zustand/vanilla';

type UiState = {
  backgroundRequest: number;
  quoteRequest: number;
  welcome: 'preview' | 'done' | null;
  reminder: boolean;
};

export const uiStore = createStore<UiState>()(() => ({
  backgroundRequest: 0,
  quoteRequest: 0,
  welcome: null,
  reminder: false,
}));

export const requestNewBackground = () => {
  return uiStore.setState((state) => ({ backgroundRequest: state.backgroundRequest + 1 }));
};

export const requestNewQuote = () => {
  return uiStore.setState((state) => ({ quoteRequest: state.quoteRequest + 1 }));
};

export const showReminder = () => uiStore.setState({ reminder: true });

export const hideReminder = () => uiStore.setState({ reminder: false });

export const setWelcomeStatus = (welcome: UiState['welcome']) => uiStore.setState({ welcome });
