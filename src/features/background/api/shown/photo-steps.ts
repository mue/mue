import { t } from '@/lib/i18n';
import { getSetting } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { requestNewBackground } from '@/lib/ui';

import { getBackground } from '@/features/background/api/own-photos/custom-background-db';
import { withoutToken } from '@/features/background/api/packs/photo';
import { isHidden } from '@/features/background/api/shown/hidden-photos';
import { backgroundState, shownBackground, type BackgroundData } from '@/features/background/state';
import { isPackActive } from '@/features/marketplace/library';

const MOST_KEPT = 10;

const isPlaceholder = ({ type, photoInfo }: BackgroundData) => !type && !photoInfo;

const identityOf = ({ id, url, style, photoInfo }: BackgroundData) => {
  return id === undefined ? (style ?? withoutToken(photoInfo?.url ?? url ?? '')) : String(id);
};

const placeOf = (history: BackgroundData[], data: BackgroundData | null) => {
  return data ? history.findIndex((item) => identityOf(item) === identityOf(data)) : -1;
};

export const without = (history: BackgroundData[], data: BackgroundData) => {
  return history.filter((item) => identityOf(item) !== identityOf(data));
};

export function historyWith(
  history: BackgroundData[],
  previous: BackgroundData | null,
  shown: BackgroundData,
  returned: boolean,
) {
  const known = previous && placeOf(history, previous) === -1 ? [...history, previous] : history;

  if (returned && placeOf(known, shown) !== -1) {
    return known;
  }

  return [...without(known, shown), shown].slice(-MOST_KEPT);
}

export function canReturnTo({ source, url, photoInfo }: BackgroundData) {
  const pack = photoInfo?.pack_id;

  return (
    source === getSetting('background.type') &&
    !(getSetting('app.offlineMode') && /^https?:/.test(url ?? '')) &&
    !(photoInfo && isHidden(photoInfo)) &&
    !(typeof pack === 'string' && !isPackActive(pack))
  );
}

function onPage() {
  const { returning, current } = backgroundState.getState();
  const { data } = shownBackground.getState();

  return returning ?? (data && !isPlaceholder(data) ? data : current);
}

function earlier() {
  const { history } = backgroundState.getState();
  const place = placeOf(history, onPage());

  return history
    .slice(0, place === -1 ? undefined : place)
    .filter(canReturnTo)
    .toReversed();
}

function later() {
  const { history } = backgroundState.getState();
  const place = placeOf(history, onPage());

  return place === -1 ? [] : history.slice(place + 1).filter(canReturnTo);
}

export const hasPrevious = () => earlier().length > 0;

async function firstThatExists(photos: BackgroundData[]) {
  for (const photo of photos) {
    if (photo.id === undefined || (await getBackground(photo.id))) {
      return photo;
    }
  }

  return null;
}

function isPinned() {
  const pinned = backgroundState.getState().favourite !== null;

  if (pinned) {
    toast(t('toasts.background_pinned'));
  }

  return pinned;
}

export async function showPrevious() {
  if (isPinned()) {
    return;
  }

  const returning = await firstThatExists(earlier());

  if (returning) {
    backgroundState.setState({ returning });
    requestNewBackground();
  }
}

export async function showNext() {
  if (isPinned()) {
    return;
  }

  backgroundState.setState({ returning: await firstThatExists(later()) });
  requestNewBackground();
}
