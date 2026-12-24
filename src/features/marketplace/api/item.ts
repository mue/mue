import { API_URL } from '@/config/constants';
import { fetchJSON, queryClient } from '@/lib/query';

import type { Pack } from '@/features/marketplace/api/types';

export const fetchMarketplaceItem = (id: string, fresh = false) => {
  return queryClient.fetchQuery({
    queryKey: ['marketplace', 'item', id],
    ...(fresh && { staleTime: 0 }),
    queryFn: async () => {
      const { data } = await fetchJSON<{ data?: Pack }>(`${API_URL}/marketplace/item/${id}`, {
        cache: fresh ? 'no-cache' : 'default',
      });

      if (!data) {
        throw new Error(`Marketplace item ${id} was not found`);
      }

      return data;
    },
  });
};
