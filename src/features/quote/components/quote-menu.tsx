import { CopyIcon, ShareIcon, StarIcon } from 'lucide-react';
import { ContextMenu } from 'radix-ui';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';
import { setSharedQuote } from '@/lib/ui';

import { KeyHint } from '@/features/keybinds/key-hint';
import { copyQuote, toggleFavouriteQuote } from '@/features/quote/api/quote-actions';
import { useFollowedQuote } from '@/features/quote/hooks/use-followed-quote';
import { quoteSlot, quoteState } from '@/features/quote/state';
import { menuEntry, menuSeparator } from '@/features/widgets/components/menu-classes';

export function QuoteMenu() {
  const t = useT();
  const scope = useFollowedQuote();
  const current = useStore(quoteState, (state) => quoteSlot(state, scope).current);
  const favourite = useStore(quoteState, (state) => quoteSlot(state, scope).favourite);

  if (!current || current.noQuote) {
    return null;
  }

  const favourited = favourite?.quote === current.quote;

  return (
    <>
      <ContextMenu.Item className={menuEntry} onSelect={() => copyQuote(scope)}>
        <CopyIcon />
        {t('quote.widget.copy')}
        <KeyHint action="copyQuote" />
      </ContextMenu.Item>

      <ContextMenu.Item className={menuEntry} onSelect={() => toggleFavouriteQuote(scope)}>
        <StarIcon fill={favourited ? 'currentColor' : 'none'} />
        {favourited ? t('quote.widget.unfavourite') : t('quote.widget.favourite')}
        <KeyHint action="favouriteQuote" />
      </ContextMenu.Item>

      <ContextMenu.Item className={menuEntry} onSelect={() => setSharedQuote(scope)}>
        <ShareIcon />
        {t('quote.widget.share')}
      </ContextMenu.Item>

      <ContextMenu.Separator className={menuSeparator} />
    </>
  );
}
