import { readConfig, writeConfig } from '@/features/quicklinks/api/config-utils';
import type { QuickLink } from '@/features/quicklinks/api/types';

export function migrateQuicklinksData() {
  try {
    const version = localStorage.getItem('quicklinks_version');
    if (version && version !== '1.0') return false;

    const oldData: QuickLink[] = JSON.parse(localStorage.getItem('quicklinks') || '[]');
    const now = Date.now();
    const newData = oldData.map((item, index) => ({
      ...item,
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
    }));

    localStorage.setItem('quicklinks', JSON.stringify(newData));
    localStorage.setItem('quicklinks_groups', JSON.stringify([]));
    writeConfig(readConfig());
    localStorage.setItem('quicklinks_version', '2.0');
    return true;
  } catch (e) {
    console.error('Quicklinks migration failed:', e);
    return false;
  }
}
