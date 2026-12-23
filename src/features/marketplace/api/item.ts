import { API_URL } from '@/config/constants';
import type { Pack } from '@/features/marketplace/api/types';
import { fetchJSON, queryClient } from '@/lib/query';

export const fetchMarketplaceItem = (id: string) =>
  queryClient.fetchQuery({
    queryKey: ['marketplace', 'item', id],
    queryFn: async () => {
      const { data } = await fetchJSON<{ data?: Pack }>(`${API_URL}/marketplace/item/${id}`);
      if (!data) throw new Error(`Marketplace item ${id} was not found`);
      return data;
    },
  });
