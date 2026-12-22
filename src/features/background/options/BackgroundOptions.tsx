import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { MdOutlineAutoAwesome, MdOutlineKeyboardArrowRight, MdPhotoLibrary } from 'react-icons/md';
import { useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { Dropdown } from 'components/Form/Settings';
import { Header } from 'components/Layout/Settings';
import variables from 'config/variables';
import { useT } from 'contexts';
import { useRawSetting, useSetting } from 'lib/settings';
import EventBus from 'utils/eventbus';
import { uninstall } from 'utils/marketplace';
import { clearQueuesOnSettingChange } from 'utils/queueOperations';
import { ColourSettings } from './Colour';
import LegacyCustomSettings from './Custom';
import { APISettings, type Category } from './sections/APISettings';
import { DisplaySettings } from './sections/DisplaySettings';
import { EffectsSettings } from './sections/EffectsSettings';
import { sourceItems } from './sections/items';
import { SourceSection, type PhotoPack } from './sections/SourceSection';

const CustomSettings = LegacyCustomSettings as ComponentType;

const background = 'modals.main.settings.sections.background';
const generated = ['colour', 'random_colour', 'random_gradient'];

type CardProps = {
  icon: ReactNode;
  title: string;
  subtitle: string;
  onClick: () => void;
  action?: ReactNode;
};

function NavigationCard({ icon, title, subtitle, onClick, action }: CardProps) {
  return (
    <div
      className="moreSettings"
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          onClick();
        }
      }}
    >
      <div className="left">
        {icon}
        <div className="content">
          <span className="title">{title}</span>
          <span className="subtitle">{subtitle}</span>
        </div>
      </div>
      <div className="action">{action || <MdOutlineKeyboardArrowRight />}</div>
    </div>
  );
}

const isOffline = () =>
  navigator.onLine === false || localStorage.getItem('offlineMode') === 'true';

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
    fetch(`${variables.constants.API_URL}/images/categories`, { signal: controller.signal })
      .then((response) => response.json())
      .then((data: Category[]) => {
        if (controller.signal.aborted) return;
        setCategories(
          backgroundAPI === 'mue' ? data : data.map(({ count: _count, ...category }) => category),
        );
      })
      .catch(() => {});

    return () => controller.abort();
  }, [backgroundAPI]);

  const changeType = (value: string) => {
    clearQueuesOnSettingChange('backgroundType');
    if (value === 'custom') {
      EventBus.emit('refresh', 'background');
    }
  };

  const removePack = (type: string, name: string) => {
    uninstall(type, name);
    toast(t('toasts.uninstalled'));
    variables.stats.postEvent('marketplace-item', `${name} uninstalled`);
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
        <Header title={t(`${background}.title`)} secondaryTitle={t(`${background}.source.title`)} />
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
            variables.stats.postEvent('marketplace', 'ItemPage viewed');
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
          title={t(`${background}.title`)}
          secondaryTitle={t(`${background}.effects.title`)}
        />
        {showEffects && <EffectsSettings />}
      </>
    );
  }

  return (
    <>
      <Header
        title={t(`${background}.title`)}
        setting="background"
        category="background"
        element="#backgroundImage"
      />
      <NavigationCard
        icon={<MdPhotoLibrary />}
        title={t(`${background}.source.title`)}
        subtitle={t(`${background}.source.subtitle`)}
        onClick={() => onSubSectionChange('source', sectionName)}
        action={
          <Dropdown
            label={t(`${background}.type.title`)}
            name="backgroundType"
            onChange={changeType}
            category="background"
            items={sourceItems(t, marketplaceEnabled)}
          />
        }
      />
      {showEffects && (
        <>
          <NavigationCard
            icon={<MdOutlineAutoAwesome />}
            title={t(`${background}.effects.title`)}
            subtitle={t(`${background}.effects.subtitle`)}
            onClick={() => onSubSectionChange('effects', sectionName)}
          />
          <DisplaySettings usingImage={usingImage} />
        </>
      )}
    </>
  );
}

export default BackgroundOptions;
