import { API_URL } from '@/config/constants';
import { isDue } from '@/lib/frequency-manager';
import { getSetting } from '@/lib/settings';

import { isMeantForNow, slotNow } from '@/features/background/api/match/photo-match';
import {
  getAllBackgrounds,
  getBackground,
  type CustomBackground,
} from '@/features/background/api/own-photos/custom-background-db';
import { nextInOrder } from '@/features/background/api/own-photos/custom-order';
import { sameEachTime } from '@/features/background/api/packs/photo-address';
import {
  buildPhotoPool,
  refreshStaleAPIPacks,
  type PoolPhoto,
} from '@/features/background/api/packs/photo-pack-api';
import { isHidden } from '@/features/background/api/shown/hidden-photos';
import { getOfflineImage } from '@/features/background/api/shown/offline-image';
import { supportsAVIF } from '@/features/background/media/files/avif-support';
import videoCheck, { isVideo } from '@/features/background/media/files/video-check';
import { randomColourStyleBuilder } from '@/features/background/media/look/random-colour';
import { backgroundState, type BackgroundData } from '@/features/background/state';
import { getProxiedImageUrl, withoutProxy } from '@/features/marketplace/api/images/image-proxy';
import { isPackActive } from '@/features/marketplace/library';

export type { BackgroundData } from '@/features/background/state';

const RECENT_LIMIT = 20;

const pick = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)]!;

function pickFresh<T>(items: T[], key: (item: T) => string) {
  const { recent } = backgroundState.getState();
  const age = (item: T) => recent.indexOf(key(item));
  const fresh = items.filter((item) => age(item) === -1);

  if (fresh.length) {
    return pick(fresh);
  }

  const oldestFirst = items.toSorted((a, b) => age(b) - age(a));

  return pick(oldestFirst.slice(0, Math.ceil(items.length / 2)));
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

  const choice = slotNow()?.choice;
  const waiting = waitingPack ? available(waitingPack.id) : [];
  const chosen = choice && !waiting.length ? available(choice) : waiting;
  const pool = chosen.length ? chosen : available();

  refreshStaleAPIPacks();

  if (!pool.length) {
    return (await apiImage()) ?? getOfflineImage('photo_pack');
  }

  const keyOf = (photo: PoolPhoto) => sameEachTime(photoUrl(photo));
  const photo = pickFresh(pool, keyOf);

  remember(keyOf(photo));
  return toPackImage(photo);
}

function forNow(backgrounds: CustomBackground[]) {
  const folder = slotNow()?.choice;
  const matching = backgrounds.filter((background) => folder && background.folder === folder);

  return matching.length ? matching : backgrounds;
}

export function isBackgroundDue() {
  const { startTime, current } = backgroundState.getState();

  return (
    !isMeantForNow(current?.chosenFor, startTime) ||
    isDue(getSetting('background.frequency'), startTime)
  );
}

const addressOf = ({ file, url }: CustomBackground) => (file ? URL.createObjectURL(file) : url);

const toCustomImage = (background: CustomBackground): BackgroundData => ({
  id: background.id,
  url: addressOf(background),
  type: 'custom',
  video: isVideo(background),
  photoInfo: { hidden: true, blur_hash: background.blurHash || null },
});

async function customImage(): Promise<BackgroundData | null> {
  const all = await getAllBackgrounds();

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

  return toCustomImage(selected);
}

async function favouriteImage(): Promise<BackgroundData | null> {
  const favourite = backgroundState.getState().favourite;

  if (!favourite) {
    return null;
  }

  if (favourite.type === 'random_colour' || favourite.type === 'random_gradient') {
    return { type: 'colour', style: `background:${favourite.url}` };
  }

  if (favourite.image !== undefined) {
    const image = await getBackground(favourite.image);

    return image ? toCustomImage(image) : null;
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
  const favourite = await favouriteImage();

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

      return offline && isRemote(image?.url) ? getOfflineImage('custom') : image;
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
  const chosenFor = slotNow()?.slot;
  const next = await nextBackground();
  const data = next && chosenFor ? { ...next, chosenFor } : next;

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

  return stored ? { ...current, url: addressOf(stored) } : null;
}
