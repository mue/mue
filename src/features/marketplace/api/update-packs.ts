import { VERSIONS_URL } from '@/config/constants';
import { getAppState, setAppState } from '@/lib/app-state';
import { fetchJSON } from '@/lib/query';
import { getSetting } from '@/lib/settings';

import { refreshAPIPackCache } from '@/features/background/api/photo-pack-api';
import { replacePack } from '@/features/custom/api/packs';
import { fetchMarketplaceItem } from '@/features/marketplace/api/item';
import { getLibrary, packId } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

type Dates = Record<string, string>;
type Outcome = 'updated' | 'waiting' | 'same';

const DAY = 24 * 60 * 60 * 1000;

async function updateWidget(
  item: MarketplaceItem,
  latest: MarketplaceItem,
  quiet: boolean,
): Promise<Outcome> {
  const { addsSites, receiveWidget, sameWidget } = await import('@/features/custom/api/receive');

  if (sameWidget(item, latest)) {
    replacePack(latest);
    return 'same';
  }

  if (!addsSites(item, latest)) {
    replacePack(latest);
    return 'updated';
  }

  if (!quiet) {
    receiveWidget(latest);
  }

  return 'waiting';
}

async function update(item: MarketplaceItem, quiet: boolean): Promise<Outcome> {
  const id = packId(item);
  const latest = await fetchMarketplaceItem(id, true);

  if (latest.updated_at === item.updated_at) {
    return 'same';
  }

  if (item.type === 'widget') {
    return updateWidget(item, latest, quiet);
  }

  replacePack(latest);

  if (latest.api_enabled) {
    void refreshAPIPackCache(id);
  }

  return 'updated';
}

export async function updatePacks({ quiet = false } = {}) {
  const dates = await fetchJSON<Dates>(VERSIONS_URL, { cache: 'no-cache' });

  const changed = getLibrary().installed.filter(({ id, sideload, type, updated_at }) => {
    return id && !sideload && type !== 'settings' && dates[id] && dates[id] !== updated_at;
  });

  const results = await Promise.allSettled(changed.map((item) => update(item, quiet)));

  const withOutcome = (outcome: Outcome) => {
    return changed.filter((_, index) => {
      const result = results[index];

      return result?.status === 'fulfilled' && result.value === outcome;
    });
  };

  const waiting = withOutcome('waiting').map((item) => [packId(item), dates[packId(item)]!]);

  setAppState({ updatesCheckedAt: Date.now(), updatesWaiting: Object.fromEntries(waiting) });

  return { updated: withOutcome('updated').length, waiting: waiting.length };
}

export async function updateDaily() {
  const checkedAgo = Date.now() - getAppState().updatesCheckedAt;
  const offline = getSetting('app.offlineMode') || !navigator.onLine;

  if (offline || (checkedAgo >= 0 && checkedAgo < DAY)) {
    return;
  }

  try {
    await updatePacks({ quiet: true });
  } catch (error) {
    console.debug('Could not check for updates:', error);
  }
}
