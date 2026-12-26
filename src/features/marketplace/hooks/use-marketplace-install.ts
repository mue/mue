import { setSetupDialog } from '@/lib/ui';

import { install } from '@/features/marketplace/api/install/install';
import { installedToast } from '@/features/marketplace/api/install/installed-toast';
import { uninstallWithUndo } from '@/features/marketplace/api/install/uninstall';
import { findPack } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { postEvent } from '@/features/stats/api/stats';

export function useMarketplaceInstall() {
  const installItem = (type: string, data: MarketplaceItem) => {
    if (type === 'settings') {
      setSetupDialog({ kind: 'use', pack: data });
      return;
    }

    if (type === 'widget') {
      void import('@/features/custom/api/receive').then(({ receiveWidget }) => receiveWidget(data));
      return;
    }

    installedToast(install(type, data));
    postEvent('marketplace-item', `${data.display_name || data.name} installed`);
    postEvent('marketplace', 'Install');
  };

  const uninstallItem = (key: string) => {
    const pack = findPack(key);

    if (!pack) {
      return;
    }

    uninstallWithUndo(pack);
    postEvent('marketplace-item', `${pack.name} uninstalled`);
    postEvent('marketplace', 'Uninstall');
  };

  return { installItem, uninstallItem };
}
