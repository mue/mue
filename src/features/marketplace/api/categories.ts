import { API_URL } from '@/config/constants';
import { fetchJSON } from '@/lib/query';

export type Category = { name: string; count?: number };

export const categoriesQuery = {
  queryKey: ['images', 'categories'],
  queryFn: ({ signal }: { signal: AbortSignal }) => {
    return fetchJSON<Category[]>(`${API_URL}/images/categories`, { signal });
  },
  staleTime: 60 * 60 * 1000,
};
