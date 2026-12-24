import { useQuery } from '@tanstack/react-query';

import { MARKETPLACE_DATA_URL } from '@/config/constants';
import { useOffline } from '@/hooks/use-offline';
import { fetchJSON } from '@/lib/query';

import type { RecipeSample } from '@/features/custom/components/sample-widget';
import type { MarketplaceItem } from '@/features/marketplace/types';

export type ShelfEntry = { item: MarketplaceItem; gallery?: string; sample?: RecipeSample };

const HOUR = 60 * 60 * 1000;
const NOTHING: ShelfEntry[] = [];

export function useShelf(name: 'widgets' | 'setups', wanted = true) {
  const offline = useOffline();
  const enabled = wanted && !offline;

  const { data = NOTHING, isPending } = useQuery({
    queryKey: ['shelf', name],
    queryFn: ({ signal }) => {
      return fetchJSON<ShelfEntry[]>(`${MARKETPLACE_DATA_URL}/shelf/${name}.json`, { signal });
    },
    enabled,
    staleTime: HOUR,
  });

  return { entries: enabled ? data : NOTHING, loading: enabled && isPending };
}
