import type { QuickLink } from '@/features/quicklinks/api/types';

export function upgradeLinks(links: QuickLink[]): QuickLink[] {
  const now = Date.now();

  return links.map((item, index) => ({
    iconType: item.icon ? 'custom_url' : 'auto',
    iconData: null,
    iconFallbacks: [],
    groupId: null,
    order: index,
    bookmarkId: null,
    bookmarkSource: null,
    lastSynced: null,
    syncEnabled: true,
    customColor: null,
    hideLabel: false,
    createdAt: now,
    updatedAt: now,
    accessCount: 0,
    lastAccessed: null,
    ...item,
  }));
}
