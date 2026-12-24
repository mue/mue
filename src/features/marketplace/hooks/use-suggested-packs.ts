import { useQuery } from '@tanstack/react-query';

import { API_URL } from '@/config/constants';
import { useLanguage } from '@/lib/i18n';
import { fetchJSON } from '@/lib/query';
import { useSetting } from '@/lib/settings';

import { useInstalled } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

const POOL = 50;

export function useSuggestedPacks(category: string, limit = 4, minToShow = 2) {
  const offline = useSetting('app.offlineMode');
  const installed = useInstalled();
  const language = useLanguage().split('-')[0];
  const { data: trending } = useQuery({
    queryKey: ['marketplace', 'trending', category],
    queryFn: ({ signal }) =>
      fetchJSON<{ data?: MarketplaceItem[] }>(
        `${API_URL}/marketplace/trending?limit=${POOL}&category=${category}`,
        { signal },
      ).then((response) => response.data ?? []),
    staleTime: 60 * 60 * 1000,
    enabled: !offline,
  });

  if (!trending) {
    return null;
  }

  const ids = new Set(installed.map((item) => item.id));
  const inLanguage = (item: MarketplaceItem) => Number(item.language === language);

  const available = trending
    .filter((item) => !ids.has(item.id))
    .toSorted((a, b) => inLanguage(b) - inLanguage(a));

  return available.length >= minToShow ? available.slice(0, limit) : null;
}
