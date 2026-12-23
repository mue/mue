import { getHandler } from '@/features/marketplace/api/handler-registry';
import { readJSON, writeJSON, type Pack } from '@/features/marketplace/api/types';
import { removeRawSetting } from '@/lib/settings';

export function uninstall(type: string, name: string) {
  const before = readJSON<Pack[]>('installed', []);
  const pack = before.find((item) => item.name === name);
  const result = pack ? getHandler(type)?.uninstall(pack, { name, installed: before }) : undefined;

  const installed = readJSON<Pack[]>('installed', []);
  const enabledPacks = readJSON<Record<string, boolean>>('enabledPacks', {});
  const index = installed.findIndex((item) => item.name === name);
  const removed = installed[index];

  if (removed) {
    if (removed.id) {
      const uninstalled = readJSON<string[]>('uninstalledPacks', []);
      if (!uninstalled.includes(removed.id))
        writeJSON('uninstalledPacks', [...uninstalled, removed.id]);
    }
    const packId = removed.id || removed.name;
    delete enabledPacks[packId];
    if (removed.api_enabled) removeRawSetting(`photopack_settings_${packId}`);
    installed.splice(index, 1);
  }

  writeJSON('installed', installed);
  writeJSON('enabledPacks', enabledPacks);

  result?.refresh?.();
}
