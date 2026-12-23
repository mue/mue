import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useStore } from 'zustand';
import Modal from 'react-modal';
import { toast } from 'react-toastify';
import { ShareModal } from '@/components/modals/share-modal';
import { postEvent } from '@/features/stats/api/stats';
import { useT } from '@/lib/i18n';
import { useFrequencyInterval } from '@/hooks/use-frequency-interval';
import { getSetting, useSetting } from '@/lib/settings';
import { isDue } from '@/lib/frequency-manager';
import { getAuthorData, loadQuote, withAuthor } from '@/features/quote/api/quote-loader';
import { quoteState } from '@/features/quote/state';
import { AuthorInfo, AuthorInfoLegacy } from '@/features/quote/components/author-info';
import QuoteInfoModal from '@/features/quote/components/quote-info-modal';
import { uiStore } from '@/lib/ui';

const due = () =>
  !quoteState.getState().current ||
  isDue(getSetting('quote.frequency'), quoteState.getState().startTime);

const refresh = () => {
  loadQuote();
};

export function Quote() {
  const t = useT();
  const current = useStore(quoteState, (state) => state.current) ?? {};
  const favourite = useStore(quoteState, (state) => state.favourite);
  const authorImage = useSetting('quote.authorImage');
  const frequency = useSetting('quote.frequency');
  const authorName = current.realAuthor || current.author || '';
  const { data: author } = useQuery({
    queryKey: ['quote', 'author', authorName],
    queryFn: () => getAuthorData(authorName),
    enabled: Boolean(current.needsAuthorData && authorImage && authorName),
    staleTime: Infinity,
  });
  const quote = withAuthor(current, author);
  const [modal, setModal] = useState<'share' | 'info' | null>(null);
  const enabled = useSetting('quote.enabled');
  const zoom = useSetting('quote.zoom');
  const authorDetails = useSetting('quote.authorDetails');
  const legacy = useSetting('app.widgetStyle') === 'legacy';
  const text = `${quote.quote} - ${quote.author}`;

  useFrequencyInterval(frequency, due, refresh);

  useEffect(() => {
    if (due()) refresh();
    return uiStore.subscribe(({ quoteRequest }, previous) => {
      if (quoteRequest !== previous.quoteRequest) refresh();
    });
  }, []);

  if (quote.noQuote) return null;

  const actions = {
    favourited: favourite?.quote === quote.quote,
    onCopy: () => {
      postEvent('feature', 'Quote copied');
      navigator.clipboard.writeText(text);
      toast(t('toasts.quote_copied'));
    },
    onFavourite: () => {
      quoteState.setState({ favourite: favourite ? null : current });
      postEvent('feature', 'Quote favourite');
    },
    onShare: () => setModal('share'),
    onInfo: () => setModal('info'),
  };
  const close = () => setModal(null);

  return (
    <div
      className="quotediv flex flex-col items-center gap-2.5 animate-in fade-in duration-1000 data-[hidden=true]:hidden"
      data-hidden={!enabled}
      style={{ fontSize: `${1.2 * (zoom / 100)}em` }}
    >
      <Modal
        closeTimeoutMS={300}
        isOpen={modal === 'share'}
        className="Modal mainModal"
        overlayClassName="Overlay"
        ariaHideApp={false}
        onRequestClose={close}
      >
        <ShareModal data={text} modalClose={close} />
      </Modal>
      <Modal
        closeTimeoutMS={300}
        isOpen={modal === 'info'}
        className="Modal mainModal"
        overlayClassName="Overlay"
        ariaHideApp={false}
        onRequestClose={close}
      >
        <QuoteInfoModal quoteData={quote} modalClose={close} />
      </Modal>

      <span
        className="quote block max-w-[45vw] cursor-[initial] text-[0.8em] font-bold text-white select-none [text-shadow:0_0_10px_rgb(0_0_0/30%)]"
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

export default Quote;
