import { popStyles } from '@mue/ui/motion';
import { cn } from 'cn';
import { CheckIcon, DownloadIcon, EyeOffIcon, ShareIcon, StarIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { glassAction } from '@/components/classes';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';

import { download } from '@/features/background/api/shown/download';
import { hideWithUndo, photoKey } from '@/features/background/api/shown/hidden-photos';
import { linkTo, type PhotoInfo } from '@/features/background/api/shown/photo-info';
import { useFavourite } from '@/features/background/hooks/use-favourite';

const SAVED_DURATION = 2000;

export function Actions({ info, onShare }: { info: PhotoInfo; onShare: () => void }) {
  const t = useT();
  const favourite = useFavourite(info);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) {
      return;
    }

    const timer = setTimeout(() => setSaved(false), SAVED_DURATION);

    return () => clearTimeout(timer);
  }, [saved]);

  const save = () => {
    download(info).then(setSaved, (error) => {
      console.error('Could not download the photo:', error);
    });
  };

  return (
    <div className="flex gap-2">
      {!info.offline && linkTo(info) && (
        <Hint label={t('quote.widget.share')} side="top">
          <button
            type="button"
            className={glassAction}
            aria-label={t('quote.widget.share')}
            onClick={onShare}
          >
            <ShareIcon />
          </button>
        </Hint>
      )}

      {!favourite.hidden && (
        <Hint label={favourite.label} side="top">
          <button
            type="button"
            className={glassAction}
            aria-label={favourite.label}
            onClick={favourite.toggle}
          >
            <StarIcon
              key={String(favourite.favourited)}
              fill={favourite.favourited ? 'currentColor' : 'none'}
              className={cn(favourite.favourited && popStyles)}
            />
          </button>
        </Hint>
      )}

      {!info.offline && (
        <Hint label={t('background.widget.download')} side="top">
          <button
            type="button"
            className={glassAction}
            aria-label={t('background.widget.download')}
            onClick={save}
          >
            {saved ? <CheckIcon className={popStyles} /> : <DownloadIcon />}
          </button>
        </Hint>
      )}

      {!info.offline && photoKey(info) && (
        <Hint label={t('background.widget.exclude.title')} side="top">
          <button
            type="button"
            className={glassAction}
            aria-label={t('background.widget.exclude.title')}
            onClick={() => hideWithUndo(info)}
          >
            <EyeOffIcon />
          </button>
        </Hint>
      )}
    </div>
  );
}
