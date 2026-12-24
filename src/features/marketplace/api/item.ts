import { API_URL } from '@/config/constants';
import { fetchJSON, queryClient } from '@/lib/query';

import type { Pack } from '@/features/marketplace/api/types';

export const fetchMarketplaceItem = (id: string) => {
  return queryClient.fetchQuery({
    queryKey: ['marketplace', 'item', id],
    queryFn: async () => {
      const { data } = await fetchJSON<{ data?: Pack }>(`${API_URL}/marketplace/item/${id}`);

      if (!data) {
        throw new Error(`Marketplace item ${id} was not found`);
      }

      return data;
    },
  });
};
