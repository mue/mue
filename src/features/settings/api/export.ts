import { settingsStore } from '@/lib/settings';
import { saveFile } from '@/utils/save-file';

import { libraryStore } from '@/features/marketplace/library';
import { postEvent } from '@/features/stats/api/stats';
import { statsStore } from '@/features/stats/api/store';

const pad = (value: number) => value.toString().padStart(2, '0');

export function exportSettings() {
  const date = new Date();
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;

  saveFile(
    {
      version: 8,
      settings: settingsStore.getState(),
      library: libraryStore.getState(),
      stats: statsStore.getState(),
    },
    `mue_settings_backup_${day}_${time}.json`,
  );

  postEvent('tab', 'Settings exported');
}
