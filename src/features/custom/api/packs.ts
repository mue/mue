import { getSetting, setSetting } from '@/lib/settings';

import { markAdded } from '@/features/custom/state';
import { getLibrary, type Library, packId } from '@/features/marketplace/library';
import { packTitle } from '@/features/marketplace/pack-title';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { stagger } from '@/features/widgets/api/items/add';
import { createCopy } from '@/features/widgets/api/items/create';
import { WIDGETS } from '@/features/widgets/registry/registry';
import type { WidgetItem } from '@/features/widgets/settings';

export const isRecipePack = ({ type, recipe }: MarketplaceItem) => {
  return type === 'widget' && recipe !== undefined;
};

export const findRecipePack = (id: unknown, { installed }: Library = getLibrary()) => {
  return installed.find((pack) => isRecipePack(pack) && packId(pack) === id);
};

export const recipeName = (id: unknown, library?: Library) => {
  const pack = findRecipePack(id, library);

  return pack ? packTitle(pack) : '';
};

const usesAny = (ids: string[]) => {
  return ({ type, settings }: WidgetItem) => {
    return type === 'custom' && ids.includes(String(settings?.recipe));
  };
};

const recipeIds = (packs: MarketplaceItem[]) => packs.filter(isRecipePack).map(packId);

export const countUses = (packs: MarketplaceItem[]) => {
  return getSetting('widgets.items').filter(usesAny(recipeIds(packs))).length;
};

export function addRecipe(id: string, options: Record<string, unknown> = {}) {
  const copy = {
    ...createCopy('custom', { ...WIDGETS.custom.defaults, recipe: id, options }),
    position: stagger(WIDGETS.custom.place!),
  };

  setSetting('widgets.items', [...getSetting('widgets.items'), copy]);
  markAdded(copy.id);
  return copy.id;
}

export function removeUses(pack: MarketplaceItem) {
  const before = getSetting('widgets.items');
  const uses = usesAny(recipeIds([pack]));
  const removed = before.filter(uses);

  if (!removed.length) {
    return undefined;
  }

  setSetting(
    'widgets.items',
    before.filter((item) => !uses(item)),
  );

  return () => {
    const current = getSetting('widgets.items');
    const missing = removed.filter(({ id }) => !current.some((item) => item.id === id));

    const restored = missing.reduce(
      (items, item) => items.toSpliced(before.indexOf(item), 0, item),
      current,
    );

    setSetting('widgets.items', restored);
  };
}
