import type { Photo } from '@/features/background/api/photo-pack-api';
import { install } from '@/features/marketplace/api/install';
import { getLibrary } from '@/features/marketplace/library';

const PHOTO_KEYS = [
  'file',
  'hdurl',
  'download_url',
  'largeImageURL',
  'full',
  'original',
  'large',
  'regular',
  'image_url',
  'imageUrl',
  'image',
  'img',
  'urls',
  'src',
  'path',
  'url',
  'message',
];

const CREDIT_KEYS = ['photographer', 'author', 'artist', 'artist_name', 'user', 'copyright'];
const MAX_PHOTOS = 50;
const LOAD_TIMEOUT = 15_000;

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

function address(value: unknown, base: string): string | undefined {
  if (typeof value === 'string') {
    return /^(https?:\/\/|\/)/i.test(value) && URL.canParse(value, base)
      ? new URL(value, base).href
      : undefined;
  }

  if (!isObject(value)) {
    return undefined;
  }

  return PHOTO_KEYS.map((key) => address(value[key], base)).find(Boolean);
}

function credit(data: Json) {
  const names = CREDIT_KEYS.map((key) => {
    const value = data[key];

    return isObject(value) ? value.name : value;
  });

  return names.find((name): name is string => typeof name === 'string' && name.trim() !== '');
}

export function photosIn(data: unknown, base: string): Photo[] {
  if (Array.isArray(data)) {
    return data.flatMap((item) => photosIn(item, base));
  }

  const url = address(data, base);

  if (url) {
    return [{ url: { default: url }, photographer: isObject(data) ? credit(data) : undefined }];
  }

  return isObject(data)
    ? Object.values(data)
        .filter((value) => typeof value === 'object')
        .flatMap((value) => photosIn(value, base))
    : [];
}

export async function fetchCustomPhotos(endpoint: string): Promise<Photo[]> {
  let response: Response;

  try {
    response = await fetch(endpoint, { cache: 'no-store' });
  } catch {
    return [{ url: { default: endpoint } }];
  }

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  const base = response.url || endpoint;

  if (response.headers.get('content-type')?.startsWith('image/')) {
    await response.body?.cancel();

    return [{ url: { default: base } }];
  }

  return photosIn(await response.json(), base).slice(0, MAX_PHOTOS);
}

const loads = (url: string) => {
  return new Promise<boolean>((resolve) => {
    const image = new Image();
    const timer = setTimeout(() => resolve(false), LOAD_TIMEOUT);

    const finish = (loaded: boolean) => {
      clearTimeout(timer);
      resolve(loaded);
    };

    image.onload = () => finish(true);
    image.onerror = () => finish(false);
    image.src = url;
  });
};

export async function givesPhotos(endpoint: string) {
  try {
    const [photo] = await fetchCustomPhotos(endpoint);
    const url = typeof photo?.url === 'string' ? photo.url : photo?.url.default;

    return url !== undefined && (await loads(url));
  } catch (error) {
    console.error('Could not read the photo API:', error);
    return false;
  }
}

export const isNameTaken = (name: string) => {
  return getLibrary().installed.some((pack) => pack.name === name);
};

export function addPhotoAPI(name: string, endpoint: string) {
  return install(
    'photos',
    {
      id: `photo-api-${Date.now().toString(36)}`,
      name,
      type: 'photos',
      api_enabled: true,
      api_provider: 'custom',
      api_endpoint: endpoint,
    },
    { sideload: true },
  );
}
