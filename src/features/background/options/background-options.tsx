import { useEffect } from 'react';
import { navigate } from 'wouter/use-hash-location';
import { useShallow } from 'zustand/react/shallow';

import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { ColourSettings } from '@/features/background/options/colour/colour';
import { HiddenPhotos } from '@/features/background/options/hidden-photos';
import { CustomSettings } from '@/features/background/options/own-photos/own-photos';
import { PhotoSettings } from '@/features/background/options/photo-settings';
import { BackgroundPreview } from '@/features/background/options/sections/background-preview';
import {
  CustomOrderRow,
  DisplaySettings,
  FrequencyRow,
  MovingRows,
} from '@/features/background/options/sections/display-settings';
import { EffectsSettings } from '@/features/background/options/sections/effects-settings';
import { PhotoMatch } from '@/features/background/options/sections/photo-match';
import { SourceSection } from '@/features/background/options/sections/source-section';
import { SourceTiles } from '@/features/background/options/sections/source-tiles';
import { TextureSettings } from '@/features/background/options/sections/texture-settings';
import { uninstallWithUndo } from '@/features/marketplace/api/install/uninstall';
import { PackIcons } from '@/features/marketplace/components/packs/pack-icons';
import { PackSettings } from '@/features/marketplace/components/settings/pack-settings';
import {
  isPackEnabled,
  packId,
  packName,
  useInstalled,
  useLibrary,
} from '@/features/marketplace/library';
import { packFromPath, packPath } from '@/features/marketplace/pack-path';
import type { MarketplaceItem } from '@/features/marketplace/types';
import type { SectionProps } from '@/features/settings/settings';
import { postEvent } from '@/features/stats/api/stats';

const generated = ['colour', 'random_colour', 'random_gradient'];

export function BackgroundOptions({
  currentSubSection,
  onSubSectionChange,
  sectionName,
}: SectionProps) {
  const t = useT();
  const backgroundType = useSetting('background.type');
  const colour = useSetting('background.colour');
  const hidden = useSetting('background.exclude').length;

  const packs = useInstalled().filter((item) => item.type === 'photos');
  const inUse = useLibrary(
    useShallow((library) => packs.filter((pack) => isPackEnabled(pack, library))),
  );
  const usingImage = !generated.includes(backgroundType);
  const managing = currentSubSection === 'source';

  useEffect(() => {
    if (managing && !usingImage) {
      onSubSectionChange(null, sectionName);
    }
  }, [managing, usingImage, onSubSectionChange, sectionName]);

  const removePack = (pack: MarketplaceItem) => {
    uninstallWithUndo(pack);
    postEvent('marketplace-item', `${pack.name} uninstalled`);
  };

  if (currentSubSection?.startsWith('source/')) {
    return <PackSettings id={packFromPath(currentSubSection.slice('source/'.length))} />;
  }

  if (currentSubSection === 'hidden') {
    return <HiddenPhotos />;
  }

  if (currentSubSection === 'photo') {
    return <PhotoSettings />;
  }

  if (managing && usingImage) {
    return backgroundType === 'custom' ? (
      <CustomSettings />
    ) : (
      <SourceSection
        packs={packs}
        onUninstall={removePack}
        onSettings={(pack) => navigate(packPath('/settings/background/source', packId(pack)))}
        onOpen={(pack) => {
          navigate(`/discover/item/${pack.id || pack.name}`);
          postEvent('marketplace', 'ItemPage viewed');
        }}
      />
    );
  }

  const gradient =
    backgroundType === 'random_gradient' ||
    (backgroundType === 'colour' && colour.includes('gradient('));

  const manage = () => onSubSectionChange('source', sectionName);

  return (
    <>
      <Header title={t('background.settings.title')} />

      <BackgroundPreview />

      <Group>
        <Row stacked title={t('background.settings.source.title')}>
          <SourceTiles />
        </Row>

        {backgroundType === 'photo_pack' && (
          <Row
            title={t('background.settings.installed_packs')}
            picture={<PackIcons type="photos" />}
            description={
              inUse.map(packName).join(', ') || t('background.settings.source.no_packs_on')
            }
            onClick={manage}
          />
        )}

        {backgroundType === 'photo_pack' && hidden > 0 && (
          <Row
            title={t('background.settings.hidden.title')}
            description={t('background.settings.hidden.count', { count: hidden })}
            onClick={() => onSubSectionChange('hidden', sectionName)}
          />
        )}

        {backgroundType === 'custom' && (
          <Row
            title={t('background.settings.source.custom.title')}
            description={t('background.settings.source.custom.manage')}
            onClick={manage}
          />
        )}

        {backgroundType === 'custom' && <CustomOrderRow />}
        {usingImage && <PhotoMatch />}
        {gradient && <MovingRows />}
        {backgroundType !== 'colour' && <FrequencyRow />}
      </Group>

      {backgroundType === 'colour' && <ColourSettings />}

      {usingImage && (
        <>
          <EffectsSettings />
          <DisplaySettings onPhoto={() => onSubSectionChange('photo', sectionName)} />
        </>
      )}

      <TextureSettings />
    </>
  );
}
