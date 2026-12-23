import { CompassIcon } from 'lucide-react';

import { Dropdown } from '@/components/settings/controls/dropdown';
import { Action, Content, Row } from '@/components/settings/settings-item';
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
  const showPacks = backgroundType === 'photo_pack' && marketplaceEnabled && packs.length > 0;

  return (
    <>
      <Row
        final={
          !showPacks && (backgroundType === 'random_colour' || backgroundType === 'random_gradient')
        }
      >
        <Content
          title={t('background.settings.source.title')}
          subtitle={t('background.settings.source.description')}
        />

        <Action>
          <Dropdown
            label={t('background.settings.type.title')}
            name="background.type"
            items={sourceItems(t, marketplaceEnabled)}
          />
        </Action>
      </Row>

      {showPacks && (
        <>
          <Row final>
            <Content
              title={t('background.settings.installed_packs')}
              subtitle={`${t('background.settings.source.pack_count', { count: packs.length })} • ${t('background.settings.source.photo_count', { count: photoCount })}`}
            />

            <Action>
              <Button
                type="settings"
                onClick={onGetMore}
                icon={<CompassIcon />}
                label={t('background.settings.source.get_more')}
              />
            </Action>
          </Row>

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
