import { MARKETPLACE_URL } from '@/config/constants';

import type { DeepLink } from '@/app/router';
import { findPack } from '@/features/marketplace/library';
import { packFromPath } from '@/features/marketplace/pack-path';
import { typeKeys, type PackCategory } from '@/features/marketplace/types';

const FOLDERS: Record<PackCategory, string> = {
  photo_packs: 'packs',
  quote_packs: 'packs',
  preset_settings: 'presets',
  widgets: 'widgets',
};

const folderOf = (name: string | undefined) => {
  const category = typeKeys[name ?? ''];

  return category ? FOLDERS[category] : 'packs';
};

function itemPath({ category, itemId }: NonNullable<DeepLink>) {
  const listed = category && category !== 'all';
  const type = listed ? category : findPack(packFromPath(itemId ?? ''))?.type;

  return `${folderOf(type)}/${itemId}`;
}

export function frameAddress(category: string, link: DeepLink | undefined, query: string) {
  const at = (path: string) => `${MARKETPLACE_URL}/${path}?embed=true${query}`;

  if (link?.page) {
    return at(link.page);
  }

  if (link?.itemId) {
    return at(itemPath(link));
  }

  if (link?.collection) {
    return at(`collection/${encodeURIComponent(link.collection)}`);
  }

  if (category === 'collections' || category === 'themes') {
    return at(category);
  }

  return `${MARKETPLACE_URL}?embed=true&type=${category}${query}`;
}
