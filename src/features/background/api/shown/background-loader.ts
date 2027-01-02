import { isDue } from '@/lib/frequency-manager';
import { getSetting } from '@/lib/settings';
import { same } from '@/utils/values/same';

import { isMeantForNow, matchNow } from '@/features/background/api/match/photo-match';
import {
  type CustomBackground,
  getAllBackgrounds,
  getBackground,
} from '@/features/background/api/own-photos/custom-background-db';
import { nextInOrder } from '@/features/background/api/own-photos/custom-order';
import { refreshStaleAPIPacks } from '@/features/background/api/packs/pack-cache';
import { addressOf, withoutToken } from '@/features/background/api/packs/photo';
import { buildPhotoPool, type PoolPhoto } from '@/features/background/api/packs/photo-pool';
import { isHidden } from '@/features/background/api/shown/hidden-photos';
import { getOfflineImage } from '@/features/background/api/shown/offline-image';
import { photoDetail } from '@/features/background/api/shown/photo-detail';
import { historyWith, without } from '@/features/background/api/shown/photo-steps';
import videoCheck, { isVideo } from '@/features/background/media/files/video-check';
import { randomColourStyleBuilder } from '@/features/background/media/look/random-colour';
import { type BackgroundData, backgroundState } from '@/features/background/state';
import { getProxiedImageUrl, withoutProxy } from '@/features/marketplace/api/images/image-proxy';
import { isPackActive } from '@/features/marketplace/library';
import { postEvent } from '@/features/stats/api/stats';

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

const availablePhotos = (only?: string) => {
  return buildPhotoPool(only).filter((photo) => !isHidden({ ...photo, url: addressOf(photo) }));
};

async function photoPackImage(ahead: boolean) {
  const { waitingPack } = backgroundState.getState();

  const choice = matchNow()?.choice;
  const waiting = waitingPack ? availablePhotos(waitingPack.id) : [];
  const chosen = choice && !waiting.length ? availablePhotos(choice) : waiting;
  const pool = chosen.length ? chosen : availablePhotos();

  if (!ahead) {
    refreshStaleAPIPacks();
  }

  if (!pool.length) {
    return ahead ? null : getOfflineImage('photo_pack');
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

    const chosenAnew = returning === null && !backgroundState.getState().favourite;
    const detail = data?.type === 'photo_pack' ? photoDetail(data.photoInfo) : undefined;

    if (chosenAnew && detail) {
      postEvent('photo', 'Shown', detail);
    }
  }

  return data;
}

function isStandingIn() {
  const { current, favourite } = backgroundState.getState();

  return (
    current?.photoInfo?.offline === true &&
    !favourite &&
    getSetting('background.type') === 'photo_pack' &&
    !getSetting('app.offlineMode')
  );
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
    (isStandingIn() && availablePhotos().length > 0) ||
    (waitingPack !== null && type === 'photo_pack') ||
    (typeof pack === 'string' && !isPackActive(pack))
  );
}

export async function restoreBackground(
  current = backgroundState.getState().current,
): Promise<BackgroundData | null> {
  if (isStandingIn()) {
    refreshStaleAPIPacks();
  }

  if (!current || current.type !== 'custom' || current.id === undefined) {
    return current && throughProxy(current);
  }

  const stored = await getBackground(current.id);

  return stored ? { ...current, url: ownAddress(stored) } : null;
}
