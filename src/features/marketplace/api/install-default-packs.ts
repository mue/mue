import { API_URL } from '@/config/constants';
import defaultPacks from '@/config/default-packs.json';
import { install } from '@/features/marketplace/api/install';
import type { Pack } from '@/features/marketplace/api/types';
import { getAppState, setAppState } from '@/lib/app-state';
import { getSetting } from '@/lib/settings';

type DefaultPack = { id: string; enabled: boolean };

export const fetchMarketplaceItem = async (id: string) => {
  const response = await fetch(`${API_URL}/marketplace/item/${id}`);
  return ((await response.json()) as { data?: Pack }).data;
};

export async function installDefaultPacks() {
  if (!getAppState().defaultPacksPending || getSetting('app.offlineMode')) return;

  let installedAny = false;
  for (const [type, packs] of Object.entries(defaultPacks as Record<string, DefaultPack[]>)) {
    for (const pack of packs) {
      try {
        const data = await fetchMarketplaceItem(pack.id);
        if (data?.type !== type) continue;
        install(type, data, { enabled: pack.enabled });
        installedAny = true;
      } catch (error) {
        console.error(`Failed to install the default ${type} pack ${pack.id}:`, error);
      }
    }
  }

  if (installedAny) setAppState({ defaultPacksPending: false });
}
