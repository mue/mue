import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';

import { useSetting } from '@/lib/settings';

import { fetchMarketplaceItem } from '@/features/marketplace/api/item';
import { getLibrary, packId } from '@/features/marketplace/library';

const PACK_TYPES = ['photos', 'quotes'];

export function useMissingPacks(packs: string[] = []) {
  const offline = useSetting('app.offlineMode');
  const [missing] = useState(() => {
    const installed = getLibrary().installed.map(packId);

    return packs.filter((id) => !installed.includes(id));
  });

  return useQueries({
    queries: missing.map((id) => ({
      queryKey: ['marketplace', 'setup-pack', id],
      queryFn: () => fetchMarketplaceItem(id),
      enabled: !offline,
    })),
    combine: (results) => ({
      loading: results.some(({ isLoading }) => isLoading),
      found: results.flatMap(({ data }) => {
        return data && PACK_TYPES.includes(data.type) ? [data] : [];
      }),
    }),
  });
}
