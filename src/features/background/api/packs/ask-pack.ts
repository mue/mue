import { supportsAvif } from '@/features/background/api/packs/avif';
import { fetchCustomPhotos } from '@/features/background/api/packs/custom-photo-api';
import type { Photo } from '@/features/background/api/packs/photo';
import { fetchMappedPhotos } from '@/features/background/api/packs/photo-map';
import { photoQuality } from '@/features/background/api/packs/photo-quality';
import type { PackSettings } from '@/features/marketplace/library';
import type { MarketplaceItem, SettingsField } from '@/features/marketplace/types';

type Json = Record<string, any>;

const REQUESTS = 5;
const AT_ONCE: Record<string, number> = { mue: 10, unsplash: 20 };

export const photosAtOnce = ({ api_provider = '' }: MarketplaceItem) => AT_ONCE[api_provider];

export const enoughPhotos = ({ photo_map, api_provider }: MarketplaceItem) => {
  return photo_map || api_provider === 'custom' ? 1 : REQUESTS;
};

const toNumericCoordinate = (value: unknown) => {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : null;
};

function photoFrom(data: Json): Photo {
  const latitude = toNumericCoordinate(data.location?.latitude);
  const longitude = toNumericCoordinate(data.location?.longitude);

  return {
    photographer: data.photographer,
    location: data.location?.name || data.location || 'Unknown',
    url: { default: data.file },
    blur_hash: data.blur_hash || null,
    colour: data.colour,
    ...(latitude !== null && longitude !== null && { latitude, longitude }),
    ...(data.photo_page && { photo_page: data.photo_page }),
    ...(data.photographer_page && { photographer_page: data.photographer_page }),
    ...(data.category && { category: data.category }),
    ...(data.camera && { camera: data.camera }),
    ...(data.views !== undefined && { views: data.views }),
    ...(data.downloads !== undefined && { downloads: data.downloads }),
    ...(data.likes !== undefined && { likes: data.likes }),
    ...(data.description && { description: data.description }),
    ...(data.pun != null && { pun: String(data.pun) }),
  };
}

function valueToSend({ key, secure, options }: SettingsField, stored = '') {
  const value = secure ? atob(stored) : stored;

  if (key === 'quality' && value === 'low') {
    return 'datasaver';
  }

  return options?.find((option) => option.value === value)?.sends ?? value;
}

function settingsToSend(
  { settings_schema = [], photo_map }: MarketplaceItem,
  stored: PackSettings,
) {
  const values = settings_schema.map((field) => {
    const value = stored[field.key] || (photo_map && !field.secure && String(field.default ?? ''));

    return [field.key, valueToSend(field, value || '')] as const;
  });

  return Object.fromEntries(values.filter(([, value]) => value !== ''));
}

async function askMue(pack: MarketplaceItem, stored: PackSettings) {
  const count = photosAtOnce(pack);
  const params = new URLSearchParams(settingsToSend(pack, stored));

  if (pack.api_provider === 'unsplash' && stored.topics) {
    params.set('topics', stored.topics);
  }

  if (count) {
    params.set('count', String(count));
    params.set('quality', photoQuality());
  }

  const format = (await supportsAvif()) ? 'image/avif' : 'image/webp';
  const accept = `application/json, ${format}`;

  const ask = async () => {
    const response = await fetch(`${pack.api_endpoint}?${params}`, { headers: { accept } });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    return (await response.json()) as Json | Json[];
  };

  const first = await ask();

  if (Array.isArray(first)) {
    return first.map(photoFrom);
  }

  const others = await Promise.allSettled(Array.from({ length: REQUESTS - 1 }, ask));
  const answers = others.flatMap((other) => (other.status === 'fulfilled' ? other.value : []));

  return [first, ...answers].map(photoFrom);
}

export function askPack(pack: MarketplaceItem, stored: PackSettings): Promise<Photo[]> {
  if (pack.photo_map) {
    return fetchMappedPhotos(pack, pack.photo_map, settingsToSend(pack, stored));
  }

  if (pack.api_provider === 'custom') {
    return fetchCustomPhotos(pack.api_endpoint ?? '');
  }

  return askMue(pack, stored);
}
