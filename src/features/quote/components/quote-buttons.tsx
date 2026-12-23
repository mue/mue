import { CopyIcon, ShareIcon, StarIcon } from 'lucide-react';

import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

export type QuoteActions = {
  onCopy: () => void;
  onFavourite: () => void;
  onShare: () => void;
  favourited: boolean;
};

export function QuoteButtons({
  onCopy,
  onFavourite,
  onShare,
  favourited,
  buttonClass,
}: QuoteActions & { buttonClass: string }) {
  const t = useT();
  const copy = useSetting('quote.buttons.copy');
  const share = useSetting('quote.buttons.share');
  const favourite = useSetting('quote.buttons.favourite');

  if (!copy && !share && !favourite) {
    return null;
  }

  const favouriteLabel = favourited ? t('quote.widget.unfavourite') : t('quote.widget.favourite');

  return (
    <div className="quote-buttons flex items-center gap-0.5">
      {copy && (
        <Hint label={t('quote.widget.copy')}>
          <button
            type="button"
            className={buttonClass}
            onClick={onCopy}
            aria-label={t('quote.widget.copy')}
          >
            <CopyIcon className="copyButton" />
          </button>
        </Hint>
      )}

      {share && (
        <Hint label={t('quote.widget.share')}>
          <button
            type="button"
            className={buttonClass}
            onClick={onShare}
            aria-label={t('quote.widget.share')}
          >
            <ShareIcon className="copyButton" />
          </button>
        </Hint>
      )}

      {favourite && (
        <Hint label={favouriteLabel}>
          <button
            type="button"
            className={buttonClass}
            onClick={onFavourite}
            aria-label={favouriteLabel}
          >
            {favourited ? (
              <StarIcon fill="currentColor" className="copyButton" />
            ) : (
              <StarIcon className="copyButton" />
            )}
          </button>
        </Hint>
      )}
    </div>
  );
}
