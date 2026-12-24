import { useRef } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { fetchMarketplaceItem } from '@/features/marketplace/api/item';
import { useMarketplaceInstall } from '@/features/marketplace/hooks/use-marketplace-install';
import { packId } from '@/features/marketplace/library';
import { packPath } from '@/features/marketplace/pack-path';
import type { MarketplaceItem } from '@/features/marketplace/types';

export function useAddPack() {
  const { installItem } = useMarketplaceInstall();
  const adding = useRef(new Set<string>());

  return async (item: MarketplaceItem) => {
    const id = packId(item);

    if (adding.current.has(id)) {
      return;
    }

    adding.current.add(id);

    try {
      const pack = await fetchMarketplaceItem(id);

      installItem(pack.type, pack);

      if (pack.requires_api_key) {
        navigate(packPath('/settings/background/source', packId(pack)));
      }
    } catch (error) {
      console.error('Failed to fetch the pack:', error);
    } finally {
      adding.current.delete(id);
    }
  };
}
