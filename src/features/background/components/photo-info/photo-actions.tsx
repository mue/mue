import { popStyles } from '@mue/ui/motion';
import { cn } from 'cn';
import { CheckIcon, DownloadIcon, EyeOffIcon, ShareIcon, StarIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { glassAction } from '@/components/classes';
import { Hint } from '@/components/ui/hint';
import { API_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';

import { hideWithUndo, photoKey } from '@/features/background/api/shown/hidden-photos';
import { useFavourite } from '@/features/background/components/photo-info/favourite';
import {
  linkTo,
  locationName,
  type Info,
} from '@/features/background/components/photo-info/photo-info';
import videoCheck from '@/features/background/media/files/video-check';
import { getProxiedImageUrl, isProxied } from '@/features/marketplace/api/images/image-proxy';
import { postEvent } from '@/features/stats/api/stats';

const SAVED_DURATION = 2000;

const slug = (text: string) => text.toLowerCase().replaceAll(',', '').replaceAll(' ', '-');

export async function download(info: Info) {
  const video = videoCheck(info.url);
  const url = info.url ?? '';
  const address = info.private ? url : getProxiedImageUrl(url);

  if (isProxied(address)) {
    window.open(address, '_blank', 'noopener,noreferrer');
    postEvent('feature', 'Background download');
    return false;
  }

  const response = await fetch(address);
  const link = document.createElement('a');

  link.href = URL.createObjectURL(await response.blob());
  link.download = `mue-${slug(info.credit ?? '')}-${slug(locationName(info.location) || 'unknown')}.${video ? 'mp4' : 'jpg'}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  postEvent('feature', 'Background download');

  if (info.source === 'mue' && info.id) {
    fetch(`${API_URL}/images/${info.id}/download`, { method: 'POST' }).catch(() => {});
  }

  return true;
}

export function Actions({ info, onShare }: { info: Info; onShare: () => void }) {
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
