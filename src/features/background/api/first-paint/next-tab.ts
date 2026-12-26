import { FREQUENCY_INTERVALS } from '@/lib/frequency-manager';
import { getSetting, settingsStore } from '@/lib/settings';
import { whenIdle } from '@/utils/page/when-idle';

import { saveHint, type Look } from '@/features/background/api/first-paint/first-paint';
import {
  prepareBackground,
  shouldReplaceOnOpen,
} from '@/features/background/api/shown/background-loader';
import { firstFilter } from '@/features/background/media/look/filters';
import { paintOf } from '@/features/background/media/look/paint';
import { placeholderOf } from '@/features/background/media/look/placeholder';
import { backgroundState, shownBackground, type BackgroundData } from '@/features/background/state';
import { isProxied } from '@/features/marketplace/api/images/image-proxy';
import { libraryStore } from '@/features/marketplace/library';

const SETTLE = 150;

type Connection = { saveData?: boolean };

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

  return { ...(placeholder ?? paint), ...(url && { url }) };
}

const dueAt = () => {
  return shouldReplaceOnOpen()
    ? 0
    : backgroundState.getState().startTime +
        FREQUENCY_INTERVALS[getSetting('background.frequency')];
};

function download({ url }: Look) {
  const { connection } = navigator as { connection?: Connection };
  const seldom = FREQUENCY_INTERVALS[getSetting('background.frequency')] > FREQUENCY_INTERVALS.hour;

  if (!url || downloaded.has(url) || seldom || connection?.saveData) {
    return;
  }

  downloaded.add(url);

  fetch(url, { mode: 'cors', credentials: 'omit', priority: 'low' })
    .then((response) => response.blob())
    .catch(() => downloaded.delete(url));
}

function pageLook() {
  const look = { paint: getComputedStyle(document.body).backgroundColor };

  saveHint({ until: 0, filter: 'none', now: look, then: look });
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
  });

  return next;
}

function isShown() {
  const { data } = shownBackground.getState();

  return Boolean(data?.type || data?.photoInfo);
}

export function keepNextTabReady() {
  let settling: ReturnType<typeof setTimeout> | undefined;

  const ready = async () => {
    try {
      const next = await readyNextTab();

      if (next && isShown()) {
        download(next);
      }
    } catch (error) {
      console.error('Could not get the next tab ready:', error);
    }
  };

  const schedule = () => {
    clearTimeout(settling);

    if (!document.hidden) {
      settling = setTimeout(() => whenIdle(() => void ready()), SETTLE);
    }
  };

  const stops = [
    backgroundState.subscribe(schedule),
    shownBackground.subscribe(schedule),
    libraryStore.subscribe(schedule),
    settingsStore.subscribe(({ app, background }, previous) => {
      if (app !== previous.app || background !== previous.background) {
        schedule();
      }
    }),
  ];

  schedule();

  return () => {
    clearTimeout(settling);
    stops.forEach((stop) => stop());
  };
}
