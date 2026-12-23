import { useEffect } from 'react';
import { useStore } from 'zustand';
import { MdOutlineAutoAwesome, MdPhotoLibrary } from 'react-icons/md';
import { useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Header } from '@/components/settings/header';
import { Section } from '@/components/settings/section';
import { postEvent } from '@/features/stats/api/stats';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { useInstalled } from '@/features/marketplace/library';
import { backgroundState } from '@/features/background/state';
import { uninstall } from '@/features/marketplace/api/uninstall';
import { ColourSettings } from '@/features/background/options/colour';
import { CustomSettings } from '@/features/background/options/custom';
import { DisplaySettings } from '@/features/background/options/sections/display-settings';
import { EffectsSettings } from '@/features/background/options/sections/effects-settings';
import { sourceItems } from '@/features/background/options/sections/items';
import {
  SourceSection,
  type PhotoPack,
} from '@/features/background/options/sections/source-section';

const generated = ['colour', 'random_colour', 'random_gradient'];

type Props = {
  currentSubSection?: string | null;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  sectionName: string;
};

export function BackgroundOptions({ currentSubSection, onSubSectionChange, sectionName }: Props) {
  const t = useT();
  const navigate = useNavigate();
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

  const photoCount = () =>
    packs.reduce(
      (total, pack) =>
        total +
        (pack.api_enabled
          ? packCache[pack.id ?? '']?.photos.length || 0
          : pack.photos?.length || 0),
      0,
    );

  const sourceSettings = () => {
    if (backgroundType === 'custom') return <CustomSettings />;
    if (backgroundType === 'colour') return <ColourSettings />;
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
        icon={<MdPhotoLibrary />}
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
            icon={<MdOutlineAutoAwesome />}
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

export default BackgroundOptions;
