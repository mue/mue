import type { Problem } from '@mue/widget-kit/recipe';
import { readItems } from '@mue/widget-kit/setup';

import { recipeOf } from '@/features/custom/api/recipe';
import { WidgetDialog } from '@/features/custom/components/widget-dialog';
import { install } from '@/features/marketplace/api/install';
import { packName } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { setupDefinitions } from '@/features/setups/api/definitions';
import { AddDialog } from '@/features/setups/components/add-dialog';

type Props = {
  pack: MarketplaceItem;
  before?: MarketplaceItem;
  notes?: Problem[];
  onClose: () => void;
};

export function WidgetPackDialog({ pack, before, notes, onClose }: Props) {
  const recipe = recipeOf(pack);

  if (recipe) {
    return (
      <WidgetDialog
        pack={pack}
        recipe={recipe}
        before={recipeOf(before) ?? undefined}
        notes={notes}
        onClose={onClose}
      />
    );
  }

  const { items, dropped } = readItems(pack.items, setupDefinitions);

  return (
    <AddDialog
      widgets={items}
      dropped={dropped}
      name={packName(pack)}
      description={pack.description}
      onAdded={() => install('widget', pack, { sideload: pack.sideload })}
      onClose={onClose}
    />
  );
}
