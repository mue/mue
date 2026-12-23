import { useEffect, useState } from 'react';
import { MdOutlineAutoAwesome, MdPhotoLibrary } from 'react-icons/md';
import { useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Header } from '@/components/settings/header';
import { Section } from '@/components/settings/section';
import { API_URL } from '@/config/constants';
import { postEvent } from '@/features/stats/api/stats';
import { useT } from '@/lib/i18n';
import { getRawSetting, useRawSetting, useSetting } from '@/lib/settings';
import { uninstall } from '@/features/marketplace/api/uninstall';
import { clearQueuesOnSettingChange } from '@/features/background/api/queue-operations';
import { ColourSettings } from '@/features/background/options/colour';
import { CustomSettings } from '@/features/background/options/custom';
import { APISettings, type Category } from '@/features/background/options/sections/api-settings';
import { DisplaySettings } from '@/features/background/options/sections/display-settings';
import { EffectsSettings } from '@/features/background/options/sections/effects-settings';
import { sourceItems } from '@/features/background/options/sections/items';
import {
  SourceSection,
  type PhotoPack,
} from '@/features/background/options/sections/source-section';

const generated = ['colour', 'random_colour', 'random_gradient'];

const isOffline = () => navigator.onLine === false || getRawSetting('offlineMode') === 'true';

type Props = {
  currentSubSection?: string | null;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  sectionName: string;
};

export function BackgroundOptions({ currentSubSection, onSubSectionChange, sectionName }: Props) {
  const t = useT();
  const navigate = useNavigate();
  const backgroundType = useSetting('backgroundType');
  const backgroundAPI = useSetting('backgroundAPI');
  const photoPacksSet = useRawSetting('photo_packs');
  const packCache = useRawSetting('api_pack_cache');
  const installed = useSetting('installed');
  const packs = (Array.isArray(installed) ? (installed as PhotoPack[]) : []).filter(
    (item) => item.type === 'photos',
  );
  const marketplaceEnabled = packs.length > 0;
  const [categories, setCategories] = useState<Category[] | 'loading' | 'offline'>(() =>
    isOffline() ? 'offline' : 'loading',
  );

  useEffect(() => {
    if (generated.includes(backgroundType) && currentSubSection !== 'source') {
      onSubSectionChange('source', sectionName);
    }
  }, [backgroundType, currentSubSection, onSubSectionChange, sectionName]);

  useEffect(() => {
    if (isOffline()) return;

    const controller = new AbortController();
    fetch(`${API_URL}/images/categories`, { signal: controller.signal })
      .then((response) => response.json())
      .then((data: Category[]) => {
        if (controller.signal.aborted) return;
        setCategories(
          backgroundAPI === 'mue' ? data : data.map(({ count: _count, ...category }) => category),
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) setCategories('offline');
      });

    return () => controller.abort();
  }, [backgroundAPI]);

  const changeType = () => clearQueuesOnSettingChange('backgroundType');

  const removePack = (type: string, name: string) => {
    uninstall(type, name);
    toast(t('toasts.uninstalled'));
    postEvent('marketplace-item', `${name} uninstalled`);
    window.dispatchEvent(new Event('installedAddonsChanged'));
  };

  const photoCount = () => {
    const cache = JSON.parse(packCache || '{}');
    return packs.reduce(
      (total, pack) =>
        total +
        (pack.api_enabled
          ? cache[pack.id as string]?.photos?.length || 0
          : pack.photos?.length || 0),
      0,
    );
  };

  const sourceSettings = () => {
    if (backgroundType === 'custom') return <CustomSettings />;
    if (backgroundType === 'colour') return <ColourSettings />;
    if (backgroundType === 'random_colour' || backgroundType === 'random_gradient') return null;
    if (photoPacksSet && backgroundType !== 'api') return null;
    return <APISettings backgroundAPI={backgroundAPI} categories={categories} />;
  };

  const usingImage = !generated.includes(backgroundType);
  const showEffects = backgroundType === 'api' || backgroundType === 'custom' || marketplaceEnabled;

  if (currentSubSection === 'source') {
    return (
      <>
        <Header
          title={t('modals.main.settings.sections.background.title')}
          secondaryTitle={t('modals.main.settings.sections.background.source.title')}
        />
        <SourceSection
          backgroundType={backgroundType}
          marketplaceEnabled={marketplaceEnabled}
          packs={packs}
          photoCount={photoCount()}
          onTypeChange={() => clearQueuesOnSettingChange('backgroundType')}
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
          title={t('modals.main.settings.sections.background.title')}
          secondaryTitle={t('modals.main.settings.sections.background.effects.title')}
        />
        {showEffects && <EffectsSettings />}
      </>
    );
  }

  return (
    <>
      <Header
        title={t('modals.main.settings.sections.background.title')}
        setting="background"
        element="#backgroundImage"
      />
      <Section
        icon={<MdPhotoLibrary />}
        title={t('modals.main.settings.sections.background.source.title')}
        subtitle={t('modals.main.settings.sections.background.source.subtitle')}
        onClick={() => onSubSectionChange('source', sectionName)}
        action={
          <Dropdown
            label={t('modals.main.settings.sections.background.type.title')}
            name="backgroundType"
            onChange={changeType}
            items={sourceItems(t, marketplaceEnabled)}
          />
        }
      />
      {showEffects && (
        <>
          <Section
            icon={<MdOutlineAutoAwesome />}
            title={t('modals.main.settings.sections.background.effects.title')}
            subtitle={t('modals.main.settings.sections.background.effects.subtitle')}
            onClick={() => onSubSectionChange('effects', sectionName)}
          />
          <DisplaySettings usingImage={usingImage} />
        </>
      )}
    </>
  );
}

export default BackgroundOptions;
