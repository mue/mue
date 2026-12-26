import { queryOptions } from '@tanstack/react-query';

import { findIcon, originOf } from '@/features/quicklinks/api/icons/find-icon';
import { iconState } from '@/features/quicklinks/state';

const DAY = 24 * 60 * 60 * 1000;
const KEEP_FOUND = 30 * DAY;
const KEEP_MISSING = DAY;
const MOST_KEPT = 300;

const FORMER_FINDER = /^https:\/\/[^/]+\.gstatic\.com\//;

function remember(origin: string, url: string | null) {
  const { found } = iconState.getState();
  const newest = Object.entries({ ...found, [origin]: { url, checked: Date.now() } })
    .sort(([, a], [, b]) => b.checked - a.checked)
    .slice(0, MOST_KEPT);

  iconState.setState({ found: Object.fromEntries(newest) });
}

function remembered(origin: string) {
  const entry = iconState.getState().found[origin];

  if (!entry || FORMER_FINDER.test(entry.url ?? '')) {
    return undefined;
  }

  return Date.now() - entry.checked < (entry.url ? KEEP_FOUND : KEEP_MISSING) ? entry : undefined;
}

export const iconQuery = (address: string) => {
  const origin = originOf(address) ?? '';
  const known = remembered(origin);

  return queryOptions({
    queryKey: ['icon', origin],
    queryFn: async () => {
      const url = await findIcon(origin);

      if (navigator.onLine) {
        remember(origin, url);
      }

      return url;
    },
    initialData: known?.url,
    initialDataUpdatedAt: known?.checked,
    enabled: origin !== '',
    staleTime: Infinity,
    retry: false,
  });
};

export function forgetIcon(address: string) {
  const { [originOf(address) ?? '']: _, ...found } = iconState.getState().found;

  iconState.setState({ found });
}
