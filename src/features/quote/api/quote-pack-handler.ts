import { readJSON, writeJSON, type PackHandler } from '@/features/marketplace/api/types';
import { requestNewQuote } from '@/lib/ui';

type PackQuote = { quote: string; author: string };

const clearQuoteState = () => {
  for (const key of ['quotechange', 'quoteQueue', 'currentQuote']) localStorage.removeItem(key);
};

export const quotePackHandler: PackHandler = {
  install: (pack) => {
    writeJSON('quote_packs', [
      ...readJSON<PackQuote[]>('quote_packs', []),
      ...((pack.quotes ?? []) as PackQuote[]),
    ]);

    if (localStorage.getItem('quoteType') !== 'quote_pack') {
      localStorage.setItem('oldQuoteType', String(localStorage.getItem('quoteType')));
    }
    localStorage.setItem('quoteType', 'quote_pack');
    clearQuoteState();
    return {};
  },

  uninstall: (pack) => {
    const removed = (pack.quotes ?? []) as PackQuote[];
    const remaining = readJSON<PackQuote[]>('quote_packs', []).filter(
      (item) =>
        !removed.some(({ quote, author }) => quote === item.quote && author === item.author),
    );
    writeJSON('quote_packs', remaining);

    if (remaining.length === 0) {
      localStorage.setItem('quoteType', localStorage.getItem('oldQuoteType') || 'api');
      localStorage.removeItem('oldQuoteType');
      localStorage.removeItem('quote_packs');
    }
    clearQuoteState();
    return { refresh: requestNewQuote };
  },
};
