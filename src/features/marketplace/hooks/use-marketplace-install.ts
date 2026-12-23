import { toast } from 'react-toastify';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { install } from '@/features/marketplace/api/install';
import { uninstall } from '@/features/marketplace/api/uninstall';
import type { MarketplaceItem } from '@/features/marketplace/types';

const changed = () => window.dispatchEvent(new Event('installedAddonsChanged'));

export function useMarketplaceInstall() {
  const t = useT();

  const installItem = (type: string, data: MarketplaceItem) => {
    install(type, data);
    toast(t('toasts.installed'));
    variables.stats.postEvent('marketplace-item', `${data.display_name || data.name} installed`);
    variables.stats.postEvent('marketplace', 'Install');
    changed();
  };

  const uninstallItem = (type: string, name: string) => {
    uninstall(type, name);
    toast(t('toasts.uninstalled'));
    variables.stats.postEvent('marketplace-item', `${name} uninstalled`);
    variables.stats.postEvent('marketplace', 'Uninstall');
    changed();
  };

  return { installItem, uninstallItem };
}
