import { createStore } from 'zustand/vanilla';

type UiState = {
  backgroundRequest: number;
  quoteRequest: number;
  welcome: 'preview' | 'done' | null;
  maximised: boolean;
};

export const uiStore = createStore<UiState>()(() => ({
  backgroundRequest: 0,
  quoteRequest: 0,
  welcome: null,
  maximised: false,
}));

export const requestNewBackground = () => {
  return uiStore.setState((state) => ({ backgroundRequest: state.backgroundRequest + 1 }));
};

export const requestNewQuote = () => {
  return uiStore.setState((state) => ({ quoteRequest: state.quoteRequest + 1 }));
};

export const setWelcomeStatus = (welcome: UiState['welcome']) => uiStore.setState({ welcome });

export const setMaximised = (maximised: boolean) => uiStore.setState({ maximised });
