import { useCallback, useLayoutEffect, type KeyboardEvent } from 'react';
import { useStore } from 'zustand';

import { ShareModal } from '@/components/modals/share-modal';
import { Modal } from '@/components/ui/modal';
import { useFrequencyInterval } from '@/hooks/use-frequency-interval';
import { isDue } from '@/lib/frequency-manager';
import { useT } from '@/lib/i18n';
import { getSetting, useSetting, useWidgetScope, useZoom } from '@/lib/settings';
import { setSharedQuote, uiStore } from '@/lib/ui';

import { loadQuote, quoteText, shouldReplaceQuoteOnOpen } from '@/features/quote/api/quote-loader';
import { AuthorInfo, AuthorInfoLegacy } from '@/features/quote/components/author-info';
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

const holder =
  'quotediv flex flex-col items-center in-data-[column=left]:items-start in-data-[column=right]:items-end page-fade data-[hidden=true]:hidden';

const line =
  'quote block [unicode-bidi:plaintext] rounded-[4px] outline-offset-4 focus-visible:outline-2! focus-visible:outline-white! max-w-[45vw] max-sm:max-w-[85vw] cursor-[initial] text-[0.8em] font-bold in-data-sized:max-w-none wrap-break-word select-none [text-shadow:0_0_10px_rgb(0_0_0/30%)]';

function QuotePreview() {
  const [quote] = useSetting('quote.custom');
  const zoom = useZoom('quote.zoom');
  const legacy = useSetting('app.widgetStyle') === 'legacy';

  if (!quote) {
    return null;
  }

  return (
    <div className="flex flex-col items-center gap-5">
      <div className={holder} style={{ fontSize: `${1.2 * (zoom / 100)}em` }}>
        <span className={line}>{`"${quote.quote}"`}</span>
      </div>

      {quote.author && (legacy ? <AuthorInfoLegacy quote={quote} /> : <AuthorInfo quote={quote} />)}
    </div>
  );
}

export function Quote({ preview = false }: { preview?: boolean }) {
  return preview ? <QuotePreview /> : <LiveQuote />;
}

function LiveQuote() {
  const t = useT();
  const scope = useWidgetScope();

  const quote = useStore(quoteState, (state) => quoteSlot(state, scope).current) ?? {};
  const frequency = useSetting('quote.frequency');

  const enabled = useSetting('quote.enabled');
  const zoom = useZoom('quote.zoom');

  const sharing = useStore(uiStore, ({ sharedQuote }) => scope !== null && sharedQuote === scope);

  const due = useCallback(() => {
    const slot = quoteSlot(quoteState.getState(), scope);

    return !slot.current || isDue(getSetting('quote.frequency', scope), slot.startTime);
  }, [scope]);

  const refresh = useCallback(() => void loadQuote(scope), [scope]);

  useFrequencyInterval(frequency, due, refresh);

  useLayoutEffect(() => {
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
    <div className={holder} data-hidden={!enabled} style={{ fontSize: `${1.2 * (zoom / 100)}em` }}>
      <Modal open={sharing} onClose={() => setSharedQuote(null)} title={t('quote.widget.share')}>
        <ShareModal data={quoteText(quote)} modalClose={() => setSharedQuote(null)} />
      </Modal>

      <span
        role="button"
        tabIndex={0}
        aria-haspopup="menu"
        onKeyDown={openMenu}
        data-part="text"
        className={line}
        style={{ ['--shadow-shift' as string]: '0.125rem' }}
      >
        {quote.quote}
      </span>
    </div>
  );
}
