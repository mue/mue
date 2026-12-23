import { getRawSetting, setRawSetting } from '@/lib/settings';
export const getDefaultConfig = () => ({
  layoutMode: 'flex',
  gridColumns: 'auto' as string | number,
  gridRows: 'auto' as string | number,
  itemsPerPage: null as number | null,
  displayStyle: getRawSetting('quickLinksStyle') || 'icon',
  showTooltips: getRawSetting('quicklinkstooltip') !== 'false',
  openInNewTab: getRawSetting('quicklinksnewtab') === 'true',
  zoom: Number(getRawSetting('zoomQuicklinks') || 100),
  groupingEnabled: false,
  showGroupHeaders: true,
  collapsibleGroups: true,
  bookmarkSyncEnabled: false,
  bookmarkFolderId: null as string | null,
  syncDirection: 'import_only' as 'import_only' | 'two_way',
  autoSyncInterval: 0,
  lastSyncTimestamp: null as number | null,
  iconFallbackChain: ['icon.horse', 'google', 'duckduckgo', 'placeholder'],
  customIconsEnabled: true,
  responsiveBreakpoints: { mobile: 768, tablet: 1024 },
});

type Config = ReturnType<typeof getDefaultConfig>;

export const readConfig = (): Config => {
  try {
    const raw = getRawSetting('quicklinks_config');
    return raw ? { ...getDefaultConfig(), ...JSON.parse(raw) } : getDefaultConfig();
  } catch (e) {
    console.warn('Failed to parse quicklinks config, using defaults', e);
    return getDefaultConfig();
  }
};

export const writeConfig = (config: Config) => {
  try {
    setRawSetting('quicklinks_config', JSON.stringify(config));
    return true;
  } catch (e) {
    console.error('Failed to write quicklinks config:', e);
    return false;
  }
};
