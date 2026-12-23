import { DownloadIcon, EyeOffIcon, ShareIcon, StarIcon } from 'lucide-react';

import { Hint } from '@/components/ui/hint';
import { API_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';

import { useFavourite } from '@/features/background/components/favourite';
import { locationName, type Info } from '@/features/background/components/photo-info';
import { getProxiedImageUrl } from '@/features/marketplace/api/image-proxy';
import { postEvent } from '@/features/stats/api/stats';

const slug = (text: string) => text.toLowerCase().replaceAll(',', '').replaceAll(' ', '-');

export async function download(info: Info) {
  const response = await fetch(getProxiedImageUrl(info.url ?? ''));
  const link = document.createElement('a');

  link.href = URL.createObjectURL(await response.blob());
  link.download = `mue-${slug(info.credit ?? '')}-${slug(locationName(info.location) || 'unknown')}.jpg`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  postEvent('feature', 'Background download');

  if (info.source === 'mue' && info.id) {
    fetch(`${API_URL}/images/${info.id}/download`, { method: 'POST' }).catch(() => {});
  }
}

const actionButton =
  'flex h-9 flex-1 cursor-pointer items-center justify-center rounded-[10px] border-0 bg-glass-foreground/8 p-0 text-[17px] text-inherit transition-colors duration-150 hover:bg-glass-foreground/16 focus-visible:ring-2 focus-visible:ring-glass-foreground';

export function Actions({
  info,
  onShare,
  onExclude,
}: {
  info: Info;
  onShare: () => void;
  onExclude: () => void;
}) {
  const t = useT();
  const favourite = useFavourite(info);

  return (
    <div className="flex gap-2">
      {!info.offline && (
        <Hint label={t('quote.widget.share')} side="top">
          <button
            type="button"
            className={actionButton}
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
            className={actionButton}
            aria-label={favourite.label}
            onClick={favourite.toggle}
          >
            <StarIcon fill={favourite.favourited ? 'currentColor' : 'none'} />
          </button>
        </Hint>
      )}

      {!info.offline && (
        <Hint label={t('background.widget.download')} side="top">
          <button
            type="button"
            className={actionButton}
            aria-label={t('background.widget.download')}
            onClick={() => download(info)}
          >
            <DownloadIcon />
          </button>
        </Hint>
      )}

      {!info.offline && !favourite.favourited && (
        <Hint label={t('background.widget.exclude.title')} side="top">
          <button
            type="button"
            className={actionButton}
            aria-label={t('background.widget.exclude.title')}
            onClick={onExclude}
          >
            <EyeOffIcon />
          </button>
        </Hint>
      )}
    </div>
  );
}
