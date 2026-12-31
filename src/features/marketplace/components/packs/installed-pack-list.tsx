import type { ReactNode } from 'react';

import { useInEditorPanel } from '@/components/settings/header';

import { Items } from '@/features/marketplace/components/items/items';
import { PanelPacks } from '@/features/marketplace/components/items/panel-packs';
import { SuggestedPacks } from '@/features/marketplace/components/packs/suggested-packs';
import type { MarketplaceItem } from '@/features/marketplace/types';

type Props = {
  items: MarketplaceItem[];
  category: 'quote_packs' | 'photo_packs';
  empty: ReactNode;
  onOpen: (item: MarketplaceItem) => void;
  onUninstall: (item: MarketplaceItem) => void;
  onSettings?: (item: MarketplaceItem) => void;
};

export function InstalledPackList({ items, category, empty, ...actions }: Props) {
  const inPanel = useInEditorPanel();

  if (inPanel) {
    return (
      <>
        {items.length === 0 && empty}
        <PanelPacks items={items} category={category} {...actions} />
      </>
    );
  }

  return (
    <>
      {items.length > 0 ? <Items items={items} {...actions} /> : empty}
      <SuggestedPacks category={category} />
    </>
  );
}
