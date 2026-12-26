import { cn } from 'cn';

import { cardGrid, panelRows } from '@/components/classes';

import { ItemCard, type CardProps } from '@/features/marketplace/components/items/item-card';
import { packId } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

type Props = Omit<CardProps, 'item'> & { items: MarketplaceItem[] };

export function Items({ items, view = 'grid', ...card }: Props) {
  return (
    <ul className={view === 'list' ? panelRows : cn(cardGrid, 'm-0 list-none p-0')}>
      {items.map((item) => (
        <ItemCard key={packId(item)} item={item} view={view} {...card} />
      ))}
    </ul>
  );
}
