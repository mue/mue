import { FREQUENCY_INTERVALS } from '@/lib/frequency-manager';
import { getSetting, settingsStore } from '@/lib/settings';
import { keepReady } from '@/utils/page/keep-ready';
import { savesData } from '@/utils/page/saves-data';

import { type Look, saveHint } from '@/features/background/api/first-paint/first-paint';
import {
  prepareBackground,
  shouldReplaceOnOpen,
} from '@/features/background/api/shown/background-loader';
import { firstFilter } from '@/features/background/media/look/filters';
import { paintOf } from '@/features/background/media/look/paint';
import { placeholderOf } from '@/features/background/media/look/placeholder';
import { type BackgroundData, backgroundState, shownBackground } from '@/features/background/state';
import { isProxied } from '@/features/marketplace/api/images/image-proxy';
import { libraryStore } from '@/features/marketplace/library';
import { addressOfFont } from '@/features/settings/api/look/fonts';
import { pageFamilies } from '@/features/settings/api/look/widget-styles';

const SETTLE = 150;

const downloaded = new Set<string>();

function addressToLoad(data: BackgroundData | null) {
  const url = data?.url;

  if (!url || data.video || isProxied(url)) {
    return undefined;
  }

  return /^https?:/.test(url) || data.photoInfo?.offline ? url : undefined;
}

export function lookOf(data: BackgroundData | null): Look {
  const paint = { paint: paintOf(data?.style) ?? '#000' };
  const placeholder = data?.video ? null : placeholderOf(data?.photoInfo);
  const url = addressToLoad(data);

  const hash = placeholder && 'image' in placeholder ? data?.photoInfo?.blur_hash : null;

  return { ...(placeholder ?? paint), ...(hash && { hash }), ...(url && { url }) };
}

const dueAt = () => {
  return shouldReplaceOnOpen()
    ? 0
    : backgroundState.getState().startTime +
        FREQUENCY_INTERVALS[getSetting('background.frequency')];
};

function download({ url }: Look) {
  const seldom = FREQUENCY_INTERVALS[getSetting('background.frequency')] > FREQUENCY_INTERVALS.hour;

  if (!url || downloaded.has(url) || seldom || savesData()) {
    return;
  }

  downloaded.add(url);

  const image = new Image();

  image.fetchPriority = 'low';
  image.onerror = () => downloaded.delete(url);
  image.src = url;
}

function fontsToLoad() {
  return pageFamilies(settingsStore.getState()).flatMap((family) => {
    const href = addressOfFont(family);

    return href ? [{ family, href }] : [];
  });
}

function pageLook() {
  const look = { paint: getComputedStyle(document.body).backgroundColor };

  saveHint({ until: 0, filter: 'none', now: look, then: look, fonts: fontsToLoad() });
}

export async function readyNextTab() {
  if (!getSetting('background.enabled')) {
    pageLook();
    return null;
  }

  const { brightness, filter, filterAmount: amount } = getSetting('background');
  const next = lookOf(await prepareBackground());

  saveHint({
    until: dueAt(),
    filter: firstFilter({ brightness, filter, amount }),
    now: lookOf(backgroundState.getState().current),
    then: next,
    fonts: fontsToLoad(),
  });

  return next;
}

function isShown() {
  const { data } = shownBackground.getState();

  return Boolean(data?.type || data?.photoInfo);
}

export function keepNextTabReady() {
  const ready = async () => {
    const next = await readyNextTab();

    if (next && isShown()) {
      download(next);
    }
  };

  return keepReady(
    [
      backgroundState.subscribe,
      shownBackground.subscribe,
      libraryStore.subscribe,
      settingsStore.subscribe,
    ],
    ready,
    SETTLE,
  );
}
