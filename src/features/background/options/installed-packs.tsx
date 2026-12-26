import { ImagesIcon } from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';

import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { EmptyState } from '@/components/ui/empty-state';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';

import { uninstallWithUndo } from '@/features/marketplace/api/install/uninstall';
import { Items } from '@/features/marketplace/components/items/items';
import { SuggestedPacks } from '@/features/marketplace/components/packs/suggested-packs';
import { packId } from '@/features/marketplace/library';
import { packPath } from '@/features/marketplace/pack-path';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { postEvent } from '@/features/stats/api/stats';

function open(pack: MarketplaceItem) {
  navigate(`/discover/item/${packId(pack)}`);
  postEvent('marketplace', 'ItemPage viewed');
}

function remove(pack: MarketplaceItem) {
  uninstallWithUndo(pack);
  postEvent('marketplace-item', `${pack.name} uninstalled`);
}

const openSettings = (pack: MarketplaceItem) => {
  navigate(packPath('/settings/background/source', packId(pack)));
};

export function InstalledPacks({ packs }: { packs: MarketplaceItem[] }) {
  const t = useT();
  const offline = useOffline();

  return (
    <>
      <Header title={t('background.settings.installed_packs')} />

      {packs.length > 0 ? (
        <Items items={packs} onOpen={open} onUninstall={remove} onSettings={openSettings} />
      ) : (
        <Group>
          <EmptyState
            icon={<ImagesIcon />}
            title={t('background.settings.no_packs.title')}
            description={t(
              offline
                ? 'marketplace.offline.description'
                : 'background.settings.no_packs.description',
            )}
          />
        </Group>
      )}

      <SuggestedPacks category="photo_packs" />
    </>
  );
}
