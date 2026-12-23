import { UserIcon } from 'lucide-react';

import { glassIconButton } from '@/components/classes';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import type { QuoteData } from '@/features/quote/api/quote-loader';
import { QuoteButtons, type QuoteActions } from '@/features/quote/components/quote-buttons';

type AuthorProps = QuoteActions & { quote: QuoteData; onInfo: () => void };

function AuthorImage({ quote }: { quote: QuoteData }) {
  const image = (
    <div
      className="author-img grid size-11 shrink-0 place-items-center rounded-[8px] bg-glass-foreground/10 bg-cover bg-center bg-no-repeat text-[20px] text-glass-muted"
      style={{ backgroundImage: quote.authorimg ? `url(${quote.authorimg})` : undefined }}
    >
      {!quote.authorimg && quote.authorimg !== undefined && <UserIcon />}
    </div>
  );

  return quote.authorimglicense && quote.authorimg ? (
    <Hint label={quote.authorimglicense}>{image}</Hint>
  ) : (
    image
  );
}

export function AuthorInfo({ quote, onInfo, ...actions }: AuthorProps) {
  const showImage = useSetting('quote.authorImage');

  return (
    <div className="author-holder flex max-w-full flex-col items-center justify-center animate-in fade-in duration-1000">
      <div className="author glass m-2.5 box-border flex max-w-[calc(100%-1.25rem)] items-center gap-1 p-1.5 [text-shadow:none] in-data-column:mx-0">
        {showImage && <AuthorImage quote={quote} />}

        <button
          type="button"
          className="author-content flex min-h-11 max-w-[320px] min-w-0 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-[8px] border-0 bg-transparent px-2.5 py-0 text-start text-inherit capitalize transition-colors duration-150 hover:bg-glass-foreground/10 focus-visible:ring-2 focus-visible:ring-glass-foreground"
          onClick={onInfo}
        >
          <span className="title max-w-full truncate text-[15px] leading-tight font-medium text-glass-foreground">
            {quote.author}
          </span>

          {quote.authorOccupation && quote.authorOccupation !== 'Unknown' && (
            <span className="subtitle max-w-full truncate text-[13px] leading-tight text-glass-muted">
              {quote.authorOccupation}
            </span>
          )}
        </button>

        <QuoteButtons {...actions} buttonClass={glassIconButton} />
      </div>
    </div>
  );
}

export function AuthorInfoLegacy({ quote, onInfo: _onInfo, ...actions }: AuthorProps) {
  const t = useT();

  return (
    <>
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

      <div className="flex justify-center gap-5">
        <QuoteButtons {...actions} buttonClass="glass-button-plain" />
      </div>
    </>
  );
}
