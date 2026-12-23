import { useEffect } from 'react';
import { toast } from 'sonner';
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
import {
  SourceSection,
  type PhotoPack,
} from '@/features/background/options/sections/source-section';
import { SourceTiles } from '@/features/background/options/sections/source-tiles';
import { backgroundState } from '@/features/background/state';
import { uninstall } from '@/features/marketplace/api/uninstall';
import { useInstalled } from '@/features/marketplace/library';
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

  const packs = useInstalled().filter((item) => item.type === 'photos') as PhotoPack[];
  const usingImage = !generated.includes(backgroundType);
  const managing = currentSubSection === 'source';

  useEffect(() => {
    if (managing && !usingImage) {
      onSubSectionChange(null, sectionName);
    }
  }, [managing, usingImage, onSubSectionChange, sectionName]);

  const removePack = (type: string, name: string) => {
    uninstall(type, name);
    toast(t('toasts.uninstalled'));
    postEvent('marketplace-item', `${name} uninstalled`);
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
          <SourceTiles hasPacks={packs.length > 0 || backgroundType === 'photo_pack'} />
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
