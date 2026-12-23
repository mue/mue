import { MdExplore } from 'react-icons/md';
import { Button } from '@/components/ui/button';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { useT } from '@/lib/i18n';
import { Items } from '@/features/marketplace/components/items';
import { SuggestedPacks } from '@/features/marketplace/components/suggested-packs';
import { sourceItems } from '@/features/background/options/sections/items';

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
  onTypeChange: (value: string) => void;
  onUninstall: (type: string, name: string) => void;
  onGetMore: () => void;
  onOpen: (pack: PhotoPack) => void;
};

export function SourceSection({
  backgroundType,
  marketplaceEnabled,
  packs,
  photoCount,
  onTypeChange,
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
          title={t('modals.main.settings.sections.background.source.title')}
          subtitle={t('modals.main.settings.sections.background.source.subtitle')}
        />
        <Action>
          <Dropdown
            label={t('modals.main.settings.sections.background.type.title')}
            name="backgroundType"
            onChange={onTypeChange}
            items={sourceItems(t, marketplaceEnabled)}
          />
        </Action>
      </Row>
      {showPacks && (
        <>
          <Row final>
            <Content
              title={t('modals.main.settings.sections.background.installed_packs_title')}
              subtitle={`${t('modals.main.settings.sections.background.source.pack_count', { count: packs.length })} • ${t('modals.main.settings.sections.background.source.photo_count', { count: photoCount })}`}
            />
            <Action>
              <Button
                type="settings"
                onClick={onGetMore}
                icon={<MdExplore />}
                label={t('modals.main.settings.sections.background.source.get_more')}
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
