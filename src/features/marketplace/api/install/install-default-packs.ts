import defaultPacks from '@/config/default-packs.json';
import { getAppState, setAppState } from '@/lib/app-state';
import { getSetting } from '@/lib/settings';

import { install } from '@/features/marketplace/api/install/install';
import { fetchMarketplaceItem } from '@/features/marketplace/api/item';
import { getLibrary } from '@/features/marketplace/library';

type DefaultPack = { id: string; enabled: boolean };

export async function installDefaultPacks() {
  if (!getAppState().defaultPacksPending || getSetting('app.offlineMode')) {
    return;
  }

  const usesPacks: Record<string, boolean> = {
    photos: getSetting('background.type') === 'photo_pack',
    quotes: getSetting('quote.type') === 'quote_pack',
  };

  const chosen = getLibrary();

  let installedAny = false;

  for (const [type, packs] of Object.entries(defaultPacks as Record<string, DefaultPack[]>)) {
    for (const pack of packs) {
      if (chosen.uninstalled.includes(pack.id)) {
        continue;
      }

      try {
        const data = await fetchMarketplaceItem(pack.id);

        if (data.type !== type) {
          continue;
        }

        install(type, data, {
          enabled: chosen.enabled[pack.id] ?? pack.enabled,
          now: true,
          switchTo: usesPacks[type],
        });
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
