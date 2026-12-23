import { MdExplore } from 'react-icons/md';
import { Button } from '@/components/ui/button';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { useT } from '@/lib/i18n/translation-context';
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

const background = 'modals.main.settings.sections.background';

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
  const count = (amount: number, key: string) =>
    `${amount} ${t(`${background}.source.${key}.${amount === 1 ? 'singular' : 'plural'}`)}`;

  return (
    <>
      <Row
        final={
          !showPacks && (backgroundType === 'random_colour' || backgroundType === 'random_gradient')
        }
      >
        <Content
          title={t(`${background}.source.title`)}
          subtitle={t(`${background}.source.subtitle`)}
        />
        <Action>
          <Dropdown
            label={t(`${background}.type.title`)}
            name="backgroundType"
            onChange={onTypeChange}
            category="background"
            items={sourceItems(t, marketplaceEnabled)}
          />
        </Action>
      </Row>
      {showPacks && (
        <>
          <Row final>
            <Content
              title={t(`${background}.installed_packs_title`)}
              subtitle={`${count(packs.length, 'pack_count')} • ${count(photoCount, 'photo_count')}`}
            />
            <Action>
              <Button
                type="settings"
                onClick={onGetMore}
                icon={<MdExplore />}
                label={t(`${background}.source.get_more`)}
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
