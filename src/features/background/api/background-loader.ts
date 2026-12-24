import { API_URL } from '@/config/constants';
import { isDue } from '@/lib/frequency-manager';
import { getSetting } from '@/lib/settings';
import { dayPartOf } from '@/utils/day-part';

import {
  getAllBackgroundsWithMetadata,
  getBackground,
  type CustomBackground,
} from '@/features/background/api/custom-background-db';
import { nextInOrder } from '@/features/background/api/custom-order';
import { isHidden } from '@/features/background/api/hidden-photos';
import { getOfflineImage } from '@/features/background/api/offline-image';
import {
  buildPhotoPool,
  refreshStaleAPIPacks,
  type PoolPhoto,
} from '@/features/background/api/photo-pack-api';
import { supportsAVIF } from '@/features/background/media/avif-support';
import { randomColourStyleBuilder } from '@/features/background/media/random-colour';
import videoCheck from '@/features/background/media/video-check';
import { backgroundState, type BackgroundData } from '@/features/background/state';
import { getProxiedImageUrl, withoutProxy } from '@/features/marketplace/api/image-proxy';
import { isPackActive } from '@/features/marketplace/library';

export type { BackgroundData } from '@/features/background/state';

const RECENT_LIMIT = 20;

const pick = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)]!;

function pickFresh<T>(items: T[], key: (item: T) => string) {
  const { recent } = backgroundState.getState();
  const fresh = items.filter((item) => !recent.includes(key(item)));

  return pick(fresh.length ? fresh : items);
}

const remember = (key: string) => {
  return backgroundState.setState((state) => ({
    recent: [key, ...state.recent.filter((item) => item !== key)].slice(0, RECENT_LIMIT),
  }));
};

const mueSlug = (name: string) => name.toLowerCase().replace(/\s+/g, '-');

async function apiImage(): Promise<BackgroundData | null> {
  const exclude = getSetting('background.exclude').filter((key) => /^\d+$/.test(key));

  try {
    const accept = `application/json, ${(await supportsAVIF()) ? 'image/avif' : 'image/webp'}`;
    const response = await fetch(`${API_URL}/images/random?quality=high&exclude=${exclude}`, {
      headers: { accept },
    });

    const data = await response.json();

    return {
      url: data.file,
      type: 'api',
      photoInfo: {
        hidden: false,
        category: data.category,
        credit: data.photographer,
        location: data.location?.name,
        camera: data.camera,
        url: data.file,
        photographerURL: data.photographer
          ? `https://mue.photos/@${mueSlug(data.photographer)}`
          : undefined,
        photoURL: data.id ? `https://mue.photos/p/${data.id}` : undefined,
        latitude: data.location?.latitude,
        longitude: data.location?.longitude,
        views: data.views ?? 0,
        downloads: data.downloads ?? 0,
        likes: data.likes ?? 0,
        description: data.description,
        colour: data.colour,
        blur_hash: data.blur_hash,
        id: data.id,
        pun: data.pun == null ? undefined : String(data.pun),
        source: 'mue',
      },
    };
  } catch (error) {
    console.error('Failed to fetch an API image:', error);
    return null;
  }
}

const photoUrl = (photo: PoolPhoto) => {
  return typeof photo.url === 'string' ? photo.url : (photo.url.default ?? '');
};

const isRemote = (url?: string) => /^https?:/.test(url ?? '');

function throughProxy(data: BackgroundData): BackgroundData {
  const fromPack = (data.type ?? data.photoInfo?.type) === 'photo_pack';

  return fromPack && !data.photoInfo?.private && !data.video
    ? { ...data, url: getProxiedImageUrl(data.url) }
    : data;
}

function toPackImage(photo: PoolPhoto): BackgroundData {
  const url = photoUrl(photo);
  const video = videoCheck(url);

  return throughProxy({
    url,
    type: 'photo_pack',
    ...(video && { video }),
    photoInfo: {
      hidden: false,
      credit: photo.photographer,
      location: photo.location,
      description: photo.description,
      blur_hash: photo.blur_hash || null,
      url,
      source: photo.source,
      pack_id: photo.pack_id,
      pack_name: photo.pack_name || null,
      colour: photo.colour ?? undefined,
      camera: photo.camera,
      category: photo.category,
      pun: photo.pun,
      private: photo.private,
      latitude: photo.latitude,
      longitude: photo.longitude,
      photographerURL: photo.photographer_page,
      photoURL: photo.photo_page,
      attribution_config: photo.attribution_config ?? undefined,
    },
  });
}

async function photoPackImage() {
  const { waitingPack, returning } = backgroundState.getState();

  if (returning) {
    return throughProxy(returning);
  }

  const available = (only?: string) => {
    return buildPhotoPool(only).filter((photo) => {
      return !isHidden({ ...photo, url: photoUrl(photo) });
    });
  };

  const waiting = waitingPack ? available(waitingPack.id) : [];
  const pool = waiting.length ? waiting : available();

  refreshStaleAPIPacks();

  if (!pool.length) {
    return (await apiImage()) ?? getOfflineImage('photo_pack');
  }

  const photo = pickFresh(pool, photoUrl);

  remember(photoUrl(photo));
  return toPackImage(photo);
}

function forNow(backgrounds: CustomBackground[]) {
  if (!getSetting('background.dayPhotos')) {
    return backgrounds;
  }

  const folder = getSetting('background.dayFolders')[dayPartOf(new Date())];
  const matching = backgrounds.filter((background) => folder && background.folder === folder);

  return matching.length ? matching : backgrounds;
}

export function isBackgroundDue() {
  const { startTime } = backgroundState.getState();

  const isOtherPart =
    getSetting('background.type') === 'custom' &&
    getSetting('background.dayPhotos') &&
    dayPartOf(new Date(startTime)) !== dayPartOf(new Date());

  return isOtherPart || isDue(getSetting('background.frequency'), startTime);
}

async function customImage(): Promise<BackgroundData | null> {
  const all = await getAllBackgroundsWithMetadata();

  if (!all.length) {
    return null;
  }

  const backgrounds = forNow(all);

  const { next, current } = backgroundState.getState();

  const following = () => {
    return getSetting('background.customOrder') === 'sorted'
      ? nextInOrder(backgrounds, getSetting('background.customSort'), current?.id)
      : pickFresh(backgrounds, (background) => String(background.id));
  };

  const selected = all.find((background) => background.id === next) ?? following();

  remember(String(selected.id));

  return {
    id: selected.id,
    url: selected.url,
    type: 'custom',
    video: videoCheck(selected.url),
    photoInfo: { hidden: true, blur_hash: selected.blurHash || null },
  };
}

function favouriteImage(): BackgroundData | null {
  const favourite = backgroundState.getState().favourite;

  if (!favourite) {
    return null;
  }

  if (favourite.type === 'random_colour' || favourite.type === 'random_gradient') {
    return { type: 'colour', style: `background:${favourite.url}` };
  }

  const url = favourite.private ? favourite.url : withoutProxy(favourite.url);

  if (getSetting('app.offlineMode') && isRemote(url)) {
    return null;
  }

  return throughProxy({
    url,
    ...(videoCheck(url) && { video: true }),
    photoInfo: { ...favourite, url },
  });
}

async function nextBackground(): Promise<BackgroundData | null> {
  const favourite = favouriteImage();

  if (favourite) {
    return favourite;
  }

  const type = getSetting('background.type');
  const offline = getSetting('app.offlineMode');

  switch (type) {
    case 'colour':
      return { type: 'colour', style: `background: ${getSetting('background.colour')}` };
    case 'random_colour':
    case 'random_gradient':
      return randomColourStyleBuilder(type);
    case 'custom': {
      const image = await customImage();

      return offline && image && !image.url?.startsWith('data:')
        ? getOfflineImage('custom')
        : image;
    }
    default:
      return offline ? getOfflineImage('photo_pack') : photoPackImage();
  }
}

const storable = (data: BackgroundData): BackgroundData => {
  return data.type === 'custom' ? { ...data, url: undefined } : data;
};

type Show = (data: BackgroundData | null) => Promise<boolean>;

export async function loadBackground(show: Show = () => Promise.resolve(true)) {
  const source = getSetting('background.type');
  const data = await nextBackground();

  if (await show(data)) {
    backgroundState.setState({
      current: data && { ...storable(data), source },
      startTime: Date.now(),
      next: null,
      returning: null,
      waitingPack: null,
    });
  }

  return data;
}

export function shouldReplaceOnOpen() {
  const { current, waitingPack } = backgroundState.getState();
  const type = getSetting('background.type');
  const pack = current?.photoInfo?.pack_id;

  return (
    !current ||
    (getSetting('app.offlineMode') && isRemote(current.url)) ||
    type === 'colour' ||
    current.source !== type ||
    isBackgroundDue() ||
    (waitingPack !== null && type === 'photo_pack') ||
    (typeof pack === 'string' && !isPackActive(pack))
  );
}

export async function restoreBackground(): Promise<BackgroundData | null> {
  const { current } = backgroundState.getState();

  if (!current || current.type !== 'custom' || current.id === undefined) {
    return current && throughProxy(current);
  }

  const stored = await getBackground(current.id);

  return stored ? { ...current, url: stored.url } : null;
}
