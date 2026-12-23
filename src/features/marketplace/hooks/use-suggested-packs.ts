import { useQuery } from '@tanstack/react-query';

import { API_URL } from '@/config/constants';
import { fetchJSON } from '@/lib/query';
import { useSetting } from '@/lib/settings';

import { useInstalled } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

export function useSuggestedPacks(category: string, limit = 4, minToShow = 2) {
  const offline = useSetting('app.offlineMode');
  const installed = useInstalled();
  const { data: trending } = useQuery({
    queryKey: ['marketplace', 'trending', category, limit],
    queryFn: ({ signal }) =>
      fetchJSON<{ data?: MarketplaceItem[] }>(
        `${API_URL}/marketplace/trending?limit=${limit + 4}&category=${category}`,
        { signal },
      ).then((response) => response.data ?? []),
    staleTime: 60 * 60 * 1000,
    enabled: !offline,
  });

  if (!trending) {
    return null;
  }

  const ids = new Set(installed.map((item) => item.id));
  const available = trending.filter((item) => !ids.has(item.id));

  return available.length >= minToShow ? available.slice(0, limit) : null;
}
