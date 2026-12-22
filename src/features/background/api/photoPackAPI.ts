import variables from 'config/variables';
import type { MarketplaceItem } from 'features/marketplace/types';

export type Photo = {
  photographer?: string;
  location?: string;
  url: { default?: string } | string;
  blur_hash?: string | null;
  colour?: string | null;
  photo_page?: string;
  photographer_page?: string;
  latitude?: number;
  longitude?: number;
  category?: string;
  camera?: string;
  views?: number;
  downloads?: number;
  likes?: number;
  description?: string;
};

export type PoolPhoto = Photo & {
  source: string;
  pack_id?: string;
  pack_name: string;
  attribution_config: unknown;
};

type Settings = Record<string, string | undefined>;
type CacheEntry = { photos: Photo[]; last_fetched: number; last_refresh_attempt: number };
type Json = Record<string, any>;
type Parser = (
  data: Json,
  query: URLSearchParams,
  apiKey: string | null,
) => Photo | null | Promise<Photo | null>;

const DEFAULT_CACHE_REFRESH_INTERVAL = 3600 * 1000;
const FLICKR_LICENSES: Record<string, string> = {
  all: '1,2,3,4,5,6,7,8,9,10',
  cc_by: '4',
  cc_by_sa: '5',
  cc_by_nc: '2',
  cc_by_nd: '6',
  cc0: '9,10',
};

const read = <T>(key: string, fallback: string): T =>
  JSON.parse(localStorage.getItem(key) || fallback);
const randomItem = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)] as T;
const randomPage = (pages: number) => String(Math.floor(Math.random() * pages) + 1);

const toNumericCoordinate = (value: unknown) => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const responseParser: Record<string, Parser> = {
  pexels: (data, query) => {
    const photos: Json[] = data.photos || [];
    if (photos.length === 0) return null;
    const photo = randomItem(photos);
    return {
      photographer: photo.photographer,
      location: photo.alt || query.get('query') || 'Unknown',
      url: { default: photo.src.original },
      blur_hash: null,
      colour: photo.avg_color,
      photo_page: photo.url,
      photographer_page: photo.photographer_url,
    };
  },

  pixabay: (data, query) => {
    const hits: Json[] = data.hits || [];
    if (hits.length === 0) return null;
    const photo = randomItem(hits);
    return {
      photographer: photo.user,
      location: photo.tags || query.get('q') || 'Unknown',
      url: { default: photo.largeImageURL || photo.webformatURL },
      blur_hash: null,
      colour: null,
      photo_page: photo.pageURL,
      photographer_page: `https://pixabay.com/users/${photo.user}-${photo.user_id}/`,
    };
  },

  flickr: async (data, _query, apiKey) => {
    const photos: Json[] = data.photos?.photo || [];
    if (photos.length === 0) return null;
    const photo = randomItem(photos);

    const infoParams = new URLSearchParams({
      method: 'flickr.photos.getInfo',
      api_key: apiKey ?? '',
      photo_id: photo.id,
      format: 'json',
      nojsoncallback: '1',
    });
    const info: Json = await (
      await fetch(`https://api.flickr.com/services/rest/?${infoParams}`)
    ).json();

    return {
      photographer: info.photo?.owner?.realname || info.photo?.owner?.username || 'Unknown',
      location: info.photo?.title?._content || photo.title || 'Unknown',
      url: {
        default: `https://live.staticflickr.com/${photo.server}/${photo.id}_${photo.secret}_b.jpg`,
      },
      blur_hash: null,
      colour: null,
      photo_page: `https://www.flickr.com/photos/${photo.owner}/${photo.id}/`,
      photographer_page: `https://www.flickr.com/photos/${photo.owner}/`,
    };
  },

  default: (data) => {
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
    };
  },
};

function directParams(
  pack: MarketplaceItem,
  settings: Settings,
  params: URLSearchParams,
  headers: Record<string, string>,
) {
  const apiKey = settings.api_key ?? null;

  switch (pack.api_provider) {
    case 'pexels':
      if (apiKey) headers.Authorization = `Bearer ${atob(apiKey)}`;
      params.append('query', settings.query || 'nature');
      params.append('orientation', settings.orientation || 'landscape');
      params.append('per_page', '80');
      params.append('page', randomPage(5));
      break;

    case 'pixabay':
      if (apiKey) params.append('key', atob(apiKey));
      params.append('q', settings.query || 'nature');
      if (settings.category) params.append('category', settings.category);
      params.append('image_type', 'photo');
      params.append('orientation', 'horizontal');
      params.append('safesearch', 'true');
      params.append('per_page', '200');
      params.append('page', randomPage(3));
      break;

    case 'flickr':
      if (apiKey) params.append('api_key', atob(apiKey));
      params.append('method', 'flickr.photos.search');
      params.append('tags', settings.tags || 'landscape');
      params.append(
        'license',
        FLICKR_LICENSES[settings.license || 'all'] || (FLICKR_LICENSES.all as string),
      );
      params.append('sort', 'interestingness-desc');
      params.append('content_type', '1');
      params.append('media', 'photos');
      params.append('per_page', '500');
      params.append('page', randomPage(3));
      params.append('format', 'json');
      params.append('nojsoncallback', '1');
      break;

    default:
      return null;
  }

  return apiKey;
}

function schemaParams(pack: MarketplaceItem, settings: Settings, params: URLSearchParams) {
  for (const setting of pack.settings_schema ?? []) {
    let value = settings[setting.key];
    if (setting.secure && value) value = atob(value);
    if (setting.key === 'quality' && value === 'low') value = 'datasaver';
    if (value !== undefined && value !== null && value !== '') params.append(setting.key, value);
  }
}

export async function fetchFromProvider(packId: string, pack: MarketplaceItem, settings: Settings) {
  if (!pack.api_endpoint) {
    console.error(`Pack ${packId} has no api_endpoint defined`);
    return null;
  }

  try {
    const params = new URLSearchParams();
    const headers: Record<string, string> = {};
    let apiKey: string | null = null;

    if (pack.direct_api) apiKey = directParams(pack, settings, params, headers);
    else schemaParams(pack, settings, params);

    const response = await fetch(`${pack.api_endpoint}?${params}`, { headers });

    if (!response.ok) {
      if (response.status === 429) console.warn(`${pack.api_provider} rate limit hit`);
      throw new Error(`API error: ${response.status}`);
    }

    const data: Json = await response.json();
    const parser = responseParser[pack.api_provider ?? ''] || (responseParser.default as Parser);
    return await parser(data, params, apiKey ? atob(apiKey) : null);
  } catch (error) {
    console.error(`Fetch from ${pack.api_provider} failed:`, error);
    return null;
  }
}

const legacyPack = (path: string, provider: string): MarketplaceItem => ({
  name: provider,
  type: 'photos',
  api_endpoint: `${variables.constants.API_URL}/images/${path}`,
  api_provider: provider,
  settings_schema: [],
});

export async function fetchFromMUE(packId: string, settings: Settings) {
  return fetchFromProvider(packId, legacyPack('random', 'mue'), settings);
}

export async function fetchFromUnsplash(packId: string, settings: Settings) {
  return fetchFromProvider(packId, legacyPack('unsplash', 'unsplash'), settings);
}

function markReady(packId: string) {
  const ready = read<string[]>('api_packs_ready', '[]');
  if (!ready.includes(packId)) {
    ready.push(packId);
    localStorage.setItem('api_packs_ready', JSON.stringify(ready));
  }
}

const photoUrl = (photo: Photo) =>
  typeof photo.url === 'string' ? photo.url : (photo.url?.default ?? photo.url);

export async function refreshAPIPackCache(packId: string) {
  const pack = read<MarketplaceItem[]>('installed', '[]').find((item) => item.id === packId);
  if (!pack?.api_enabled) return false;

  const settings = read<Settings>(`photopack_settings_${packId}`, '{}');
  const results = await Promise.all(
    Array.from({ length: 5 }, () => fetchFromProvider(packId, pack, settings)),
  );

  const seen = new Set<unknown>();
  const photos = results.filter((photo): photo is Photo => {
    if (!photo) return false;
    const url = photoUrl(photo);
    if (seen.has(url)) return false;
    seen.add(url);
    return true;
  });

  const cache = read<Record<string, CacheEntry>>('api_pack_cache', '{}');
  const now = Date.now();
  cache[packId] = { photos, last_fetched: now, last_refresh_attempt: now };

  if (photos.length === 0) {
    console.warn(`No photos fetched for pack ${packId}`);
    localStorage.setItem('api_pack_cache', JSON.stringify(cache));
    markReady(packId);
    return false;
  }

  try {
    localStorage.setItem('api_pack_cache', JSON.stringify(cache));
    markReady(packId);
    return true;
  } catch (error) {
    if ((error as Error).name === 'QuotaExceededError') {
      cache[packId] = { photos: photos.slice(0, 10), last_fetched: now, last_refresh_attempt: now };
      localStorage.setItem('api_pack_cache', JSON.stringify(cache));
      markReady(packId);
    }
    return false;
  }
}

export async function checkAndRefreshAPIPacks() {
  const ready = read<string[]>('api_packs_ready', '[]');
  const cache = read<Record<string, CacheEntry>>('api_pack_cache', '{}');
  const installed = read<MarketplaceItem[]>('installed', '[]');
  const enabledPacks = read<Record<string, boolean>>('enabledPacks', '{}');
  const find = (id: string) => installed.find((item) => item.id === id);

  const packsToCheck = new Set([
    ...ready,
    ...Object.keys(cache).filter(
      (id) => cache[id]?.photos.length === 0 && !find(id)?.requires_api_key,
    ),
  ]);

  for (const packId of packsToCheck) {
    const pack = find(packId);
    if (enabledPacks[packId] === false || !pack?.api_enabled) continue;

    const cached = cache[packId];
    const interval = pack.cache_refresh_interval
      ? pack.cache_refresh_interval * 1000
      : DEFAULT_CACHE_REFRESH_INTERVAL;

    const needsRefresh =
      !cached || Date.now() - cached.last_fetched > interval || cached.photos.length < 5;

    if (needsRefresh) {
      refreshAPIPackCache(packId).catch((error) =>
        console.error(`Failed to refresh ${packId}:`, error),
      );
    }
  }
}

export function buildPhotoPool() {
  const pool: PoolPhoto[] = [];
  const installed = read<MarketplaceItem[]>('installed', '[]');
  const enabledPacks = read<Record<string, boolean>>('enabledPacks', '{}');
  const ready = read<string[]>('api_packs_ready', '[]');
  const cache = read<Record<string, CacheEntry>>('api_pack_cache', '{}');

  for (const pack of installed) {
    if (pack.type !== 'photos') continue;
    if (enabledPacks[pack.id || pack.name] === false) continue;

    const origin = {
      pack_id: pack.id,
      pack_name: pack.display_name || pack.name,
      attribution_config: pack.attribution || null,
    };

    if (pack.api_enabled) {
      const cached = pack.id && ready.includes(pack.id) ? cache[pack.id] : undefined;
      for (const photo of cached?.photos ?? []) {
        pool.push({ ...photo, source: `api:${pack.api_provider}`, ...origin });
      }
      continue;
    }

    for (const photo of (pack.photos ?? []) as Photo[]) {
      pool.push({
        photographer: photo.photographer,
        location: photo.location,
        url: photo.url,
        blur_hash: photo.blur_hash,
        source: 'static',
        ...origin,
        ...(photo.colour && { colour: photo.colour }),
        ...(photo.camera && { camera: photo.camera }),
        ...(photo.category && { category: photo.category }),
        ...(photo.latitude != null &&
          photo.longitude != null && { latitude: photo.latitude, longitude: photo.longitude }),
        ...(photo.photo_page && { photo_page: photo.photo_page }),
        ...(photo.photographer_page && { photographer_page: photo.photographer_page }),
      });
    }
  }

  return pool;
}
