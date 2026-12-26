import { ImagesIcon } from 'lucide-react';

import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { EmptyState } from '@/components/ui/empty-state';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';

import { Items } from '@/features/marketplace/components/items/items';
import { SuggestedPacks } from '@/features/marketplace/components/packs/suggested-packs';
import type { MarketplaceItem } from '@/features/marketplace/types';

type Props = {
  packs: MarketplaceItem[];
  onUninstall: (pack: MarketplaceItem) => void;
  onSettings: (pack: MarketplaceItem) => void;
  onOpen: (pack: MarketplaceItem) => void;
};

export function SourceSection({ packs, onUninstall, onSettings, onOpen }: Props) {
  const t = useT();
  const offline = useOffline();

  return (
    <>
      <Header title={t('background.settings.installed_packs')} />

      {packs.length > 0 ? (
        <Items items={packs} onOpen={onOpen} onUninstall={onUninstall} onSettings={onSettings} />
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
