import { sitesOf } from '@mue/widget-kit/recipe';
import type { SetupWidget } from '@mue/widget-kit/setup';
import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';

import { useSetting } from '@/lib/settings';

import { findRecipePack } from '@/features/custom/api/packs';
import { recipeOf } from '@/features/custom/api/recipe';
import { fetchMarketplaceItem } from '@/features/marketplace/api/item';
import { packId } from '@/features/marketplace/library';
import { membersOf } from '@/features/setups/api/format/members';

const recipeIds = (widgets: SetupWidget[]) => {
  const custom = membersOf(widgets).filter(({ type }) => type === 'custom');

  return [...new Set(custom.map(({ settings }) => String(settings?.recipe ?? '')))];
};

export function useNeededRecipes(widgets: SetupWidget[] = []) {
  const offline = useSetting('app.offlineMode');
  const [ids] = useState(() => recipeIds(widgets).filter((id) => !findRecipePack(id)));

  const { loading, packs } = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['marketplace', 'find', id],
      queryFn: () => fetchMarketplaceItem(encodeURIComponent(id)),
      enabled: !offline && id !== '',
      retry: false,
    })),
    combine: (results) => ({
      loading: results.some(({ isLoading }) => isLoading),
      packs: results.flatMap(({ data }) => (data && recipeOf(data) ? [data] : [])),
    }),
  });

  const found = packs.map(packId);
  const unavailable = ids.filter((id) => !found.includes(id));

  const isAvailable = ({ type, settings }: Pick<SetupWidget, 'type' | 'settings'>) => {
    return type !== 'custom' || !unavailable.includes(String(settings?.recipe ?? ''));
  };

  const available = widgets
    .filter(isAvailable)
    .map((widget) =>
      widget.items ? { ...widget, items: widget.items.filter(isAvailable) } : widget,
    );

  return {
    loading,
    packs,
    widgets: loading ? widgets : available,
    leftOut: !loading && unavailable.length > 0,
    sites: [...new Set(packs.flatMap((pack) => sitesOf(recipeOf(pack)!)))],
  };
}
