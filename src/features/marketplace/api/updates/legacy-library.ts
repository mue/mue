import { parse, parseList, parseRecord } from '@/lib/settings/upgrades/legacy/parse';

import { packId, type PackSettings } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

type Flat = Record<string, string>;

const MUE_PHOTOS = 'd58909e759ec';
const UNSPLASH_PHOTOS = 'c0094361594f';
const DEFAULT_QUOTES = '0c8a5bdebd13';
const DEFAULT_PACKS = [MUE_PHOTOS, UNSPLASH_PHOTOS, DEFAULT_QUOTES];

const SETTINGS_PREFIX = 'photopack_settings_';
const QUALITIES: Record<string, string> = { original: 'high', low: 'datasaver' };

function savedSettings(flat: Flat) {
  return Object.fromEntries(
    Object.keys(flat)
      .filter((key) => key.startsWith(SETTINGS_PREFIX))
      .map((key) => [key.slice(SETTINGS_PREFIX.length), parseRecord<string>(flat[key])]),
  );
}

function apiSettings({ apiQuality = 'high', apiCategories, unsplashCollections = '' }: Flat) {
  return {
    [MUE_PHOTOS]: {
      quality: QUALITIES[apiQuality] ?? apiQuality,
      categories: String(parse<unknown>(apiCategories, apiCategories ?? '')),
    },
    [UNSPLASH_PHOTOS]: { collections: unsplashCollections },
  } satisfies Record<string, PackSettings>;
}

export function legacyLibrary(flat: Flat) {
  const installed = parseList<MarketplaceItem>(flat.installed);

  const own = (type: string) => {
    return installed.filter((pack) => pack.type === type && !DEFAULT_PACKS.includes(packId(pack)));
  };

  const photos = own('photos');
  const quotes = own('quotes');

  const usedPhotoApi = flat.backgroundType === 'api';
  const usedUnsplash = usedPhotoApi && ['unsplash', 'pexels'].includes(flat.backgroundAPI ?? '');
  const usedQuoteApi = flat.quoteType === 'api';

  const unused = [...(usedPhotoApi ? photos : []), ...(usedQuoteApi ? quotes : [])];

  const enabled = {
    [MUE_PHOTOS]: usedPhotoApi ? !usedUnsplash : !photos.length,
    [UNSPLASH_PHOTOS]: usedUnsplash,
    [DEFAULT_QUOTES]: usedQuoteApi || !quotes.length,
    ...Object.fromEntries(installed.filter(({ id }) => id).map(({ id }) => [id, true])),
    ...Object.fromEntries(unused.map((pack) => [packId(pack), false])),
    ...parseRecord<boolean>(flat.enabledPacks),
  };

  return {
    'library:installed': installed,
    'library:enabled': enabled,
    'library:packSettings': { ...(usedPhotoApi && apiSettings(flat)), ...savedSettings(flat) },
    'library:uninstalled': parseList<string>(flat.uninstalledPacks),
  };
}
