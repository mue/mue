import { readJSON, writeJSON, type PackHandler } from '@/features/marketplace/api/types';
import { showReminder } from '@/features/marketplace/api/handlers/reminder';

type Backup = { name: string; value: string | null }[];

export const settingsHandler: PackHandler = {
  install: (pack) => {
    localStorage.removeItem('backup_settings');
    const backup: Backup = Object.keys(localStorage).map((name) => ({
      name,
      value: localStorage.getItem(name),
    }));
    writeJSON('backup_settings', backup);

    for (const [key, value] of Object.entries(pack.settings ?? {}))
      localStorage.setItem(key, value);
    showReminder();
    return { refreshEvent: null };
  },

  uninstall: () => {
    const backup = readJSON<Backup>('backup_settings', []);
    localStorage.clear();
    for (const { name, value } of backup) localStorage.setItem(name, value ?? '');
    showReminder();
    return { refreshEvent: null };
  },
};
