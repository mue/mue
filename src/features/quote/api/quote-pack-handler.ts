import { readJSON, writeJSON, type PackHandler } from '@/features/marketplace/api/types';
import { requestNewQuote } from '@/lib/ui';
import { getRawSetting, removeRawSetting, setRawSetting } from '@/lib/settings';

type PackQuote = { quote: string; author: string };

const clearQuoteState = () => {
  for (const key of ['quotechange', 'quoteQueue', 'currentQuote']) removeRawSetting(key);
};

export const quotePackHandler: PackHandler = {
  install: (pack) => {
    writeJSON('quote_packs', [
      ...readJSON<PackQuote[]>('quote_packs', []),
      ...((pack.quotes ?? []) as PackQuote[]),
    ]);

    if (getRawSetting('quoteType') !== 'quote_pack') {
      setRawSetting('oldQuoteType', String(getRawSetting('quoteType')));
    }
    setRawSetting('quoteType', 'quote_pack');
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
      setRawSetting('quoteType', getRawSetting('oldQuoteType') || 'api');
      removeRawSetting('oldQuoteType');
      removeRawSetting('quote_packs');
    }
    clearQuoteState();
    return { refresh: requestNewQuote };
  },
};
