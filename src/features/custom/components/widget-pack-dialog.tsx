import type { Problem } from '@mue/widget-kit/recipe';
import { readItems } from '@mue/widget-kit/setup';

import { recipeOf } from '@/features/custom/api/recipe';
import { WidgetDialog } from '@/features/custom/components/widget-dialog';
import { packTitle } from '@/features/marketplace/pack-title';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { setupDefinitions } from '@/features/setups/api/format/definitions';
import { cleanWidgets } from '@/features/setups/api/read/clean';
import { AddDialog } from '@/features/setups/components/add-dialog';

type Props = {
  pack: MarketplaceItem;
  before?: MarketplaceItem;
  notes?: Problem[];
  onAdded?: (id: string) => void;
  onClose: () => void;
};

export function WidgetPackDialog({ pack, before, notes, onAdded, onClose }: Props) {
  const recipe = recipeOf(pack);

  if (recipe) {
    return (
      <WidgetDialog
        pack={pack}
        recipe={recipe}
        before={recipeOf(before) ?? undefined}
        notes={notes}
        onAdded={onAdded}
        onClose={onClose}
      />
    );
  }

  const read = readItems(pack.items, setupDefinitions);
  const { value: items } = cleanWidgets(read.items);

  return (
    <AddDialog
      widgets={items}
      dropped={read.dropped}
      name={packTitle(pack)}
      description={pack.description}
      from={pack}
      updating={before !== undefined}
      onAdded={onAdded}
      onClose={onClose}
    />
  );
}
