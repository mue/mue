import english from '@/i18n/locales/en-GB.json';
import { t } from '@/lib/i18n';

import { packName } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

const NAMES = english.marketplace.names;

const isNamed = (name: string): name is keyof typeof NAMES => Object.hasOwn(NAMES, name);

export function packTitle(item: MarketplaceItem) {
  const { type, name, sideload } = item;

  return type === 'widget' && !sideload && isNamed(name)
    ? t(`marketplace.names.${name}`)
    : packName(item);
}
