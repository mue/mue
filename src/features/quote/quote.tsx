import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useDebounce } from 'use-debounce';
import { useStore } from 'zustand';

import { ShareModal } from '@/components/modals/share-modal';
import { Modal } from '@/components/ui/modal';
import { useFrequencyInterval } from '@/hooks/use-frequency-interval';
import { isDue } from '@/lib/frequency-manager';
import { useT } from '@/lib/i18n';
import { getSetting, useSetting, useWidgetScope } from '@/lib/settings';
import { uiStore } from '@/lib/ui';

import {
  getAuthorData,
  loadQuote,
  shouldReplaceQuoteOnOpen,
  withAuthor,
} from '@/features/quote/api/quote-loader';
import { AuthorInfo, AuthorInfoLegacy } from '@/features/quote/components/author-info';
import QuoteInfoModal from '@/features/quote/components/quote-info-modal';
import { quoteSlot, quoteState, setQuoteSlot } from '@/features/quote/state';
import { postEvent } from '@/features/stats/api/stats';

export function Quote() {
  const t = useT();
  const scope = useWidgetScope();

  const current = useStore(quoteState, (state) => quoteSlot(state, scope).current) ?? {};

  const favourite = useStore(quoteState, (state) => quoteSlot(state, scope).favourite);
  const authorImage = useSetting('quote.authorImage');
  const authorLink = useSetting('quote.authorLink');
  const frequency = useSetting('quote.frequency');

  const authorName = current.realAuthor || current.author || '';
  const [lookupName] = useDebounce(authorName, 500);

  const { data: author } = useQuery({
    queryKey: ['quote', 'author', lookupName],
    queryFn: () => getAuthorData(lookupName),
    enabled: Boolean(current.needsAuthorData && authorImage && lookupName),
    staleTime: Infinity,
  });

  const details = withAuthor(current, lookupName === authorName ? author : undefined);
  const quote = authorLink ? details : { ...details, authorlink: null };

  const enabled = useSetting('quote.enabled');
  const zoom = useSetting('quote.zoom');
  const authorDetails = useSetting('quote.authorDetails');

  const [modal, setModal] = useState<'share' | 'info' | null>(null);

  const legacy = useSetting('app.widgetStyle') === 'legacy';
  const text = `${quote.quote} - ${quote.author}`;

  const due = useCallback(() => {
    const slot = quoteSlot(quoteState.getState(), scope);

    return !slot.current || isDue(getSetting('quote.frequency', scope), slot.startTime);
  }, [scope]);

  const refresh = useCallback(() => void loadQuote(scope), [scope]);

  useFrequencyInterval(frequency, due, refresh);

  useEffect(() => {
    if (shouldReplaceQuoteOnOpen(scope)) {
      refresh();
    }

    return uiStore.subscribe(({ quoteRequest }, previous) => {
      if (quoteRequest !== previous.quoteRequest) {
        refresh();
      }
    });
  }, [scope, refresh]);

  if (quote.noQuote) {
    return null;
  }

  const actions = {
    favourited: favourite?.quote === quote.quote,
    onCopy: () => {
      postEvent('feature', 'Quote copied');
      navigator.clipboard.writeText(text);
      toast(t('toasts.quote_copied'));
    },
    onFavourite: () => {
      setQuoteSlot(scope, { favourite: favourite ? null : current });
      postEvent('feature', 'Quote favourite');
    },
    onShare: () => setModal('share'),
    onInfo: () => setModal('info'),
  };

  const close = () => setModal(null);

  return (
    <div
      className="quotediv flex flex-col items-center gap-2.5 in-data-[column=left]:items-start in-data-[column=right]:items-end animate-in fade-in duration-1000 data-[hidden=true]:hidden"
      data-hidden={!enabled}
      style={{ fontSize: `${1.2 * (zoom / 100)}em` }}
    >
      <Modal open={modal === 'share'} onClose={close} title={t('quote.widget.share')}>
        <ShareModal data={text} modalClose={close} />
      </Modal>

      <Modal open={modal === 'info'} onClose={close} title={t('quote.widget.info.title')}>
        <QuoteInfoModal quoteData={quote} modalClose={close} />
      </Modal>

      <span
        className="quote block max-w-[45vw] max-sm:max-w-[85vw] cursor-[initial] text-[0.8em] font-bold text-white in-data-sized:max-w-none select-none [text-shadow:0_0_10px_rgb(0_0_0/30%)]"
        style={{ ['--shadow-shift' as string]: '0.125rem' }}
      >
        {quote.quote}
      </span>

      {authorDetails &&
        quote.author &&
        (legacy ? (
          <AuthorInfoLegacy quote={quote} {...actions} />
        ) : (
          <AuthorInfo quote={quote} {...actions} />
        ))}
    </div>
  );
}
