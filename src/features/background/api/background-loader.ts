import variables from '@/config/variables';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { QueueManager } from '@/lib/background-queue';
import {
  getAllBackgroundsWithMetadata,
  type CustomBackground,
} from '@/features/background/api/custom-background-db';
import { safeParseJSON } from '@/lib/json-storage';
import { getProxiedImageUrl } from '@/features/marketplace/api/image-proxy';
import { supportsAVIF } from '@/features/background/api/avif-support';
import { getOfflineImage } from '@/features/background/api/offline-image';
import {
  buildPhotoPool,
  checkAndRefreshAPIPacks,
  type PoolPhoto,
} from '@/features/background/api/photo-pack-api';
import { randomColourStyleBuilder } from '@/features/background/api/random-colour';
import type { PhotoInfo } from '@/features/background/api/transition';
import videoCheck from '@/features/background/api/video-check';

export type BackgroundData = {
  id?: number;
  url?: string;
  style?: string;
  type?: string;
  currentAPI?: string;
  video?: boolean;
  photoInfo?: PhotoInfo;
};

type ApiImage = BackgroundData & { url: string; currentAPI: string; photoInfo: PhotoInfo };
type PackImage = BackgroundData & { url: string; photoInfo: PhotoInfo };

const pick = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)];
const shuffle = <T>(items: T[]) => items.sort(() => Math.random() - 0.5);

function saveCurrent(data: unknown) {
  try {
    localStorage.setItem('currentBackground', JSON.stringify(data));
  } catch (error) {
    console.warn('Could not save currentBackground to localStorage:', error);
  }
}

function apiUrl(api: string, excludedPun: string | null, unsplashExclude: string[]) {
  const quality = localStorage.getItem('apiQuality') || 'high';
  const categories = safeParseJSON('apiCategories', localStorage.getItem('apiCategories'));
  const excludes = [
    ...(safeParseJSON<string[]>('backgroundExclude', []) ?? []),
    ...(excludedPun ? [excludedPun] : []),
  ];
  const baseURL = `${variables.constants.API_URL}/images`;

  if (api !== 'unsplash' && api !== 'pexels') {
    return `${baseURL}/random?categories=${categories || ''}&quality=${quality}&exclude=${excludes}`;
  }

  const collection = localStorage.getItem('unsplashCollections');
  const filter = collection ? `collections=${collection}` : `categories=${categories || ''}`;
  const exclude =
    api === 'unsplash' && unsplashExclude.length > 0
      ? `&exclude=${encodeURIComponent(unsplashExclude.join(','))}`
      : '';
  return `${baseURL}/unsplash?${filter}&quality=${quality}${exclude}`;
}

const mueSlug = (name: string) => name.toLowerCase().replace(/\s+/g, '-');

export async function fetchAPIImageData(
  excludedPun: string | null = null,
  excludedUnsplashIds: (string | undefined)[] = [],
  forcedAPI: string | null = null,
): Promise<ApiImage | null> {
  const api = forcedAPI || localStorage.getItem('backgroundAPI') || 'mue';
  const recent = safeParseJSON<string[]>('unsplashRecentPhotoIds', []) ?? [];
  const unsplashExclude = Array.from(
    new Set([...excludedUnsplashIds.filter(Boolean), ...recent.filter(Boolean)]),
  ).slice(-30) as string[];

  try {
    const accept = `application/json, ${(await supportsAVIF()) ? 'image/avif' : 'image/webp'}`;
    const response = await fetch(apiUrl(api, excludedPun, unsplashExclude), {
      headers: { accept },
    });
    const data = await response.json();

    const parsed: ApiImage = {
      url: data.file,
      type: 'api',
      currentAPI: api,
      photoInfo: {
        hidden: false,
        category: data.category,
        credit: data.photographer,
        location: data.location.name,
        camera: data.camera,
        url: data.file,
        photographerURL:
          api === 'unsplash'
            ? data.photographer_page
            : api === 'mue' && data.photographer
              ? `https://mue.photos/${mueSlug(data.photographer)}`
              : undefined,
        photoURL:
          api === 'unsplash'
            ? data.photo_page
            : api === 'mue' && data.id
              ? `https://mue.photos/p/${data.id}`
              : undefined,
        latitude: data.location.latitude,
        longitude: data.location.longitude,
        views: data.views ?? 0,
        downloads: data.downloads ?? 0,
        likes: data.likes ?? data.hearts ?? 0,
        description: data.description,
        colour: data.colour,
        blur_hash: data.blur_hash,
        id: data.id,
        pun: data.pun,
        source: api,
      },
    };

    if (api === 'unsplash' && data.id) {
      try {
        localStorage.setItem(
          'unsplashRecentPhotoIds',
          JSON.stringify([...unsplashExclude, data.id].slice(-30)),
        );
      } catch (error) {
        console.warn('Could not update unsplashRecentPhotoIds in localStorage:', error);
      }
    }

    return parsed;
  } catch (error) {
    console.error('Failed to fetch API image:', error);
    return null;
  }
}

function getColourBackground(): BackgroundData {
  return {
    type: 'colour',
    style: `background: ${localStorage.getItem('customBackgroundColour') || 'rgb(0,0,0)'}`,
  };
}

async function prefetchAPIImages(
  queue: QueueManager<ApiImage>,
  current: ApiImage,
  currentQueue: ApiImage[],
) {
  const excludedPuns = [
    current.photoInfo.pun,
    ...currentQueue.map((img) => img.photoInfo?.pun).filter(Boolean),
  ];
  const excludedIds = [
    current.photoInfo?.id,
    ...currentQueue.map((img) => img.photoInfo?.id).filter(Boolean),
  ] as (string | undefined)[];

  const images = await Promise.all(
    Array.from({ length: queue.getSpaceNeeded() }, (_, i) =>
      fetchAPIImageData(
        excludedPuns[i] || current.photoInfo.pun || null,
        excludedIds.slice(0, i + 1),
        current.currentAPI,
      ),
    ),
  );

  const seen = new Set<unknown>();
  const valid = images.filter((image): image is ApiImage => {
    if (!image) return false;
    const key = image.photoInfo?.id || image.url;
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (valid.length > 0) queue.push(valid);
}

async function getAPIBackground(offline: boolean, forcedAPI: string | null = null) {
  if (offline) return getOfflineImage('api');

  const queue = new QueueManager<ApiImage>('imageQueue', 5);
  const cachedQueue = queue.getQueue();
  const data =
    cachedQueue.length > 0 ? queue.shift() : await fetchAPIImageData(null, [], forcedAPI);

  if (!data) return getOfflineImage('api');

  saveCurrent(data);

  if (queue.needsPrefetch()) {
    prefetchAPIImages(queue, data, cachedQueue).catch((error) =>
      console.error('Failed to prefetch API images:', error),
    );
  }

  return data;
}

async function getCustomBackground(offline: boolean): Promise<BackgroundData | null> {
  let backgrounds: CustomBackground[] = await getAllBackgroundsWithMetadata();

  if (backgrounds.length === 0) {
    const urls = safeParseJSON<string[]>('customBackground', []) ?? [];
    backgrounds = urls.map((url) => ({ url }));
  }

  if (backgrounds.length === 0) return null;

  const queue = new QueueManager<number | undefined>('customQueue', 3);
  const cachedQueue = queue.getQueue();
  const queuedId = cachedQueue.length > 0 ? queue.shift() : undefined;
  const selected =
    (cachedQueue.length > 0 && backgrounds.find((bg) => bg.id === queuedId)) || pick(backgrounds);

  if (!selected) return null;

  const data = {
    id: selected.id,
    url: selected.url,
    type: 'custom',
    video: videoCheck(selected.url),
    photoInfo: { hidden: true, blur_hash: selected.blurHash || null },
  };

  if (offline && !data.url.startsWith('data:')) return getOfflineImage('custom');

  saveCurrent({ type: 'custom', video: data.video, photoInfo: data.photoInfo });

  if (queue.needsPrefetch()) {
    const currentIds = [selected.id, ...cachedQueue];
    const available = backgrounds.filter((bg) => !currentIds.includes(bg.id));
    const next: (number | undefined)[] = [];
    for (let i = 0; i < queue.getSpaceNeeded() && available.length > 0; i++) {
      const random = pick(available) as CustomBackground;
      next.push(random.id);
      available.splice(available.indexOf(random), 1);
    }
    if (next.length > 0) queue.push(next);
  }

  return data;
}

const photoUrl = (photo: PoolPhoto) =>
  typeof photo.url === 'string' ? photo.url : (photo.url.default as string);

function toPackImage(photo: PoolPhoto): PackImage {
  const url = photoUrl(photo);
  return {
    url: getProxiedImageUrl(url),
    type: 'photo_pack',
    photoInfo: {
      hidden: false,
      credit: photo.photographer,
      location: photo.location,
      blur_hash: photo.blur_hash || null,
      url,
      source: photo.source,
      pack_id: photo.pack_id,
      pack_name: photo.pack_name || null,
      ...(photo.colour && { colour: photo.colour }),
      ...(photo.camera && { camera: photo.camera }),
      ...(photo.category && { category: photo.category }),
      ...(photo.latitude != null &&
        photo.longitude != null && { latitude: photo.latitude, longitude: photo.longitude }),
      ...(photo.photographer_page && { photographerURL: photo.photographer_page }),
      ...(photo.photo_page && { photoURL: photo.photo_page }),
      ...(photo.attribution_config ? { attribution_config: photo.attribution_config } : {}),
    },
  };
}

async function prefetchPhotoPackImages(
  queue: QueueManager<PackImage>,
  pool: PoolPhoto[],
  current: PackImage,
  currentQueue: PackImage[],
) {
  const used = [current.url, ...currentQueue.map((photo) => photo.url)];
  const available = pool.filter((photo) => {
    const url = photoUrl(photo);
    return !used.includes(url) && !used.includes(getProxiedImageUrl(url));
  });

  if (available.length === 0) return;

  queue.push(shuffle(available).slice(0, queue.getSpaceNeeded()).map(toPackImage));
  void checkAndRefreshAPIPacks();
}

function getEnabledAPIPackProvider() {
  const installed = safeParseJSON<MarketplaceItem[]>('installed', []) ?? [];
  const enabledPacks = safeParseJSON<Record<string, boolean>>('enabledPacks', {}) ?? {};

  const pack = installed.find(
    (item) =>
      item.type === 'photos' &&
      item.api_enabled &&
      !item.requires_api_key &&
      enabledPacks[item.id || item.name] !== false,
  );
  return pack?.api_provider || null;
}

function getPhotoPackBackground(offline: boolean) {
  if (offline) return getOfflineImage('photo_pack');

  const pool = buildPhotoPool();

  if (pool.length === 0) {
    checkAndRefreshAPIPacks().catch((error) =>
      console.error('Failed to refresh API packs while pool is empty:', error),
    );
    const fallbackAPI =
      getEnabledAPIPackProvider() || localStorage.getItem('backgroundAPI') || 'mue';
    console.warn(`Photo pack pool is empty, falling back to API background (${fallbackAPI})`);
    return getAPIBackground(offline, fallbackAPI);
  }

  const queue = new QueueManager<PackImage>('photoPackQueue', 5);
  const cachedQueue = queue.getQueue();
  const data = (cachedQueue.length > 0 && queue.shift()) || toPackImage(pick(pool) as PoolPhoto);

  saveCurrent(data);

  if (queue.needsPrefetch()) {
    prefetchPhotoPackImages(queue, pool, data, cachedQueue).catch((error) =>
      console.error('Failed to prefetch photo pack images:', error),
    );
  }

  return data;
}

type Favourite = { type?: string; url: string } & PhotoInfo;

export async function getBackgroundData(): Promise<BackgroundData | null> {
  const offline = localStorage.getItem('offlineMode') === 'true';

  const fav = safeParseJSON<Favourite>('favourite');
  if (fav) {
    if (fav.type === 'random_colour' || fav.type === 'random_gradient') {
      return { type: 'colour', style: `background:${fav.url}` };
    }
    return { url: fav.url, photoInfo: { ...fav, url: fav.url } };
  }

  const type = localStorage.getItem('backgroundType');

  switch (type) {
    case 'api':
      return getAPIBackground(offline);
    case 'colour':
      return getColourBackground();
    case 'random_colour':
    case 'random_gradient':
      return randomColourStyleBuilder(type);
    case 'custom':
      return getCustomBackground(offline);
    case 'photo_pack':
      return getPhotoPackBackground(offline);
    default:
      return null;
  }
}
