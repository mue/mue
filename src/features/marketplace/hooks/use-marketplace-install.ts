import { toast } from 'sonner';

import { useT } from '@/lib/i18n';

import { install } from '@/features/marketplace/api/install';
import { installedToast } from '@/features/marketplace/api/installed-toast';
import { uninstall } from '@/features/marketplace/api/uninstall';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { postEvent } from '@/features/stats/api/stats';

export function useMarketplaceInstall() {
  const t = useT();

  const installItem = (type: string, data: MarketplaceItem) => {
    installedToast(install(type, data));
    postEvent('marketplace-item', `${data.display_name || data.name} installed`);
    postEvent('marketplace', 'Install');
  };

  const uninstallItem = (type: string, name: string) => {
    uninstall(type, name);
    toast(t('toasts.uninstalled'));
    postEvent('marketplace-item', `${name} uninstalled`);
    postEvent('marketplace', 'Uninstall');
  };

  return { installItem, uninstallItem };
}
