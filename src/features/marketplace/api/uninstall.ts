import EventBus from '@/lib/eventbus';
import { getHandler } from '@/features/marketplace/api/handler-registry';
import { readJSON, writeJSON, type Pack } from '@/features/marketplace/api/types';

export function uninstall(type: string, name: string) {
  const before = readJSON<Pack[]>('installed', []);
  const pack = before.find((item) => item.name === name);
  const refreshEvent = pack
    ? (getHandler(type)?.uninstall(pack, { name, installed: before }).refreshEvent ?? null)
    : null;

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
    if (removed.api_enabled) localStorage.removeItem(`photopack_settings_${packId}`);
    installed.splice(index, 1);
  }

  writeJSON('installed', installed);
  writeJSON('enabledPacks', enabledPacks);

  if (refreshEvent) EventBus.emit('refresh', refreshEvent);
}
