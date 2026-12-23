import defaultPacks from '@/config/default-packs.json';
import { getAppState, setAppState } from '@/lib/app-state';
import { getSetting } from '@/lib/settings';

import { install } from '@/features/marketplace/api/install';
import { fetchMarketplaceItem } from '@/features/marketplace/api/item';

type DefaultPack = { id: string; enabled: boolean };

export async function installDefaultPacks() {
  if (!getAppState().defaultPacksPending || getSetting('app.offlineMode')) {
    return;
  }

  let installedAny = false;

  for (const [type, packs] of Object.entries(defaultPacks as Record<string, DefaultPack[]>)) {
    for (const pack of packs) {
      try {
        const data = await fetchMarketplaceItem(pack.id);

        if (data.type !== type) {
          continue;
        }

        install(type, data, { enabled: pack.enabled, now: true });
        installedAny = true;
      } catch (error) {
        console.error(`Failed to install the default ${type} pack ${pack.id}:`, error);
      }
    }
  }

  if (installedAny) {
    setAppState({ defaultPacksPending: false });
  }
}
