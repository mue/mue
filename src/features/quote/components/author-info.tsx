import { cn } from 'cn';
import { Popover } from 'radix-ui';
import { type ReactNode, useRef, useState } from 'react';

import { useT } from '@/lib/i18n';
import { settingsStore, useSetting } from '@/lib/settings';

import { quoteFor } from '@/features/quote/api/links';
import { PORTRAIT_SIZE } from '@/features/quote/api/portrait-url';
import type { QuoteData } from '@/features/quote/api/quote-loader';
import { AuthorImage } from '@/features/quote/components/author-image';
import { widgetElement } from '@/features/widgets/editor/measure';

const NEAR = 48;

function besideQuote(element: HTMLElement | null) {
  if (!element) {
    return new DOMRect();
  }

  const card = element.getBoundingClientRect();
  const info = element.closest<HTMLElement>('[data-widget]')?.dataset.widget ?? null;
  const id = quoteFor(settingsStore.getState(), info);

  const quote = id === null ? undefined : widgetElement(id)?.getBoundingClientRect();
  const gap = quote && card.top - quote.bottom;

  const above =
    quote?.height &&
    gap !== undefined &&
    gap >= -1 &&
    gap <= NEAR &&
    quote.left < card.right &&
    card.left < quote.right;

  const top = above ? quote.top : card.top;

  return new DOMRect(card.x, top, card.width, card.bottom - top);
}

type Props = {
  quote: QuoteData;
  zoom?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
};

export function AuthorInfo({ quote, zoom = 100, open = false, onOpenChange, children }: Props) {
  const showImage = useSetting('quoteInfo.image');

  const card = useRef<HTMLDivElement>(null);

  const [anchor] = useState(() => ({
    current: { getBoundingClientRect: () => besideQuote(card.current) },
  }));

  const known = Boolean(quote.authorOccupation && quote.authorOccupation !== 'Unknown');

  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Anchor virtualRef={anchor} />

      <div
        ref={card}
        style={{ zoom: zoom / 100 }}
        data-part="card"
        className="author-holder author glass box-border flex max-w-full items-center gap-1 p-1.5 [text-shadow:none] page-fade"
      >
        {showImage && <AuthorImage quote={quote} size={(PORTRAIT_SIZE * zoom) / 100} />}

        <Popover.Trigger asChild>
          <button
            type="button"
            className="author-content flex min-h-11 max-w-[320px] min-w-0 cursor-pointer flex-col items-start justify-center rounded-[8px] border-0 bg-transparent px-2.5 py-0 text-start text-inherit capitalize transition-colors duration-150 hover:bg-glass-foreground/10 focus-visible:ring-2 focus-visible:ring-glass-foreground aria-expanded:bg-glass-foreground/10"
          >
            <span
              data-part="name"
              className="title max-w-full truncate text-[15px] leading-tight font-medium text-glass-foreground"
            >
              {quote.author}
            </span>

            <span
              className={cn(
                'grid max-w-full transition-[grid-template-columns,grid-template-rows,opacity] duration-450 ease-out-expo motion-reduce:transition-none',
                known
                  ? 'grid-cols-[minmax(0,1fr)] grid-rows-[1fr]'
                  : 'grid-cols-[minmax(0,0fr)] grid-rows-[0fr] opacity-0',
              )}
            >
              <span className="min-h-0 min-w-0 overflow-hidden">
                <span
                  data-part="title"
                  className="subtitle block truncate normal-case pt-0.5 text-[13px] leading-tight text-glass-muted"
                >
                  {known && quote.authorOccupation}
                </span>
              </span>
            </span>
          </button>
        </Popover.Trigger>
      </div>

      {children}
    </Popover.Root>
  );
}

export function AuthorInfoLegacy({ quote, zoom = 100 }: { quote: QuoteData; zoom?: number }) {
  const t = useT();

  return (
    <div
      style={{ fontSize: `${1.2 * (zoom / 100)}em` }}
      data-part="card"
      className="author-holder flex max-w-full justify-center [text-shadow:0_0_10px_rgb(0_0_0/30%)] page-fade"
    >
      <span
        data-part="name"
        className="quoteauthor author text-[0.9em] font-bold tracking-[0.5px] select-none"
      >
        {quote.authorlink ? (
          <a
            href={quote.authorlink}
            className="quoteAuthorLink text-inherit no-underline select-none"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t('quote.widget.author_info_label')}
          >
            {quote.author}
          </a>
        ) : (
          <span>{quote.author}</span>
        )}
      </span>
    </div>
  );
}
