import { useMemo, useState } from 'react';

import { matchesText } from '@/utils/values/matches-text';

import { useInstalled } from '@/features/marketplace/library';
import { packTitle } from '@/features/marketplace/pack-title';
import { typeKeys, type MarketplaceItem } from '@/features/marketplace/types';

const CATEGORIES = ['widgets', 'photo_packs', 'quote_packs', 'preset_settings'] as const;

export type LibraryFilter = 'all' | (typeof CATEGORIES)[number];

const updatedAt = ({ updated_at }: MarketplaceItem) => new Date(updated_at ?? 0).getTime();
const sortName = (item: MarketplaceItem) => packTitle(item).toLowerCase();

function sorted(items: MarketplaceItem[], sort: string) {
  switch (sort) {
    case 'newest':
      return items.toReversed();
    case 'a-z':
      return items.toSorted((a, b) => sortName(a).localeCompare(sortName(b)));
    case 'recently-updated':
      return items.toSorted((a, b) => updatedAt(b) - updatedAt(a));
    default:
      return items;
  }
}

const inCategory = (items: MarketplaceItem[], category: LibraryFilter) => {
  return category === 'all' ? items : items.filter(({ type }) => typeKeys[type] === category);
};

export function useLibraryItems(sort: string) {
  const library = useInstalled();
  const installed = useMemo(() => sorted(library, sort), [library, sort]);

  const [query, setQuery] = useState('');
  const [chosen, setFilter] = useState<LibraryFilter>('all');

  const found = query.trim()
    ? installed.filter((item) =>
        matchesText(query, packTitle(item), item.display_name, item.name, item.author),
      )
    : installed;

  const present = CATEGORIES.filter((category) => inCategory(installed, category).length > 0);
  const filter: LibraryFilter = present.find((category) => category === chosen) ?? 'all';

  const filters: LibraryFilter[] = ['all', ...present];

  const tabs = filters.map((category) => ({
    category,
    count: inCategory(found, category).length,
  }));

  return { query, setQuery, filter, setFilter, tabs, shown: inCategory(found, filter) };
}
