import { useQuery } from '@tanstack/react-query';

import { MARKETPLACE_DATA_URL } from '@/config/constants';
import { useOffline } from '@/hooks/use-offline';
import { fetchJSON } from '@/lib/query';

import type { RecipeSample } from '@/features/custom/api/recipe';
import type { MarketplaceItem } from '@/features/marketplace/types';

export type NewestWidget = { item: MarketplaceItem; gallery?: string; sample?: RecipeSample };

const HOUR = 60 * 60 * 1000;
const NOTHING: NewestWidget[] = [];

export function useNewestWidgets() {
  const offline = useOffline();
  const enabled = !offline;

  const {
    data = NOTHING,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['shelf', 'widgets'],
    queryFn: async ({ signal }) => {
      const url = `${MARKETPLACE_DATA_URL}/shelf/widgets.json`;
      const entries = await fetchJSON<NewestWidget[]>(url, { signal });

      return entries.filter((entry) => entry?.item?.id && entry.item.name);
    },
    enabled,
    staleTime: HOUR,
  });

  return {
    entries: enabled ? data : NOTHING,
    loading: enabled && isPending,
    failed: enabled && isError,
    retry: () => void refetch(),
  };
}
