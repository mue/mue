import { createPersistedStore } from '@/lib/storage/persisted';

import type { QuoteData } from '@/features/quote/api/quote-loader';

export const quoteState = createPersistedStore(
  'state:quote',
  {
    current: null as QuoteData | null,
    startTime: 0,
    recent: [] as string[],
    favourite: null as QuoteData | null,
  },
  { split: true },
);
