import { PackTile as SharedTile, type PackImageProps } from '@mue/ui/pack-card';
import { cn } from 'cn';

import { NamedIcon } from '@/features/custom/components/recipe-icon';
import { getProxiedImageUrl } from '@/features/marketplace/api/images/image-proxy';
import { smallImage } from '@/features/marketplace/api/images/small-image';
import { packName } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

const ICON_WIDTH = 192;

type Props = { item: MarketplaceItem; className?: string; dimmed?: boolean };

function IconArt({ src, className }: PackImageProps) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid shrink-0 place-items-center bg-background text-foreground [&_svg]:size-1/2',
        className,
      )}
    >
      <NamedIcon name={src} />
    </span>
  );
}

export function packArt(item: MarketplaceItem) {
  const art = { name: packName(item), colour: item.colour || undefined };

  return !item.icon_url && item.icon
    ? { ...art, src: item.icon, image: IconArt }
    : { ...art, src: item.icon_url && getProxiedImageUrl(smallImage(item.icon_url, ICON_WIDTH)) };
}

export function PackTile({ item, className, dimmed }: Props) {
  return <SharedTile {...packArt(item)} className={className} dimmed={dimmed} />;
}
