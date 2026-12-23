import { getHandler } from '@/features/marketplace/api/handler-registry';
import { getLibrary, packId, updateLibrary } from '@/features/marketplace/library';

export function uninstall(type: string, name: string) {
  const { installed, enabled, packSettings, uninstalled } = getLibrary();
  const pack = installed.find((item) => item.name === name);

  if (!pack) {
    return;
  }

  const id = packId(pack);
  const { [id]: _enabled, ...remainingEnabled } = enabled;
  const { [id]: _settings, ...remainingSettings } = packSettings;

  updateLibrary({
    installed: installed.filter((item) => item !== pack),
    enabled: remainingEnabled,
    packSettings: remainingSettings,
    uninstalled:
      pack.id && !uninstalled.includes(pack.id) ? [...uninstalled, pack.id] : uninstalled,
  });

  getHandler(type)?.uninstall(pack, { name, installed })?.refresh?.();
}
