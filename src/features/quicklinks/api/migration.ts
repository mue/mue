import { readConfig, writeConfig } from '@/features/quicklinks/api/config-utils';
import type { QuickLink } from '@/features/quicklinks/api/types';
import { getRawSetting, setRawSetting } from '@/lib/settings';

export function migrateQuicklinksData() {
  try {
    const version = getRawSetting('quicklinks_version');
    if (version && version !== '1.0') return false;

    const oldData: QuickLink[] = JSON.parse(getRawSetting('quicklinks') || '[]');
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

    setRawSetting('quicklinks', JSON.stringify(newData));
    setRawSetting('quicklinks_groups', JSON.stringify([]));
    writeConfig(readConfig());
    setRawSetting('quicklinks_version', '2.0');
    return true;
  } catch (e) {
    console.error('Quicklinks migration failed:', e);
    return false;
  }
}
