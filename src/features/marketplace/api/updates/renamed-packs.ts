import type { StoredValues } from '@/lib/storage/backend';

import type { MarketplaceItem } from '@/features/marketplace/types';

const RENAMED: Record<string, string> = { 'Mue API Photos': 'Mue Photos' };

type StoredBackground = { photoInfo?: { pack_name?: string | null } } | null | undefined;

export const currentPackName = (name: string) => RENAMED[name] ?? name;

export function withCurrentName(pack: MarketplaceItem): MarketplaceItem {
  const name = pack.display_name || pack.name;
  const current = currentPackName(name);

  return current === name ? pack : { ...pack, display_name: current };
}

export function renamePacks(values: StoredValues): StoredValues {
  const changes: StoredValues = {};
  const installed = values['library:installed'];
  const background = values['state:background:current'] as StoredBackground;
  const shownName = background?.photoInfo?.pack_name;

  if (Array.isArray(installed)) {
    const renamed = (installed as MarketplaceItem[]).map(withCurrentName);

    if (renamed.some((pack, index) => pack !== installed[index])) {
      changes['library:installed'] = renamed;
    }
  }

  if (shownName && currentPackName(shownName) !== shownName) {
    changes['state:background:current'] = {
      ...background,
      photoInfo: { ...background.photoInfo, pack_name: currentPackName(shownName) },
    };
  }

  return changes;
}
