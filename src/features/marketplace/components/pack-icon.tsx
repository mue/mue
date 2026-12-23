import { PackTile as SharedTile } from '@mue/ui/pack-card';

import { getProxiedImageUrl } from '@/features/marketplace/api/image-proxy';
import { packName } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

type Props = { item: MarketplaceItem; className?: string; dimmed?: boolean };

export const packArt = (item: MarketplaceItem) => ({
  name: packName(item),
  src: item.icon_url && getProxiedImageUrl(item.icon_url),
  colour: item.colour || undefined,
});

export function PackTile({ item, className, dimmed }: Props) {
  return <SharedTile {...packArt(item)} className={className} dimmed={dimmed} />;
}
