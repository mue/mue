import { API_URL } from '@/config/constants';
import { isDue } from '@/lib/frequency-manager';
import { getSetting } from '@/lib/settings';
import { same } from '@/utils/values/same';

import { isMeantForNow, matchNow } from '@/features/background/api/match/photo-match';
import {
  getAllBackgrounds,
  getBackground,
  type CustomBackground,
} from '@/features/background/api/own-photos/custom-background-db';
import { nextInOrder } from '@/features/background/api/own-photos/custom-order';
import { refreshStaleAPIPacks } from '@/features/background/api/packs/pack-cache';
import { addressOf, withoutToken } from '@/features/background/api/packs/photo';
import { buildPhotoPool, type PoolPhoto } from '@/features/background/api/packs/photo-pool';
import { isHidden } from '@/features/background/api/shown/hidden-photos';
import { getOfflineImage } from '@/features/background/api/shown/offline-image';
import { historyWith, without } from '@/features/background/api/shown/photo-steps';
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

function readied() {
  const { prepared } = backgroundState.getState();

  return prepared?.source === getSetting('background.type') ? prepared : null;
}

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

const isRemote = (url?: string) => /^https?:/.test(url ?? '');

function throughProxy(data: BackgroundData): BackgroundData {
  const fromPack = (data.type ?? data.photoInfo?.type) === 'photo_pack';

  return fromPack && !data.photoInfo?.private && !data.video
    ? { ...data, url: getProxiedImageUrl(data.url) }
    : data;
}

function toPackImage(photo: PoolPhoto): BackgroundData {
  const url = addressOf(photo);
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
      pack_name: photo.pack_name,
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

const keyOf = (photo: PoolPhoto) => withoutToken(addressOf(photo));

async function photoPackImage(ahead: boolean) {
  const { waitingPack } = backgroundState.getState();

  const available = (only?: string) => {
    return buildPhotoPool(only).filter((photo) => {
      return !isHidden({ ...photo, url: addressOf(photo) });
    });
  };

  const choice = matchNow()?.choice;
  const waiting = waitingPack ? available(waitingPack.id) : [];
  const chosen = choice && !waiting.length ? available(choice) : waiting;
  const pool = chosen.length ? chosen : available();

  if (!ahead) {
    refreshStaleAPIPacks();
  }

  if (!pool.length) {
    return ahead ? null : ((await apiImage()) ?? getOfflineImage('photo_pack'));
  }

  const ready = withoutToken(readied()?.photoInfo?.url ?? '');

  return toPackImage(pool.find((photo) => keyOf(photo) === ready) ?? pickFresh(pool, keyOf));
}

function forNow(backgrounds: CustomBackground[]) {
  const folder = matchNow()?.choice;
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

const ownAddress = ({ file, url }: CustomBackground) => (file ? URL.createObjectURL(file) : url);

const toCustomImage = (background: CustomBackground, ahead = false): BackgroundData => ({
  id: background.id,
  url: ahead ? background.url : ownAddress(background),
  type: 'custom',
  video: isVideo(background),
  photoInfo: { hidden: true, blur_hash: background.blurHash || null },
});

async function customImage(ahead: boolean): Promise<BackgroundData | null> {
  const all = await getAllBackgrounds();

  if (!all.length) {
    return null;
  }

  const backgrounds = forNow(all);

  const { next, current } = backgroundState.getState();

  const following = () => {
    if (getSetting('background.customOrder') === 'sorted') {
      return nextInOrder(backgrounds, getSetting('background.customSort'), current?.id);
    }

    const ready = readied()?.id;

    return (
      backgrounds.find(({ id }) => id === ready) ?? pickFresh(backgrounds, ({ id }) => String(id))
    );
  };

  const selected = all.find((background) => background.id === next) ?? following();

  return toCustomImage(selected, ahead);
}

async function favouriteImage(ahead: boolean): Promise<BackgroundData | null> {
  const favourite = backgroundState.getState().favourite;

  if (!favourite) {
    return null;
  }

  if (favourite.type === 'random_colour' || favourite.type === 'random_gradient') {
    return { type: 'colour', style: `background:${favourite.url}` };
  }

  if (favourite.image !== undefined) {
    const image = await getBackground(favourite.image);

    return image ? toCustomImage(image, ahead) : null;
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

async function returningImage(ahead: boolean): Promise<BackgroundData | null> {
  const { returning } = backgroundState.getState();
  const type = getSetting('background.type');

  if (!returning || (returning.source ?? type) !== type) {
    return null;
  }

  if (returning.id !== undefined) {
    const image = await getBackground(returning.id);

    return image ? toCustomImage(image, ahead) : null;
  }

  return getSetting('app.offlineMode') && isRemote(returning.url) ? null : throughProxy(returning);
}

function offlineImage(type: string) {
  const ready = readied();

  return ready?.photoInfo?.offline ? ready : getOfflineImage(type);
}

async function nextBackground(ahead = false): Promise<BackgroundData | null> {
  const favourite = await favouriteImage(ahead);

  if (favourite) {
    return favourite;
  }

  const returning = await returningImage(ahead);

  if (returning) {
    return returning;
  }

  const type = getSetting('background.type');
  const offline = getSetting('app.offlineMode');

  switch (type) {
    case 'colour':
      return { type: 'colour', style: `background: ${getSetting('background.colour')}` };
    case 'random_colour':
    case 'random_gradient':
      return readied() ?? randomColourStyleBuilder(type);
    case 'custom': {
      const image = await customImage(ahead);

      return offline && isRemote(image?.url) ? offlineImage('custom') : image;
    }
    default:
      return offline ? offlineImage('photo_pack') : photoPackImage(ahead);
  }
}

const storable = (data: BackgroundData): BackgroundData => {
  return data.type === 'custom' ? { ...data, url: undefined } : data;
};

export async function prepareBackground() {
  const { favourite, prepared, returning } = backgroundState.getState();
  const source = getSetting('background.type');
  const next = await nextBackground(true);

  if (returning) {
    return next;
  }

  const kept = next && !favourite ? { ...next, source } : null;

  if (!same(kept, prepared)) {
    backgroundState.setState({ prepared: kept });
  }

  return next;
}

function markUsed(data: BackgroundData | null) {
  const { favourite, returning } = backgroundState.getState();
  const own = data?.type === 'custom' && data.id !== undefined ? String(data.id) : undefined;
  const address = data?.type === 'photo_pack' ? data.photoInfo?.url : undefined;
  const key = own ?? (address && withoutToken(address));

  if (!returning) {
    backgroundState.setState({ prepared: null });
  }

  if (key && !favourite) {
    remember(key);
  }
}

function forgetBroken(broken: BackgroundData | null) {
  backgroundState.setState(({ returning, history }) => {
    return broken && returning === broken
      ? { returning: null, history: without(history, broken) }
      : {};
  });
}

type Show = (data: BackgroundData | null) => Promise<boolean>;

export async function loadBackground(show: Show = () => Promise.resolve(true)) {
  const source = getSetting('background.type');
  const chosenFor = matchNow()?.moment;
  const next = await nextBackground();
  const data = next && chosenFor ? { ...next, chosenFor } : next;

  markUsed(next);

  const { returning } = backgroundState.getState();

  const shown = await show(data).catch((error: Error) => {
    if (error.name !== 'AbortError') {
      forgetBroken(returning);
    }

    throw error;
  });

  if (shown) {
    const current = data && { ...storable(data), source };

    backgroundState.setState((state) => ({
      current,
      history:
        current && !state.favourite && source !== 'colour'
          ? historyWith(state.history, state.current, current, returning !== null)
          : state.history,
      startTime: Date.now(),
      next: null,
      returning: null,
      waitingPack: null,
    }));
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

  return stored ? { ...current, url: ownAddress(stored) } : null;
}
