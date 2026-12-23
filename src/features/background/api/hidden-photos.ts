import { t } from '@/lib/i18n';
import { getSetting, setSetting } from '@/lib/settings';
import { requestNewBackground } from '@/lib/ui';
import { undoToast } from '@/lib/undo-toast';

import type { Photo } from '@/features/background/api/photo-pack-api';
import { locationName, type Info } from '@/features/background/components/photo-info';
import { backgroundState, shownBackground, type HiddenPhoto } from '@/features/background/state';
import { getLibrary } from '@/features/marketplace/library';
import { postEvent } from '@/features/stats/api/stats';

const LIMIT = 50;

type Keyed = { pun?: unknown; url?: unknown; original?: unknown; category?: unknown };

const isKey = (key: unknown): key is string => {
  return typeof key === 'string' && key !== '' && !/^(data|blob):/.test(key);
};

export const photoKey = ({ pun, original, url }: Keyed) => [pun, original, url].find(isKey);

export const isHidden = (photo: Keyed, hidden = getSetting('background.exclude')) => {
  return [photo.pun, photo.original, photo.url, photo.category].some(
    (key) => isKey(key) && hidden.includes(key),
  );
};

export function showPhotosAgain(keys: string[]) {
  const before = getSetting('background.exclude');
  const details = backgroundState.getState().hidden;

  setSetting(
    'background.exclude',
    before.filter((key) => !keys.includes(key)),
  );

  backgroundState.setState({
    hidden: Object.fromEntries(Object.entries(details).filter(([key]) => !keys.includes(key))),
  });

  return () => {
    const current = getSetting('background.exclude');

    setSetting('background.exclude', [
      ...before.filter((key) => keys.includes(key) || current.includes(key)),
      ...current.filter((key) => !before.includes(key)),
    ]);

    backgroundState.setState(({ hidden }) => ({ hidden: { ...details, ...hidden } }));
  };
}

export function hidePhoto(info: Info) {
  const key = photoKey(info);

  if (!key) {
    return undefined;
  }

  const { favourite, hidden } = backgroundState.getState();
  const { data: shown = null } = shownBackground.getState();
  const keys = [...getSetting('background.exclude').filter((item) => item !== key), key];
  const kept = keys.slice(-LIMIT);

  const details: HiddenPhoto = {
    url: [info.original, info.url].find(isKey),
    title: locationName(info.location) || info.description,
    credit: info.credit,
  };

  backgroundState.setState({
    favourite: null,
    hidden: Object.fromEntries(
      Object.entries({ ...hidden, [key]: details }).filter(([item]) => kept.includes(item)),
    ),
  });

  setSetting('background.exclude', kept);

  return () => {
    showPhotosAgain([key]);

    backgroundState.setState((state) => ({
      favourite: state.favourite ?? favourite,
      returning: shown,
    }));

    requestNewBackground();
  };
}

export function hideWithUndo(info: Info) {
  const undo = hidePhoto(info);

  if (undo) {
    undoToast(t('toasts.photo_hidden'), undo);
    postEvent('feature', 'Background hidden');
  }
}

const addressOf = ({ url }: Photo) => (typeof url === 'string' ? url : url?.default);

const fromPacks = (key: string): HiddenPhoto | undefined => {
  const stored = getLibrary().installed.flatMap(({ type, photos }) =>
    type === 'photos' ? ((photos ?? []) as Photo[]) : [],
  );

  const fetched = Object.values(backgroundState.getState().packCache).flatMap(
    ({ photos }) => photos,
  );

  const photo = [...stored, ...fetched].find((item) => item.pun === key || addressOf(item) === key);

  return (
    photo && {
      url: addressOf(photo),
      title: locationName(photo.location) || photo.description,
      credit: photo.photographer,
    }
  );
};

export type HiddenEntry = HiddenPhoto & { key: string; kind: 'photo' | 'category' };

export function describeHidden(key: string, details?: HiddenPhoto): HiddenEntry {
  const known = details ?? fromPacks(key);

  if (known) {
    return { ...known, key, kind: 'photo' };
  }

  if (/^https?:/.test(key)) {
    return { key, kind: 'photo', url: key };
  }

  return { key, kind: /^\d+$/.test(key) ? 'photo' : 'category' };
}

export function thumbnailUrl(url: string) {
  if (url.startsWith('https://cdn.muetab.com/img/')) {
    return url.replace(/\/img\/[^/]+\//, '/img/hd/');
  }

  if (url.startsWith('https://images.unsplash.com/')) {
    const small = new URL(url);

    small.searchParams.set('w', '400');
    return small.href;
  }

  return url;
}
