import { CopyIcon, ShareIcon, StarIcon } from 'lucide-react';
import { ContextMenu } from 'radix-ui';
import { toast } from 'sonner';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';
import { useWidgetScope } from '@/lib/settings';
import { setSharedQuote } from '@/lib/ui';

import { quoteText } from '@/features/quote/api/quote-loader';
import { quoteSlot, quoteState, setQuoteSlot } from '@/features/quote/state';
import { postEvent } from '@/features/stats/api/stats';
import { menuEntry, menuSeparator } from '@/features/widgets/components/menu-classes';

export function QuoteMenu() {
  const t = useT();
  const scope = useWidgetScope();
  const current = useStore(quoteState, (state) => quoteSlot(state, scope).current);
  const favourite = useStore(quoteState, (state) => quoteSlot(state, scope).favourite);

  if (!current || current.noQuote) {
    return null;
  }

  const favourited = favourite?.quote === current.quote;

  const copy = () => {
    postEvent('feature', 'Quote copied');
    navigator.clipboard.writeText(quoteText(current));
    toast(t('toasts.quote_copied'));
  };

  const toggleFavourite = () => {
    setQuoteSlot(scope, { favourite: favourited ? null : current });
    postEvent('feature', 'Quote favourite');
  };

  return (
    <>
      <ContextMenu.Item className={menuEntry} onSelect={copy}>
        <CopyIcon />
        {t('quote.widget.copy')}
      </ContextMenu.Item>

      <ContextMenu.Item className={menuEntry} onSelect={toggleFavourite}>
        <StarIcon fill={favourited ? 'currentColor' : 'none'} />
        {favourited ? t('quote.widget.unfavourite') : t('quote.widget.favourite')}
      </ContextMenu.Item>

      <ContextMenu.Item className={menuEntry} onSelect={() => setSharedQuote(scope)}>
        <ShareIcon />
        {t('quote.widget.share')}
      </ContextMenu.Item>

      <ContextMenu.Separator className={menuSeparator} />
    </>
  );
}
