import { MdContentCopy, MdIosShare, MdStar, MdStarBorder } from 'react-icons/md';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n/translation-context';
import { useSetting } from '@/lib/settings';

export type QuoteActions = {
  onCopy: () => void;
  onFavourite: () => void;
  onShare: () => void;
  favourited: boolean;
};

const button = 'glass-button p-[11px]! text-[1.3rem]!';

export function QuoteButtons({ onCopy, onFavourite, onShare, favourited }: QuoteActions) {
  const t = useT();
  const copy = useSetting('copyButton');
  const share = useSetting('quoteShareButton');
  const favourite = useSetting('favouriteQuoteEnabled');

  if (!copy && !share && !favourite) return null;

  const favouriteLabel = favourited ? t('widgets.quote.unfavourite') : t('widgets.quote.favourite');

  return (
    <div className="quote-buttons flex items-center gap-2.5 p-5">
      {copy && (
        <Hint label={t('widgets.quote.copy')}>
          <button className={button} onClick={onCopy} aria-label={t('widgets.quote.copy')}>
            <MdContentCopy className="copyButton" />
          </button>
        </Hint>
      )}
      {share && (
        <Hint label={t('widgets.quote.share')}>
          <button className={button} onClick={onShare} aria-label={t('widgets.quote.share')}>
            <MdIosShare className="copyButton" />
          </button>
        </Hint>
      )}
      {favourite && (
        <Hint label={favouriteLabel}>
          <button className={button} onClick={onFavourite} aria-label={favouriteLabel}>
            {favourited ? (
              <MdStar className="copyButton" />
            ) : (
              <MdStarBorder className="copyButton" />
            )}
          </button>
        </Hint>
      )}
    </div>
  );
}
