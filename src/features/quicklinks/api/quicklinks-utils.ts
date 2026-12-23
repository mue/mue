import { getSetting, setSetting } from '@/lib/settings';

import type { QuickLink } from '@/features/quicklinks/api/types';

export const readQuicklinks = (scope: string | null = null) =>
  getSetting('quicklinks.links', scope);

export const writeQuicklinks = (data: QuickLink[], scope: string | null = null) => {
  return setSetting('quicklinks.links', data, scope);
};
