import { CompassIcon, PlugIcon } from 'lucide-react';
import { useState } from 'react';

import { Group } from '@/components/settings/group';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';

import { PhotoAPIModal } from '@/features/background/options/photo-api-modal';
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

  const [adding, setAdding] = useState(false);

  return (
    <>
      <Group
        title={t('background.settings.installed_packs')}
        description={`${t('background.settings.source.pack_count', { count: packs.length })} • ${t('background.settings.source.photo_count', { count: photoCount })}`}
        action={
          <div className="flex gap-2">
            <Button
              onClick={() => setAdding(true)}
              icon={<PlugIcon />}
              label={t('background.settings.source.photo_api.add')}
            />

            <Button
              onClick={onGetMore}
              icon={<CompassIcon />}
              label={t('background.settings.source.get_more')}
            />
          </div>
        }
      />

      <Items items={packs} onOpen={onOpen} onUninstall={onUninstall} onSettings={onSettings} />

      <SuggestedPacks category="photo_packs" />

      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title={t('background.settings.source.photo_api.title')}
      >
        <PhotoAPIModal onClose={() => setAdding(false)} />
      </Modal>
    </>
  );
}
