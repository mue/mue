import variables from '@/config/variables';
import defaultPacks from '@/config/default-packs.json';
import { refreshAPIPackCache } from '@/features/background/api/photo-pack-api';
import { install } from '@/features/marketplace/api/install';
import { readJSON, writeJSON, type Pack } from '@/features/marketplace/api/types';
import { getRawSetting, removeRawSetting } from '@/lib/settings';

type DefaultPack = { id: string; enabled: boolean };

export async function installDefaultPacks() {
  if (getRawSetting('defaultPacksNeedInstall') !== 'true') {
    console.log('[Default Packs] Already installed, skipping');
    return;
  }

  console.log('[Default Packs] Installing default packs...', defaultPacks);

  const installed: Pack[] = [];
  const enabledPacks: Record<string, boolean> = {};

  for (const [type, packs] of Object.entries(defaultPacks as Record<string, DefaultPack[]>)) {
    for (const pack of packs) {
      try {
        const response = await fetch(`${variables.constants.API_URL}/marketplace/item/${pack.id}`);
        const { data } = (await response.json()) as { data?: Pack };
        if (data?.type !== type) continue;

        console.log(`[Default Packs] Installing ${data.display_name || data.name}`);
        installed.push(data);
        enabledPacks[data.id ?? data.name] = pack.enabled;
        install(type, data, false, true);

        if (
          type === 'photos' &&
          data.id &&
          data.api_enabled &&
          pack.enabled &&
          !data.requires_api_key
        ) {
          refreshAPIPackCache(data.id);
        }
      } catch (error) {
        console.error(`[Default Packs] Failed to install default ${type} pack ${pack.id}:`, error);
      }
    }
  }

  if (installed.length === 0) return;

  writeJSON('enabledPacks', { ...readJSON('enabledPacks', {}), ...enabledPacks });
  removeRawSetting('defaultPacksNeedInstall');
  window.dispatchEvent(new Event('installedAddonsChanged'));
  console.log('[Default Packs] Installation complete');
}
