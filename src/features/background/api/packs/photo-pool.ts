import type { Photo } from '@/features/background/api/packs/photo';
import { backgroundState } from '@/features/background/state';
import { getLibrary, isPackEnabled, packId, packName } from '@/features/marketplace/library';

export type PoolPhoto = Photo & {
  source: string;
  pack_id?: string;
  pack_name: string;
  attribution_config: unknown;
};

export function buildPhotoPool(only?: string) {
  const library = getLibrary();
  const { packCache } = backgroundState.getState();
  const pool: PoolPhoto[] = [];

  for (const pack of library.installed) {
    if (
      pack.type !== 'photos' ||
      !isPackEnabled(pack, library) ||
      (only !== undefined && packId(pack) !== only)
    ) {
      continue;
    }

    const origin = {
      pack_id: pack.id,
      pack_name: packName(pack),
      attribution_config: pack.attribution || null,
    };

    const photos = pack.api_enabled
      ? (packCache[pack.id ?? '']?.photos ?? [])
      : ((pack.photos ?? []) as Photo[]);

    const source = pack.api_enabled ? `api:${pack.api_provider}` : 'static';

    for (const photo of photos) {
      pool.push({ ...photo, source, ...origin });
    }
  }

  return pool;
}
