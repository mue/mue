import { useCallback, useEffect, useState } from 'react';
import Modal from 'react-modal';
import { toast } from 'react-toastify';
import { ShareModal } from '@/components/modals/share-modal';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { useFrequencyInterval } from '@/hooks/use-frequency-interval';
import { setSetting, useSetting } from '@/lib/settings';
import EventBus from '@/lib/eventbus';
import { loadQuote, type QuoteData } from '@/features/quote/api/quote-loader';
import { AuthorInfo, AuthorInfoLegacy } from '@/features/quote/components/author-info';
import QuoteInfoModal from '@/features/quote/components/quote-info-modal';

const RELOAD_EVENTS = ['marketplacequoteuninstall', 'quoterefresh', 'language', 'other'];

export function Quote() {
  const t = useT();
  const [quote, setQuote] = useState<QuoteData>({});
  const [modal, setModal] = useState<'share' | 'info' | null>(null);
  const enabled = useSetting('quote');
  const zoom = useSetting('zoomQuote');
  const authorDetails = useSetting('authorDetails');
  const legacy = useSetting('widgetStyle') === 'legacy';
  const favourite = useSetting('favouriteQuote');
  const text = `${quote.quote} - ${quote.author}`;

  const getQuote = useCallback(() => loadQuote(setQuote), []);
  useFrequencyInterval('quote', getQuote);

  useEffect(() => {
    const quotechange = localStorage.getItem('quotechange');
    if (quotechange === 'refresh' || quotechange === null) {
      getQuote();
      localStorage.setItem('quoteStartTime', String(Date.now()));
    }

    const reload = (event: string) => {
      if (!RELOAD_EVENTS.includes(event)) return;
      localStorage.removeItem('quoteQueue');
      localStorage.removeItem('currentQuote');
      getQuote();
    };
    EventBus.on('refresh', reload);
    return () => EventBus.off('refresh', reload);
  }, [getQuote]);

  if (quote.noQuote) return null;

  const actions = {
    favourited: Boolean(favourite) && favourite === text,
    onCopy: () => {
      variables.stats.postEvent('feature', 'Quote copied');
      navigator.clipboard.writeText(text);
      toast(t('toasts.quote'));
    },
    onFavourite: () => {
      setSetting('favouriteQuote', favourite ? '' : text);
      variables.stats.postEvent('feature', 'Quote favourite');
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
