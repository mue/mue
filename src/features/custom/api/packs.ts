import { getSetting, setSetting } from '@/lib/settings';

import { bundledPacks } from '@/features/custom/api/bundled';
import { markAdded } from '@/features/custom/state';
import {
  getLibrary,
  packId,
  packName,
  updateLibrary,
  type Library,
} from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { createCopy, stagger } from '@/features/widgets/api/items';
import { WIDGETS } from '@/features/widgets/definitions';
import type { WidgetItem } from '@/features/widgets/settings';

export const isRecipePack = ({ type, recipe }: MarketplaceItem) => {
  return type === 'widget' && recipe !== undefined;
};

export const findRecipePack = (id: unknown, { installed }: Library = getLibrary()) => {
  const matches = (pack: MarketplaceItem) => isRecipePack(pack) && packId(pack) === id;

  return installed.find(matches) ?? bundledPacks().find(matches);
};

export const recipeName = (id: unknown, library?: Library) => {
  const pack = findRecipePack(id, library);

  return pack ? packName(pack) : '';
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

export function replacePack(pack: MarketplaceItem) {
  const id = packId(pack);

  updateLibrary({
    installed: getLibrary().installed.map((item) => (packId(item) === id ? pack : item)),
  });
}
