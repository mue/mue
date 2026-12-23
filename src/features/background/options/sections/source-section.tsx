import { CompassIcon } from 'lucide-react';

import { Dropdown } from '@/components/settings/controls/dropdown';
import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';

import { sourceItems } from '@/features/background/options/sections/items';
import { Items } from '@/features/marketplace/components/items';
import { SuggestedPacks } from '@/features/marketplace/components/suggested-packs';

export type PhotoPack = {
  id?: string;
  name: string;
  type: string;
  api_enabled?: boolean;
  photos?: unknown[];
};

type Props = {
  backgroundType: string;
  marketplaceEnabled: boolean;
  packs: PhotoPack[];
  photoCount: number;
  onUninstall: (type: string, name: string) => void;
  onGetMore: () => void;
  onOpen: (pack: PhotoPack) => void;
};

export function SourceSection({
  backgroundType,
  marketplaceEnabled,
  packs,
  photoCount,
  onUninstall,
  onGetMore,
  onOpen,
}: Props) {
  const t = useT();
  const type = t('background.settings.type.title');
  const showPacks = backgroundType === 'photo_pack' && marketplaceEnabled && packs.length > 0;

  return (
    <>
      <Group>
        <Row title={type} description={t('background.settings.source.description')}>
          <Dropdown
            label={type}
            name="background.type"
            items={sourceItems(t, marketplaceEnabled || backgroundType === 'photo_pack')}
          />
        </Row>
      </Group>

      {showPacks && (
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

          <Items
            items={packs}
            isAdded
            filter=""
            toggleFunction={onOpen}
            onUninstall={onUninstall}
            onTogglePack={() => {}}
            viewType="grid"
            showChips={false}
          />

          <SuggestedPacks category="photo_packs" />
        </>
      )}
    </>
  );
}
