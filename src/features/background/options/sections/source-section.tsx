import { CompassIcon } from 'lucide-react';

import { Group } from '@/components/settings/group';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';

import { Items } from '@/features/marketplace/components/items';
import { SuggestedPacks } from '@/features/marketplace/components/suggested-packs';
import type { MarketplaceItem } from '@/features/marketplace/types';

type Props = {
  packs: MarketplaceItem[];
  photoCount: number;
  onUninstall: (pack: MarketplaceItem) => void;
  onSettings: (pack: MarketplaceItem) => void;
  onGetMore: () => void;
  onOpen: (pack: MarketplaceItem) => void;
};

export function SourceSection({
  packs,
  photoCount,
  onUninstall,
  onSettings,
  onGetMore,
  onOpen,
}: Props) {
  const t = useT();

  return (
    <>
      <Group
        title={t('background.settings.installed_packs')}
        description={`${t('background.settings.source.pack_count', { count: packs.length })} • ${t('background.settings.source.photo_count', { count: photoCount })}`}
        action={
          <Button
            onClick={onGetMore}
            icon={<CompassIcon />}
            label={t('background.settings.source.get_more')}
          />
        }
      />

      <Items items={packs} onOpen={onOpen} onUninstall={onUninstall} onSettings={onSettings} />

      <SuggestedPacks category="photo_packs" />
    </>
  );
}
