import { useEffect } from 'react';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { ReportButton } from '@/components/settings/report-button';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { ColourSettings } from '@/features/background/options/colour';
import { CustomSettings } from '@/features/background/options/custom';
import { BackgroundPreview } from '@/features/background/options/sections/background-preview';
import {
  DisplaySettings,
  FrequencyRow,
} from '@/features/background/options/sections/display-settings';
import { EffectsSettings } from '@/features/background/options/sections/effects-settings';
import { SourceSection } from '@/features/background/options/sections/source-section';
import { SourceTiles } from '@/features/background/options/sections/source-tiles';
import { backgroundState } from '@/features/background/state';
import { uninstallWithUndo } from '@/features/marketplace/api/uninstall';
import { PackSettings } from '@/features/marketplace/components/pack-settings';
import { packId, useInstalled } from '@/features/marketplace/library';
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
  const packCache = useStore(backgroundState, (state) => state.packCache);

  const packs = useInstalled().filter((item) => item.type === 'photos');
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

  const photoCount = () => {
    return packs.reduce(
      (total, pack) =>
        total +
        (pack.api_enabled
          ? packCache[pack.id ?? '']?.photos.length || 0
          : pack.photos?.length || 0),
      0,
    );
  };

  if (currentSubSection?.startsWith('source/')) {
    return <PackSettings id={packFromPath(currentSubSection.slice('source/'.length))} />;
  }

  if (managing && usingImage) {
    return (
      <>
        <Header title={t('background.settings.source.title')} />

        {backgroundType === 'custom' ? (
          <CustomSettings />
        ) : (
          <SourceSection
            packs={packs}
            photoCount={photoCount()}
            onUninstall={removePack}
            onSettings={(pack) => navigate(packPath('/settings/background/source', packId(pack)))}
            onGetMore={() => navigate('/discover/photo_packs')}
            onOpen={(pack) => {
              navigate(`/discover/item/${pack.id || pack.name}`);
              postEvent('marketplace', 'ItemPage viewed');
            }}
          />
        )}
      </>
    );
  }

  const title = t('background.settings.title');
  const manage = () => onSubSectionChange('source', sectionName);

  return (
    <>
      <Header title={title}>
        <ReportButton title={title} />
      </Header>

      <BackgroundPreview />

      <Group>
        <Row stacked title={t('background.settings.source.title')}>
          <SourceTiles />
        </Row>

        {backgroundType === 'photo_pack' && (
          <Row
            title={t('background.settings.installed_packs')}
            description={`${t('background.settings.source.pack_count', { count: packs.length })}, ${t('background.settings.source.photo_count', { count: photoCount() })}`}
            onClick={manage}
          />
        )}

        {backgroundType === 'custom' && (
          <Row
            title={t('background.settings.source.custom.title')}
            description={t('background.settings.source.custom.manage')}
            onClick={manage}
          />
        )}

        {backgroundType !== 'colour' && <FrequencyRow />}
      </Group>

      {backgroundType === 'colour' && <ColourSettings />}

      {usingImage && (
        <>
          <EffectsSettings />
          <DisplaySettings />
        </>
      )}
    </>
  );
}
