import { fetchMarketplaceItem } from '@/features/marketplace/api/item';
import { getLibrary, packId } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

async function update(item: MarketplaceItem) {
  const latest = await fetchMarketplaceItem(packId(item), true);

  if (latest.version === item.version) {
    return false;
  }

  if (item.type === 'widget') {
    const { receiveWidget } = await import('@/features/custom/api/receive');

    return receiveWidget(latest) === 'updated';
  }

  const { replacePack } = await import('@/features/custom/api/packs');

  replacePack(latest);

  if (latest.api_enabled) {
    const { refreshAPIPackCache } = await import('@/features/background/api/photo-pack-api');

    void refreshAPIPackCache(packId(latest));
  }

  return true;
}

export async function updatePacks() {
  const known = getLibrary().installed.filter(({ id, sideload, type }) => {
    return id && !sideload && type !== 'settings';
  });

  const results = await Promise.allSettled(known.map(update));

  return results.filter((result) => result.status === 'fulfilled' && result.value).length;
}
