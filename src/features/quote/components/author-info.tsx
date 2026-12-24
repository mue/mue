import { cn } from 'cn';
import { Popover } from 'radix-ui';
import { useRef, useState, type RefObject } from 'react';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import type { QuoteData } from '@/features/quote/api/quote-loader';
import { AuthorImage } from '@/features/quote/components/author-image';
import { QuoteInfo } from '@/features/quote/components/quote-info';

type Props = {
  quote: QuoteData;
  loading: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function anchorOf(card: RefObject<HTMLElement | null>) {
  return {
    getBoundingClientRect: () => {
      const { x, width, bottom } = card.current?.getBoundingClientRect() ?? new DOMRect();
      const { top } = card.current?.closest('.quotediv')?.getBoundingClientRect() ?? new DOMRect();

      return new DOMRect(x, top, width, bottom - top);
    },
  };
}

export function AuthorInfo({ quote, loading, open, onOpenChange }: Props) {
  const showImage = useSetting('quote.authorImage');

  const card = useRef<HTMLDivElement>(null);
  const [anchor] = useState(() => ({ current: anchorOf(card) }));

  const known = Boolean(quote.authorOccupation && quote.authorOccupation !== 'Unknown');

  return (
    <div className="author-holder flex max-w-full flex-col items-center justify-center animate-in fade-in duration-1000">
      <Popover.Root open={open} onOpenChange={onOpenChange}>
        <Popover.Anchor virtualRef={anchor} />

        <div
          ref={card}
          className="author glass m-2.5 box-border flex max-w-[calc(100%-1.25rem)] items-center gap-1 p-1.5 [text-shadow:none] in-data-column:mx-0"
        >
          {showImage && <AuthorImage quote={quote} />}

          <Popover.Trigger asChild>
            <button
              type="button"
              className="author-content flex min-h-11 max-w-[320px] min-w-0 cursor-pointer flex-col items-start justify-center rounded-[8px] border-0 bg-transparent px-2.5 py-0 text-start text-inherit capitalize transition-colors duration-150 hover:bg-glass-foreground/10 focus-visible:ring-2 focus-visible:ring-glass-foreground aria-expanded:bg-glass-foreground/10"
            >
              <span className="title max-w-full truncate text-[15px] leading-tight font-medium text-glass-foreground">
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
                  <span className="subtitle block truncate pt-0.5 text-[13px] leading-tight text-glass-muted">
                    {known && quote.authorOccupation}
                  </span>
                </span>
              </span>
            </button>
          </Popover.Trigger>
        </div>

        <QuoteInfo quote={quote} loading={loading} />
      </Popover.Root>
    </div>
  );
}

export function AuthorInfoLegacy({ quote }: { quote: QuoteData }) {
  const t = useT();

  return (
    <div>
      <h1 className="quoteauthor inline text-[0.9em] tracking-[0.5px] select-none">
        {quote.authorlink ? (
          <a
            href={quote.authorlink}
            className="quoteAuthorLink text-white no-underline select-none"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t('quote.widget.author_info_label')}
          >
            {quote.author}
          </a>
        ) : (
          <span>{quote.author}</span>
        )}
      </h1>
    </div>
  );
}
