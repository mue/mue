import { ImagesIcon, SparklesIcon } from 'lucide-react';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { Dropdown } from '@/components/settings/controls/dropdown';
import { Header } from '@/components/settings/header';
import { Section } from '@/components/settings/section';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { ColourSettings } from '@/features/background/options/colour';
import { CustomSettings } from '@/features/background/options/custom';
import { DisplaySettings } from '@/features/background/options/sections/display-settings';
import { EffectsSettings } from '@/features/background/options/sections/effects-settings';
import { sourceItems } from '@/features/background/options/sections/items';
import {
  SourceSection,
  type PhotoPack,
} from '@/features/background/options/sections/source-section';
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
  const marketplaceEnabled = packs.length > 0;

  useEffect(() => {
    if (generated.includes(backgroundType) && currentSubSection !== 'source') {
      onSubSectionChange('source', sectionName);
    }
  }, [backgroundType, currentSubSection, onSubSectionChange, sectionName]);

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

  const sourceSettings = () => {
    if (backgroundType === 'custom') {
      return <CustomSettings />;
    }

    if (backgroundType === 'colour') {
      return <ColourSettings />;
    }

    return null;
  };

  const usingImage = !generated.includes(backgroundType);
  const showEffects = backgroundType === 'custom' || marketplaceEnabled;

  if (currentSubSection === 'source') {
    return (
      <>
        <Header
          title={t('background.settings.title')}
          secondaryTitle={t('background.settings.source.title')}
        />

        <SourceSection
          backgroundType={backgroundType}
          marketplaceEnabled={marketplaceEnabled}
          packs={packs}
          photoCount={photoCount()}
          onUninstall={removePack}
          onGetMore={() => navigate('/discover/photo_packs')}
          onOpen={(pack) => {
            navigate(`/discover/item/${pack.id || pack.name}`);
            postEvent('marketplace', 'ItemPage viewed');
          }}
        />

        {sourceSettings()}
      </>
    );
  }

  if (currentSubSection === 'effects') {
    return (
      <>
        <Header
          title={t('background.settings.title')}
          secondaryTitle={t('background.settings.effects.title')}
        />

        {showEffects && <EffectsSettings />}
      </>
    );
  }

  return (
    <>
      <Header
        title={t('background.settings.title')}
        setting="background.enabled"
        element="#backgroundImage"
      />

      <Section
        icon={<ImagesIcon />}
        title={t('background.settings.source.title')}
        subtitle={t('background.settings.source.description')}
        onClick={() => onSubSectionChange('source', sectionName)}
        action={
          <Dropdown
            label={t('background.settings.type.title')}
            name="background.type"
            items={sourceItems(t, marketplaceEnabled)}
          />
        }
      />

      {showEffects && (
        <>
          <Section
            icon={<SparklesIcon />}
            title={t('background.settings.effects.title')}
            subtitle={t('background.settings.effects.description')}
            onClick={() => onSubSectionChange('effects', sectionName)}
          />

          <DisplaySettings usingImage={usingImage} />
        </>
      )}
    </>
  );
}
