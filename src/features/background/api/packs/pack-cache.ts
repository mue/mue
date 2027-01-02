import { askPack, enoughPhotos, photosAtOnce } from '@/features/background/api/packs/ask-pack';
import { addressOf, type Photo, withoutToken } from '@/features/background/api/packs/photo';
import { backgroundState } from '@/features/background/state';
import { getLibrary, isPackEnabled } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

const DEFAULT_CACHE_REFRESH_INTERVAL = 3600 * 1000;
const REFILL_INTERVAL = 60 * 1000;
const FEW_LEFT = 2;

const refreshing = new Set<string>();
const outdated = new Set<string>();

const installedPack = (id: string) => getLibrary().installed.find((item) => item.id === id);
const settingsOf = (id: string) => getLibrary().packSettings[id] ?? {};

const needsKey = ({ id = '', requires_api_key }: MarketplaceItem) => {
  return requires_api_key && !settingsOf(id).api_key;
};

const isFromBeforePhotoMap = ({ direct_api, photo_map, sideload }: MarketplaceItem) => {
  return direct_api && !photo_map && !sideload;
};

async function fetchPhotos(id: string) {
  try {
    const saved = installedPack(id);

    if (saved && isFromBeforePhotoMap(saved)) {
      const { updatePack } = await import('@/features/marketplace/api/updates/update-packs');

      await updatePack(saved);
    }

    const pack = installedPack(id);

    return !pack || isFromBeforePhotoMap(pack) || needsKey(pack)
      ? []
      : await askPack(pack, settingsOf(id));
  } catch (error) {
    console.error(`Could not get photos for ${id}:`, error);
    return [];
  }
}

export async function refreshAPIPackCache(id: string) {
  if (refreshing.has(id)) {
    outdated.add(id);
    return false;
  }

  if (!installedPack(id)?.api_enabled) {
    return false;
  }

  refreshing.add(id);
  outdated.delete(id);

  try {
    const byAddress = new Map<string, Photo>();

    for (const photo of await fetchPhotos(id)) {
      const address = addressOf(photo);

      if (address && !byAddress.has(address)) {
        byAddress.set(address, photo);
      }
    }

    const photos = [...byAddress.values()];

    backgroundState.setState(({ packCache }) => {
      const kept = photos.length ? photos : (packCache[id]?.photos ?? []);

      return { packCache: { ...packCache, [id]: { photos: kept, fetchedAt: Date.now() } } };
    });

    if (outdated.has(id)) {
      refreshing.delete(id);
      return await refreshAPIPackCache(id);
    }

    return photos.length > 0;
  } finally {
    refreshing.delete(id);
  }
}

export function renewAPIPack(id: string) {
  backgroundState.setState(({ packCache }) => {
    const cached = packCache[id];

    return cached ? { packCache: { ...packCache, [id]: { ...cached, fetchedAt: 0 } } } : {};
  });

  refreshStaleAPIPacks();
}

export function forgetAPIPack(id: string) {
  backgroundState.setState((state) => {
    const { [id]: _removed, ...packCache } = state.packCache;

    return { packCache };
  });
}

function runningOut(pack: MarketplaceItem, photos: Photo[]) {
  const { recent } = backgroundState.getState();
  const unseen = photos.filter((photo) => !recent.includes(withoutToken(addressOf(photo))));

  return (
    photosAtOnce(pack) !== undefined &&
    photos.length > enoughPhotos(pack) &&
    unseen.length < FEW_LEFT
  );
}

export function refreshStaleAPIPacks() {
  const library = getLibrary();
  const { packCache } = backgroundState.getState();

  for (const pack of library.installed) {
    if (!pack.id || !pack.api_enabled || !isPackEnabled(pack, library) || needsKey(pack)) {
      continue;
    }

    const cached = packCache[pack.id];
    const interval = (pack.cache_refresh_interval ?? 0) * 1000 || DEFAULT_CACHE_REFRESH_INTERVAL;

    const age = Date.now() - (cached?.fetchedAt ?? 0);
    const short = !cached || cached.photos.length < enoughPhotos(pack);

    if (short || age > interval || (age > REFILL_INTERVAL && runningOut(pack, cached.photos))) {
      refreshAPIPackCache(pack.id).catch((error) =>
        console.error(`Failed to refresh ${pack.id}:`, error),
      );
    }
  }
}
