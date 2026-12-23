import { PackTile as SharedTile } from '@mue/ui/pack-card';

import { getProxiedImageUrl } from '@/features/marketplace/api/image-proxy';
import type { MarketplaceItem } from '@/features/marketplace/types';

type Props = { item: MarketplaceItem; className?: string; dimmed?: boolean };

export const packArt = ({ display_name, name, icon_url, colour }: MarketplaceItem) => ({
  name: display_name || name,
  src: icon_url && getProxiedImageUrl(icon_url),
  colour: colour || undefined,
});

export function PackTile({ item, className, dimmed }: Props) {
  return <SharedTile {...packArt(item)} className={className} dimmed={dimmed} />;
}
