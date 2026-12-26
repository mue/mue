import { VERSIONS_URL } from '@/config/constants';
import { isOffline } from '@/hooks/use-offline';
import { getAppState, setAppState } from '@/lib/app-state';
import { fetchJSON } from '@/lib/query';
import { queueSetupDialog } from '@/lib/ui';

import { renewAPIPack } from '@/features/background/api/packs/pack-cache';
import { fetchLatestItem } from '@/features/marketplace/api/item';
import { getLibrary, packId, replacePack } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

type Dates = Record<string, string>;
type Outcome = 'updated' | 'waiting' | 'same';

const DAY = 24 * 60 * 60 * 1000;

const siteOf = ({ api_endpoint = '' }: MarketplaceItem) => {
  return /^https:\/\/([^/?#]+)/.exec(api_endpoint)?.[1] ?? '';
};

async function updateWidget(
  item: MarketplaceItem,
  latest: MarketplaceItem,
  quiet: boolean,
): Promise<Outcome> {
  const { addsSites, canRead, receiveWidget, sameWidget } =
    await import('@/features/custom/api/receive');

  if (!canRead(latest)) {
    return 'same';
  }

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

export async function updatePack(item: MarketplaceItem, quiet = true): Promise<Outcome> {
  const latest = await fetchLatestItem(packId(item));

  if (latest.updated_at === item.updated_at) {
    return 'same';
  }

  if (item.type === 'widget') {
    return updateWidget(item, latest, quiet);
  }

  if (latest.api_enabled && siteOf(latest) !== siteOf(item)) {
    if (!quiet) {
      queueSetupDialog({ kind: 'pack', item: latest, update: siteOf(latest) });
    }

    return 'waiting';
  }

  replacePack(latest);
  renewAPIPack(packId(latest));
  return 'updated';
}

export async function updatePacks({ quiet = false } = {}) {
  const dates = await fetchJSON<Dates>(VERSIONS_URL, { cache: 'no-cache' });

  const changed = getLibrary().installed.filter(({ id, sideload, type, updated_at }) => {
    return id && !sideload && type !== 'settings' && dates[id] && dates[id] !== updated_at;
  });

  const results = await Promise.allSettled(changed.map((item) => updatePack(item, quiet)));

  const withOutcome = (outcome: Outcome) => {
    return changed.filter((_, index) => {
      const result = results[index];

      return result?.status === 'fulfilled' && result.value === outcome;
    });
  };

  const waiting = withOutcome('waiting').map(packId);
  const failed = changed.filter((_, index) => results[index]?.status === 'rejected').map(packId);

  const { updatesCheckedAt, updatesWaiting } = getAppState();
  const stillWaiting = failed.filter((id) => updatesWaiting[id]);

  setAppState({
    updatesCheckedAt: failed.length ? updatesCheckedAt : Date.now(),
    updatesWaiting: Object.fromEntries([...waiting, ...stillWaiting].map((id) => [id, dates[id]!])),
  });

  return {
    updated: withOutcome('updated').length,
    waiting: waiting.length,
    failed: failed.length,
  };
}

export async function updateDaily() {
  const checkedAgo = Date.now() - getAppState().updatesCheckedAt;

  if (isOffline() || (checkedAgo >= 0 && checkedAgo < DAY)) {
    return;
  }

  try {
    await updatePacks({ quiet: true });
  } catch (error) {
    console.debug('Could not check for updates:', error);
  }
}
