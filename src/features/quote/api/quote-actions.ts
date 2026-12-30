import { t } from '@/lib/i18n';
import { toast } from '@/lib/toast';

import { quoteText } from '@/features/quote/api/quote-loader';
import { quoteSlot, quoteState, setQuoteSlot } from '@/features/quote/state';
import { postEvent } from '@/features/stats/api/stats';

export function currentQuote(scope: string | null) {
  const { current } = quoteSlot(quoteState.getState(), scope);

  return current && !current.noQuote ? current : null;
}

export function copyQuote(scope: string | null) {
  const quote = currentQuote(scope);

  if (quote) {
    postEvent('feature', 'Quote copied');
    navigator.clipboard.writeText(quoteText(quote));
    toast(t('toasts.quote_copied'));
  }
}

export function toggleFavouriteQuote(scope: string | null) {
  const quote = currentQuote(scope);
  const { favourite } = quoteSlot(quoteState.getState(), scope);

  setQuoteSlot(scope, { favourite: favourite?.quote === quote?.quote ? null : quote });
  postEvent('feature', 'Quote favourite');
}
