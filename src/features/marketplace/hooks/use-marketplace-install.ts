import { toast } from 'react-toastify';
import { postEvent } from '@/features/stats/api/stats';
import { useT } from '@/lib/i18n';
import { install } from '@/features/marketplace/api/install';
import { uninstall } from '@/features/marketplace/api/uninstall';
import type { MarketplaceItem } from '@/features/marketplace/types';

const changed = () => window.dispatchEvent(new Event('installedAddonsChanged'));

export function useMarketplaceInstall() {
  const t = useT();

  const installItem = (type: string, data: MarketplaceItem) => {
    install(type, data);
    toast(t('toasts.installed'));
    postEvent('marketplace-item', `${data.display_name || data.name} installed`);
    postEvent('marketplace', 'Install');
    changed();
  };

  const uninstallItem = (type: string, name: string) => {
    uninstall(type, name);
    toast(t('toasts.uninstalled'));
    postEvent('marketplace-item', `${name} uninstalled`);
    postEvent('marketplace', 'Uninstall');
    changed();
  };

  return { installItem, uninstallItem };
}
