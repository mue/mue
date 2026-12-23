import { getSetting, setSetting } from '@/lib/settings';

import type { QuickLink } from '@/features/quicklinks/api/types';

export const readQuicklinks = () => getSetting('quicklinks.links');
export const writeQuicklinks = (data: QuickLink[]) => setSetting('quicklinks.links', data);
