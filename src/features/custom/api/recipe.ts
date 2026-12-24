import { checkRecipe, type CheckedRecipe } from '@mue/widget-kit/recipe';

import type { MarketplaceItem } from '@/features/marketplace/types';

export type RecipeSample = { now: string; data: Record<string, unknown> };

const checked = new WeakMap<MarketplaceItem, CheckedRecipe>();

export function recipeOf(pack: MarketplaceItem | undefined) {
  if (!pack) {
    return null;
  }

  const known = checked.get(pack) ?? checkRecipe(pack.recipe);

  checked.set(pack, known);
  return known.recipe;
}
