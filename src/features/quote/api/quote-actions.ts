import { t } from '@/lib/i18n';
import { getSetting } from '@/lib/settings';
import { toast } from '@/lib/toast';

import { quoteDetail } from '@/features/quote/api/quote-detail';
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

  const removing = favourite?.quote === quote?.quote;
  const shareable = quote && getSetting('quote.type', scope) !== 'custom';

  setQuoteSlot(scope, { favourite: removing ? null : quote });

  if (removing) {
    postEvent('feature', 'Quote unfavourite');
  } else if (quote) {
    postEvent('feature', 'Quote favourite', shareable ? quoteDetail(quote) : undefined);
  }
}
