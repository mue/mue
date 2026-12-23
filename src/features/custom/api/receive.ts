import { checkWidgetItem } from '@mue/widget-kit/item';
import { checkRecipe, newSites } from '@mue/widget-kit/recipe';
import { toast } from 'sonner';

import { t } from '@/lib/i18n';
import { setSetupDialog } from '@/lib/ui';

import { replacePack } from '@/features/custom/api/packs';
import { recipeOf } from '@/features/custom/api/recipe';
import { getLibrary, packId, packName } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { setupDefinitions } from '@/features/setups/api/definitions';

const FIELDS = [
  '$schema',
  'name',
  'description',
  'type',
  'author',
  'version',
  'icon',
  'icon_url',
  'screenshot_url',
  'keywords',
  'category_tags',
  'recipe',
  'items',
];

const itemFields = (pack: MarketplaceItem) => {
  return Object.fromEntries(Object.entries(pack).filter(([key]) => FIELDS.includes(key)));
};

const sameWidget = (a: MarketplaceItem, b: MarketplaceItem) => {
  return JSON.stringify(itemFields(a)) === JSON.stringify(itemFields(b));
};

export type Received = 'updated' | 'asking' | 'refused';

export function receiveWidget(input: MarketplaceItem, sideload = false): Received {
  const name = String(input.name ?? '');
  const problems = sideload
    ? checkWidgetItem(input, setupDefinitions).problems
    : input.recipe
      ? checkRecipe(input.recipe).problems
      : [];

  const errors = problems.filter(({ level }) => level === 'error');

  if (errors.length) {
    setSetupDialog({ kind: 'problems', name, problems: errors });
    return 'refused';
  }

  const pack: MarketplaceItem = sideload
    ? { ...input, id: undefined, sideload: true }
    : { ...input, type: 'widget' };

  const before = getLibrary().installed.find((item) => {
    return item.type === 'widget' && packId(item) === packId(pack);
  });

  const [old, next] = [recipeOf(before), recipeOf(pack)];

  if (before && !sameWidget(before, pack) && old && next && !newSites(old, next).length) {
    replacePack(pack);
    toast(t('custom.toasts.updated', { name: packName(pack) }));
    return 'updated';
  }

  setSetupDialog({
    kind: 'widget',
    pack,
    before: before && !sameWidget(before, pack) ? before : undefined,
    notes: sideload ? problems : [],
  });

  return 'asking';
}
