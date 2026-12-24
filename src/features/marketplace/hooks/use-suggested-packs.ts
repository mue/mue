import { useQuery } from '@tanstack/react-query';

import { API_URL } from '@/config/constants';
import { useOffline } from '@/hooks/use-offline';
import { useLanguage } from '@/lib/i18n';
import { fetchJSON } from '@/lib/query';

import { useInstalled } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

const POOL = 50;
const HOUR = 60 * 60 * 1000;
const NOTHING: MarketplaceItem[] = [];

function usePackList(path: string, enabled: boolean) {
  const { data, isPending } = useQuery({
    queryKey: ['marketplace', 'packs', path],
    queryFn: ({ signal }) =>
      fetchJSON<{ data?: MarketplaceItem[] }>(`${API_URL}/marketplace/${path}`, { signal }).then(
        (response) => response.data ?? [],
      ),
    staleTime: HOUR,
    enabled,
  });

  return { packs: data ?? NOTHING, loading: enabled && isPending };
}

export function useSuggestedPacks(category: 'quote_packs' | 'photo_packs', searching: boolean) {
  const offline = useOffline();
  const installed = useInstalled();
  const language = useLanguage().split('-')[0];

  const popular = usePackList(`trending?limit=${POOL}&category=${category}`, !offline);
  const every = usePackList(`items/${category}`, !offline && searching);

  const ids = new Set(installed.map((item) => item.id));
  const inLanguage = (item: MarketplaceItem) => Number(item.language === language);

  const packs = [...popular.packs, ...every.packs]
    .filter((item, index, list) => list.findIndex(({ id }) => id === item.id) === index)
    .filter((item) => !ids.has(item.id))
    .toSorted((a, b) => inLanguage(b) - inLanguage(a));

  return {
    packs: offline ? NOTHING : packs,
    loading: popular.loading,
    searching: every.loading,
  };
}
