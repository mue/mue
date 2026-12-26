import { refreshAPIPackCache } from '@/features/background/api/packs/photo-pack-api';
import { getLibrary, packId, updateLibrary } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

export async function setPackEnabled(pack: MarketplaceItem, enabled: boolean) {
  const id = packId(pack);

  updateLibrary({ enabled: { ...getLibrary().enabled, [id]: enabled } });

  if (enabled && pack.type === 'photos' && pack.api_enabled) {
    await refreshAPIPackCache(id);
  }
}
