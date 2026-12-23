import { cn } from 'cn';
import { DownloadIcon, EyeOffIcon, ShareIcon, StarIcon } from 'lucide-react';

import { Hint } from '@/components/ui/hint';
import { API_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';

import { useFavourite } from '@/features/background/components/favourite';
import { locationName, type Info } from '@/features/background/components/photo-info';
import { getProxiedImageUrl } from '@/features/marketplace/api/image-proxy';
import { postEvent } from '@/features/stats/api/stats';

const slug = (text: string) => text.toLowerCase().replaceAll(',', '').replaceAll(' ', '-');

async function download(info: Info) {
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

const actionIcon = 'glass-button p-[11px]! text-[1.3rem]!';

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
    <div className="hidden items-center gap-5 group-hover/photo:flex">
      {!info.offline && (
        <Hint label={t('quote.widget.share')} side="top">
          <ShareIcon className={actionIcon} onClick={onShare} />
        </Hint>
      )}

      {!favourite.hidden && (
        <Hint label={favourite.label} side="top">
          <StarIcon
            fill={favourite.favourited ? 'currentColor' : 'none'}
            className={cn(actionIcon, 'topicons')}
            onClick={favourite.toggle}
          />
        </Hint>
      )}

      {!info.offline && (
        <Hint label={t('background.widget.download')} side="top">
          <DownloadIcon className={actionIcon} onClick={() => download(info)} />
        </Hint>
      )}

      {info.pun && info.category && (
        <Hint label={t('background.widget.exclude.title')} side="top">
          <EyeOffIcon className={actionIcon} onClick={onExclude} />
        </Hint>
      )}
    </div>
  );
}
