import { queryOptions } from '@tanstack/react-query';

import { API_URL } from '@/config/constants';
import { fetchJSON, queryClient } from '@/lib/query';

import type { Pack } from '@/features/marketplace/api/install/types';

export const itemQuery = (id: string, cache: RequestCache = 'default') => {
  return queryOptions({
    queryKey: ['marketplace', 'item', id],
    queryFn: async () => {
      const { data } = await fetchJSON<{ data?: Pack }>(`${API_URL}/marketplace/item/${id}`, {
        cache,
      });

      if (!data) {
        throw new Error(`Marketplace item ${id} was not found`);
      }

      return data;
    },
  });
};

export const fetchMarketplaceItem = (id: string) => queryClient.fetchQuery(itemQuery(id));

export const fetchLatestItem = (id: string) => {
  return queryClient.fetchQuery({ ...itemQuery(id, 'no-cache'), staleTime: 0 });
};
