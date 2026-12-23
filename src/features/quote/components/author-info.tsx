import { UserIcon } from 'lucide-react';

import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import type { QuoteData } from '@/features/quote/api/quote-loader';
import { QuoteButtons, type QuoteActions } from '@/features/quote/components/quote-buttons';

type AuthorProps = QuoteActions & { quote: QuoteData; onInfo: () => void };

function AuthorImage({ quote }: { quote: QuoteData }) {
  const image = (
    <div
      className="author-img glass flex h-full w-[70px] items-center justify-center rounded-[12px_0_0_12px]! bg-cover! bg-no-repeat!"
      style={{ backgroundImage: `url(${quote.authorimg})` }}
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
    <div className="author-holder flex flex-col items-center justify-center animate-in fade-in duration-1000">
      <div className="author glass m-2.5 flex h-[70px] in-data-column:mx-0 flex-row font-light">
        {showImage && <AuthorImage quote={quote} />}

        <div
          className="author-content flex cursor-pointer flex-col items-start justify-center p-5 text-left capitalize transition-opacity duration-200 hover:opacity-80"
          onClick={onInfo}
        >
          <span className="title text-[18px] text-glass-foreground">{quote.author}</span>

          {quote.authorOccupation && quote.authorOccupation !== 'Unknown' && (
            <span className="subtitle text-[14px] text-glass-muted">{quote.authorOccupation}</span>
          )}
        </div>

        <QuoteButtons {...actions} />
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
        <QuoteButtons {...actions} />
      </div>
    </>
  );
}
