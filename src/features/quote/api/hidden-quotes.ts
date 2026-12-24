import { t } from '@/lib/i18n';
import { getSetting, setSetting } from '@/lib/settings';
import { undoToast } from '@/lib/undo-toast';

import { currentQuote } from '@/features/quote/api/quote-actions';
import { loadQuote } from '@/features/quote/api/quote-loader';
import { quoteSlot, quoteState, setQuoteSlot } from '@/features/quote/state';
import { postEvent } from '@/features/stats/api/stats';

const LIMIT = 50;

export function showQuotesAgain(quotes: string[]) {
  const hidden = getSetting('quote.exclude');

  setSetting(
    'quote.exclude',
    hidden.filter((quote) => !quotes.includes(quote)),
  );

  return () => {
    const current = getSetting('quote.exclude');
    const missing = quotes.filter((quote) => !current.includes(quote));

    setSetting('quote.exclude', [...current, ...missing]);
  };
}

export function hideQuote(scope: string | null) {
  const { current, favourite } = quoteSlot(quoteState.getState(), scope);
  const text = currentQuote(scope)?.quote?.replace(/^"|"$/g, '');

  if (!text) {
    return;
  }

  const others = getSetting('quote.exclude').filter((quote) => quote !== text);

  setSetting('quote.exclude', [...others, text].slice(-LIMIT));
  setQuoteSlot(scope, { favourite: null });
  loadQuote(scope);
  postEvent('feature', 'Quote hidden');

  undoToast(t('toasts.quote_hidden'), () => {
    showQuotesAgain([text]);
    setQuoteSlot(scope, { current, favourite });
  });
}
