import { settingsStore } from '@/lib/settings';
import { createPersistedStore } from '@/lib/storage/persisted';

import type { QuoteData } from '@/features/quote/api/quote-loader';

export type QuoteSlot = {
  current: QuoteData | null;
  startTime: number;
  favourite: QuoteData | null;
};

const emptySlot: QuoteSlot = { current: null, startTime: 0, favourite: null };

export const quoteState = createPersistedStore(
  'state:quote',
  {
    current: null as QuoteData | null,
    startTime: 0,
    recent: [] as string[],
    favourite: null as QuoteData | null,
    copies: {} as Record<string, QuoteSlot>,
  },
  { split: true },
);

const isCopy = (id: string | null) => {
  return settingsStore.getState().widgets.items.some((item) => item.id === id && item.settings);
};

export function quoteSlot(
  state: ReturnType<typeof quoteState.getState>,
  scope: string | null,
): QuoteSlot {
  return scope !== null && isCopy(scope) ? (state.copies[scope] ?? emptySlot) : state;
}

export function setQuoteSlot(scope: string | null, changes: Partial<QuoteSlot>) {
  if (scope === null || !isCopy(scope)) {
    quoteState.setState(changes);
    return;
  }

  quoteState.setState((state) => ({
    copies: {
      ...Object.fromEntries(Object.entries(state.copies).filter(([id]) => isCopy(id))),
      [scope]: { ...quoteSlot(state, scope), ...changes },
    },
  }));
}
