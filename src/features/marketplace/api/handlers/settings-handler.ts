import { readJSON, writeJSON, type PackHandler } from '@/features/marketplace/api/types';
import { showReminder } from '@/features/marketplace/api/handlers/reminder';
import {
  clearSettings,
  getRawSetting,
  rawSettingKeys,
  removeRawSetting,
  setRawSetting,
} from '@/lib/settings';

type Backup = { name: string; value: string | null }[];

export const settingsHandler: PackHandler = {
  install: (pack) => {
    removeRawSetting('backup_settings');
    const backup: Backup = rawSettingKeys().map((name) => ({
      name,
      value: getRawSetting(name),
    }));
    writeJSON('backup_settings', backup);

    for (const [key, value] of Object.entries(pack.settings ?? {})) setRawSetting(key, value);
    showReminder();
    return {};
  },

  uninstall: () => {
    const backup = readJSON<Backup>('backup_settings', []);
    clearSettings();
    for (const { name, value } of backup) setRawSetting(name, value ?? '');
    showReminder();
    return {};
  },
};
