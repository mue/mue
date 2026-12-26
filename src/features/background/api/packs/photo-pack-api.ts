import { fetchCustomPhotos } from '@/features/background/api/packs/custom-photo-api';
import { fetchMappedPhotos } from '@/features/background/api/packs/mapped-photos';
import { sameEachTime } from '@/features/background/api/packs/photo-address';
import { backgroundState } from '@/features/background/state';
import { getLibrary, isPackEnabled, packId } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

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
  pun?: string;
  private?: boolean;
};

export type PoolPhoto = Photo & {
  source: string;
  pack_id?: string;
  pack_name: string;
  attribution_config: unknown;
};

type Settings = Record<string, string | undefined>;
type Json = Record<string, any>;
type Parser = (
  data: Json,
  query: URLSearchParams,
  apiKey: string | null,
) => Photo | null | Promise<Photo | null>;

const DEFAULT_CACHE_REFRESH_INTERVAL = 3600 * 1000;
const REFILL_INTERVAL = 60 * 1000;
const REQUESTS = 5;
const FEW_LEFT = 2;
const AT_ONCE: Record<string, number> = { mue: 10, unsplash: 20 };
const FLICKR_LICENSES: Record<string, string> = {
  all: '1,2,3,4,5,6,7,8,9,10',
  cc_by: '4',
  cc_by_sa: '5',
  cc_by_nc: '2',
  cc_by_nd: '6',
  cc0: '9,10',
};

const randomItem = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)] as T;
const randomPage = (pages: number) => String(Math.floor(Math.random() * pages) + 1);

const toNumericCoordinate = (value: unknown) => {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : null;
};

const responseParser: Record<string, Parser> = {
  pexels: (data, query) => {
    const photos: Json[] = data.photos || [];

    if (photos.length === 0) {
      return null;
    }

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

    if (hits.length === 0) {
      return null;
    }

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

    if (photos.length === 0) {
      return null;
    }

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
      ...(data.pun != null && { pun: String(data.pun) }),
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
      if (apiKey) {
        headers.Authorization = `Bearer ${atob(apiKey)}`;
      }

      params.append('query', settings.query || 'nature');
      params.append('orientation', settings.orientation || 'landscape');
      params.append('per_page', '80');
      params.append('page', randomPage(5));

      break;

    case 'pixabay':
      if (apiKey) {
        params.append('key', atob(apiKey));
      }

      params.append('q', settings.query || 'nature');

      if (settings.category) {
        params.append('category', settings.category);
      }

      params.append('image_type', 'photo');
      params.append('orientation', 'horizontal');
      params.append('safesearch', 'true');
      params.append('per_page', '200');
      params.append('page', randomPage(3));

      break;

    case 'flickr':
      if (apiKey) {
        params.append('api_key', atob(apiKey));
      }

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

    if (setting.secure && value) {
      value = atob(value);
    }

    if (setting.key === 'quality' && value === 'low') {
      value = 'datasaver';
    }

    if (value !== undefined && value !== null && value !== '') {
      params.append(setting.key, value);
    }
  }
}

const atOnce = ({ api_provider, direct_api }: MarketplaceItem) => {
  return direct_api ? undefined : AT_ONCE[api_provider ?? ''];
};

async function fetchFromProvider(packId: string, pack: MarketplaceItem, settings: Settings) {
  if (!pack.api_endpoint) {
    console.error(`Pack ${packId} has no api_endpoint defined`);
    return null;
  }

  try {
    const params = new URLSearchParams();
    const headers: Record<string, string> = {};
    let apiKey: string | null = null;

    if (pack.direct_api) {
      apiKey = directParams(pack, settings, params, headers);
    } else {
      schemaParams(pack, settings, params);

      if (pack.api_provider === 'unsplash' && settings.topics) {
        params.set('topics', settings.topics);
      }

      if (atOnce(pack)) {
        params.set('count', String(atOnce(pack)));
      }
    }

    const response = await fetch(`${pack.api_endpoint}?${params}`, { headers });

    if (!response.ok) {
      if (response.status === 429) {
        console.warn(`${pack.api_provider} rate limit hit`);
      }

      throw new Error(`API error: ${response.status}`);
    }

    const data: Json = await response.json();
    const parser = responseParser[pack.api_provider ?? ''] || (responseParser.default as Parser);

    const key = apiKey ? atob(apiKey) : null;

    return Array.isArray(data)
      ? await Promise.all(data.map((photo: Json) => parser(photo, params, key)))
      : await parser(data, params, key);
  } catch (error) {
    console.error(`Fetch from ${pack.api_provider} failed:`, error);
    return null;
  }
}

const photoUrl = (photo: Photo) => {
  return typeof photo.url === 'string' ? photo.url : (photo.url?.default ?? '');
};

async function listedPhotos(pack: MarketplaceItem, settings: Settings) {
  try {
    if (!pack.photo_map) {
      return await fetchCustomPhotos(pack.api_endpoint ?? '');
    }

    const params = new URLSearchParams();

    schemaParams(pack, settings, params);
    return await fetchMappedPhotos(pack, params);
  } catch (error) {
    console.error(`Fetch from ${pack.name} failed:`, error);
    return null;
  }
}

async function fetchSeveral(id: string, pack: MarketplaceItem, settings: Settings) {
  const ask = () => fetchFromProvider(id, pack, settings);

  if (!atOnce(pack)) {
    return (await Promise.all(Array.from({ length: REQUESTS }, ask))).flat();
  }

  const first = await ask();

  if (!first || Array.isArray(first)) {
    return first ?? [];
  }

  const others = await Promise.all(Array.from({ length: REQUESTS - 1 }, ask));

  return [first, ...others.flat()];
}

const refreshing = new Set<string>();

export async function refreshAPIPackCache(id: string) {
  const pack = getLibrary().installed.find((item) => item.id === id);

  if (!pack?.api_enabled || refreshing.has(id)) {
    return false;
  }

  refreshing.add(id);

  try {
    const settings = getLibrary().packSettings[id] ?? {};
    const listed = pack.api_provider === 'custom' || pack.photo_map !== undefined;

    const results = listed
      ? ((await listedPhotos(pack, settings)) ?? [])
      : await fetchSeveral(id, pack, settings);

    const seen = new Set<string>();
    const photos = results.filter((photo): photo is Photo => {
      if (!photo || seen.has(photoUrl(photo))) {
        return false;
      }

      seen.add(photoUrl(photo));
      return true;
    });

    if (!photos.length) {
      console.warn(`No photos fetched for pack ${id}`);
    }

    backgroundState.setState(({ packCache }) => {
      const kept = photos.length ? photos : (packCache[id]?.photos ?? []);

      return { packCache: { ...packCache, [id]: { photos: kept, fetchedAt: Date.now() } } };
    });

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
  const unseen = photos.filter((photo) => !recent.includes(sameEachTime(photoUrl(photo))));

  return atOnce(pack) !== undefined && photos.length > REQUESTS && unseen.length < FEW_LEFT;
}

export function refreshStaleAPIPacks() {
  const library = getLibrary();
  const { packCache } = backgroundState.getState();

  for (const pack of library.installed) {
    if (!pack.id || !pack.api_enabled || !isPackEnabled(pack, library)) {
      continue;
    }

    if (pack.requires_api_key && !library.packSettings[pack.id]?.api_key) {
      continue;
    }

    const cached = packCache[pack.id];
    const interval = (pack.cache_refresh_interval ?? 0) * 1000 || DEFAULT_CACHE_REFRESH_INTERVAL;

    const enough = pack.photo_map || pack.api_provider === 'custom' ? 1 : REQUESTS;

    const age = Date.now() - (cached?.fetchedAt ?? 0);
    const short = !cached || cached.photos.length < enough;

    if (short || age > interval || (age > REFILL_INTERVAL && runningOut(pack, cached.photos))) {
      refreshAPIPackCache(pack.id).catch((error) =>
        console.error(`Failed to refresh ${pack.id}:`, error),
      );
    }
  }
}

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
      pack_name: pack.display_name || pack.name,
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
