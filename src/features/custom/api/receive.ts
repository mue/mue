import { checkWidgetItem } from '@mue/widget-kit/item';
import { checkRecipe, sitesOf } from '@mue/widget-kit/recipe';
import { readItems } from '@mue/widget-kit/setup';

import { t } from '@/lib/i18n';
import { toast } from '@/lib/toast';
import { queueSetupDialog } from '@/lib/ui';

import { recipeOf } from '@/features/custom/api/recipe';
import { getLibrary, packId, replacePack, withFreeId } from '@/features/marketplace/library';
import { packTitle } from '@/features/marketplace/pack-title';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { feedsIn, sitesIn } from '@/features/setups/api/describe/sites';
import { setupDefinitions } from '@/features/setups/api/format/definitions';
import { cleanWidgets } from '@/features/setups/api/read/clean';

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

export const sameWidget = (a: MarketplaceItem, b: MarketplaceItem) => {
  return JSON.stringify(itemFields(a)) === JSON.stringify(itemFields(b));
};

export const contactsOf = (pack: MarketplaceItem) => {
  const recipe = recipeOf(pack);

  if (recipe) {
    return sitesOf(recipe);
  }

  const { value: items } = cleanWidgets(readItems(pack.items, setupDefinitions).items);

  return [...sitesIn(items), ...feedsIn(items)];
};

export const canRead = (pack: MarketplaceItem) => {
  return pack.recipe !== undefined
    ? recipeOf(pack) !== null
    : cleanWidgets(readItems(pack.items, setupDefinitions).items).value.length > 0;
};

export const addsSites = (before: MarketplaceItem, after: MarketplaceItem) => {
  const known = contactsOf(before);

  return contactsOf(after).some((site) => !known.includes(site));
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
    queueSetupDialog({ kind: 'problems', name, problems: errors });
    return 'refused';
  }

  const known = getLibrary().installed.find((item) => {
    return sideload
      ? item.type === 'widget' && item.sideload && item.name === input.name
      : item.type === 'widget' && packId(item) === packId(input);
  });

  const pack: MarketplaceItem = sideload
    ? { ...input, id: known?.id, sideload: true }
    : { ...input, type: 'widget' };

  const named = sideload && !known ? withFreeId(pack) : pack;
  const before = known && !sameWidget(known, named) ? known : undefined;

  if (before && !addsSites(before, named)) {
    replacePack(named);
    toast(t('custom.toasts.updated', { name: packTitle(named) }));
    return 'updated';
  }

  queueSetupDialog({ kind: 'widget', pack: named, before, notes: sideload ? problems : [] });

  return 'asking';
}
