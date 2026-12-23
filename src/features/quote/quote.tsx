import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useState, type KeyboardEvent } from 'react';
import { useDebounce } from 'use-debounce';
import { useStore } from 'zustand';

import { ShareModal } from '@/components/modals/share-modal';
import { Modal } from '@/components/ui/modal';
import { useFrequencyInterval } from '@/hooks/use-frequency-interval';
import { isDue } from '@/lib/frequency-manager';
import { useT } from '@/lib/i18n';
import { getSetting, useSetting, useWidgetScope } from '@/lib/settings';
import { setSharedQuote, uiStore } from '@/lib/ui';

import {
  getAuthorData,
  loadQuote,
  quoteText,
  shouldReplaceQuoteOnOpen,
  withAuthor,
} from '@/features/quote/api/quote-loader';
import { AuthorInfo, AuthorInfoLegacy } from '@/features/quote/components/author-info';
import QuoteInfoModal from '@/features/quote/components/quote-info-modal';
import { quoteSlot, quoteState } from '@/features/quote/state';

const opened = new Set<string | null>();

const openMenu = (event: KeyboardEvent<HTMLElement>) => {
  if (event.key !== 'Enter' && event.key !== ' ') {
    return;
  }

  event.preventDefault();

  const { left, bottom } = event.currentTarget.getBoundingClientRect();

  event.currentTarget.dispatchEvent(
    new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      clientX: left,
      clientY: bottom,
    }),
  );
};

export function Quote() {
  const t = useT();
  const scope = useWidgetScope();

  const current = useStore(quoteState, (state) => quoteSlot(state, scope).current) ?? {};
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

  const sharing = useStore(uiStore, ({ sharedQuote }) => scope !== null && sharedQuote === scope);

  const [info, setInfo] = useState(false);

  const legacy = useSetting('app.widgetStyle') === 'legacy';

  const due = useCallback(() => {
    const slot = quoteSlot(quoteState.getState(), scope);

    return !slot.current || isDue(getSetting('quote.frequency', scope), slot.startTime);
  }, [scope]);

  const refresh = useCallback(() => void loadQuote(scope), [scope]);

  useFrequencyInterval(frequency, due, refresh);

  useEffect(() => {
    const moved = opened.has(scope);
    const timed = getSetting('quote.frequency', scope) !== 'refresh';
    const missing = !quoteSlot(quoteState.getState(), scope).current;

    opened.add(scope);

    if (moved ? missing || (timed && due()) : shouldReplaceQuoteOnOpen(scope)) {
      refresh();
    }

    return uiStore.subscribe(({ quoteRequest }, previous) => {
      if (quoteRequest !== previous.quoteRequest) {
        refresh();
      }
    });
  }, [scope, due, refresh]);

  if (quote.noQuote) {
    return null;
  }

  return (
    <div
      className="quotediv flex flex-col items-center gap-2.5 in-data-[column=left]:items-start in-data-[column=right]:items-end animate-in fade-in duration-1000 data-[hidden=true]:hidden"
      data-hidden={!enabled}
      style={{ fontSize: `${1.2 * (zoom / 100)}em` }}
    >
      <Modal open={sharing} onClose={() => setSharedQuote(null)} title={t('quote.widget.share')}>
        <ShareModal data={quoteText(quote)} modalClose={() => setSharedQuote(null)} />
      </Modal>

      <Modal open={info} onClose={() => setInfo(false)} title={t('quote.widget.info.title')}>
        <QuoteInfoModal quoteData={quote} modalClose={() => setInfo(false)} />
      </Modal>

      <span
        role="button"
        tabIndex={0}
        aria-haspopup="menu"
        onKeyDown={openMenu}
        className="quote block rounded-[4px] outline-offset-4 focus-visible:outline-2! focus-visible:outline-white! max-w-[45vw] max-sm:max-w-[85vw] cursor-[initial] text-[0.8em] font-bold text-white in-data-sized:max-w-none select-none [text-shadow:0_0_10px_rgb(0_0_0/30%)]"
        style={{ ['--shadow-shift' as string]: '0.125rem' }}
      >
        {quote.quote}
      </span>

      {authorDetails &&
        quote.author &&
        (legacy ? (
          <AuthorInfoLegacy quote={quote} />
        ) : (
          <AuthorInfo quote={quote} onInfo={() => setInfo(true)} />
        ))}
    </div>
  );
}
