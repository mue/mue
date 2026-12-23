import type { IconType } from 'react-icons';
import type { Translate, TranslationKey } from '@/lib/i18n';
import {
  MdTune,
  MdBookmarks,
  MdExplore,
  MdMenu,
  MdEmojiPeople,
  MdAccessAlarm,
  MdOutlineFormatQuote,
  MdLink,
  MdDateRange,
  MdOutlineTextsms,
  MdOutlinePhoto,
  MdSearch,
  MdCloudQueue,
  MdFormatPaint,
  MdTranslate,
  MdOutlineSettings,
  MdBugReport,
  MdOutlineAssessment,
  MdOutlineNewReleases,
  MdInfoOutline,
  MdOutlineExtension,
  MdAddCircleOutline,
  MdViewAgenda,
  MdCollectionsBookmark,
} from 'react-icons/md';

export const TAB_TYPES = {
  SETTINGS: 'settings',
  LIBRARY: 'library',
  DISCOVER: 'discover',
} as const;

export type TabType = (typeof TAB_TYPES)[keyof typeof TAB_TYPES];

export const ICON_COMPONENTS = {
  SETTINGS: MdTune,
  LIBRARY: MdBookmarks,
  DISCOVER: MdExplore,
  NAVBAR: MdMenu,
  GREETING: MdEmojiPeople,
  TIME: MdAccessAlarm,
  QUOTE: MdOutlineFormatQuote,
  QUICKLINKS: MdLink,
  DATE: MdDateRange,
  MESSAGE: MdOutlineTextsms,
  BACKGROUND: MdOutlinePhoto,
  SEARCH: MdSearch,
  WEATHER: MdCloudQueue,
  APPEARANCE: MdFormatPaint,
  LANGUAGE: MdTranslate,
  ADVANCED: MdOutlineSettings,
  EXPERIMENTAL: MdBugReport,
  STATS: MdOutlineAssessment,
  CHANGELOG: MdOutlineNewReleases,
  ABOUT: MdInfoOutline,
  ADDED: MdOutlineExtension,
  CREATE: MdAddCircleOutline,
  OVERVIEW: MdViewAgenda,
  COLLECTIONS: MdCollectionsBookmark,
};

export const MESSAGE_KEYS = {
  OVERVIEW: 'settings.order.title',
  SETTINGS: 'app.tabs.settings',
  LIBRARY: 'app.tabs.library',
  DISCOVER: 'app.tabs.discover',
  NAVBAR: 'navbar.settings.title',
  GREETING: 'greeting.settings.title',
  TIME: 'time.settings.title',
  QUICKLINKS: 'quicklinks.settings.title',
  QUOTE: 'quote.settings.title',
  DATE: 'date.settings.title',
  MESSAGE: 'message.settings.title',
  BACKGROUND: 'background.settings.title',
  SEARCH: 'search.settings.title',
  WEATHER: 'weather.settings.title',
  APPEARANCE: 'settings.appearance.title',
  LANGUAGE: 'settings.language.title',
  ADVANCED: 'settings.advanced.title',
  STATS: 'stats.settings.title',
  EXPERIMENTAL: 'settings.experimental.title',
  CHANGELOG: 'settings.changelog.title',
  ABOUT: 'settings.about.title',
  ADDED: 'marketplace.library.added',
  CREATE: 'marketplace.library.create',
  ALL_MARKETPLACE: 'marketplace.categories.all',
  PHOTO_PACKS: 'marketplace.categories.photo_packs',
  QUOTE_PACKS: 'marketplace.categories.quote_packs',
  PRESET_SETTINGS: 'marketplace.categories.preset_settings',
  COLLECTIONS: 'marketplace.categories.collections',
} as const satisfies Record<string, TranslationKey>;

const LABEL_ICONS: [TranslationKey, IconType][] = [
  [MESSAGE_KEYS.OVERVIEW, ICON_COMPONENTS.OVERVIEW],
  [MESSAGE_KEYS.SETTINGS, ICON_COMPONENTS.SETTINGS],
  [MESSAGE_KEYS.LIBRARY, ICON_COMPONENTS.LIBRARY],
  [MESSAGE_KEYS.DISCOVER, ICON_COMPONENTS.DISCOVER],
  [MESSAGE_KEYS.NAVBAR, ICON_COMPONENTS.NAVBAR],
  [MESSAGE_KEYS.GREETING, ICON_COMPONENTS.GREETING],
  [MESSAGE_KEYS.TIME, ICON_COMPONENTS.TIME],
  [MESSAGE_KEYS.QUICKLINKS, ICON_COMPONENTS.QUICKLINKS],
  [MESSAGE_KEYS.QUOTE, ICON_COMPONENTS.QUOTE],
  [MESSAGE_KEYS.DATE, ICON_COMPONENTS.DATE],
  [MESSAGE_KEYS.MESSAGE, ICON_COMPONENTS.MESSAGE],
  [MESSAGE_KEYS.BACKGROUND, ICON_COMPONENTS.BACKGROUND],
  [MESSAGE_KEYS.SEARCH, ICON_COMPONENTS.SEARCH],
  [MESSAGE_KEYS.WEATHER, ICON_COMPONENTS.WEATHER],
  [MESSAGE_KEYS.APPEARANCE, ICON_COMPONENTS.APPEARANCE],
  [MESSAGE_KEYS.LANGUAGE, ICON_COMPONENTS.LANGUAGE],
  [MESSAGE_KEYS.ADVANCED, ICON_COMPONENTS.ADVANCED],
  [MESSAGE_KEYS.STATS, ICON_COMPONENTS.STATS],
  [MESSAGE_KEYS.EXPERIMENTAL, ICON_COMPONENTS.EXPERIMENTAL],
  [MESSAGE_KEYS.CHANGELOG, ICON_COMPONENTS.CHANGELOG],
  [MESSAGE_KEYS.ABOUT, ICON_COMPONENTS.ABOUT],
  [MESSAGE_KEYS.ADDED, ICON_COMPONENTS.ADDED],
  [MESSAGE_KEYS.CREATE, ICON_COMPONENTS.CREATE],
  [MESSAGE_KEYS.ALL_MARKETPLACE, ICON_COMPONENTS.LIBRARY],
  [MESSAGE_KEYS.PHOTO_PACKS, ICON_COMPONENTS.BACKGROUND],
  [MESSAGE_KEYS.QUOTE_PACKS, ICON_COMPONENTS.QUOTE],
  [MESSAGE_KEYS.PRESET_SETTINGS, ICON_COMPONENTS.ADVANCED],
  [MESSAGE_KEYS.COLLECTIONS, ICON_COMPONENTS.COLLECTIONS],
];

const SETTINGS_ONLY_SECTIONS = [
  'appearance',
  'order',
  'advanced',
  'experimental',
  'language',
  'changelog',
  'about',
];

export const settingsSectionKey = (name: string) =>
  SETTINGS_ONLY_SECTIONS.includes(name) ? `settings.${name}` : `${name}.settings`;

export const getIconComponent = (label: string, t: Translate) =>
  LABEL_ICONS.find(([key]) => t(key) === label)?.[1];

export const NAVBAR_BUTTONS: { tab: TabType; icon: IconType; messageKey: TranslationKey }[] = [
  {
    tab: TAB_TYPES.SETTINGS,
    icon: ICON_COMPONENTS.SETTINGS,
    messageKey: 'app.tabs.settings',
  },
  {
    tab: TAB_TYPES.LIBRARY,
    icon: ICON_COMPONENTS.LIBRARY,
    messageKey: 'app.tabs.library',
  },
  {
    tab: TAB_TYPES.DISCOVER,
    icon: ICON_COMPONENTS.DISCOVER,
    messageKey: 'app.tabs.discover',
  },
];

export const DIVIDER_LABELS: TranslationKey[] = [
  'weather.settings.title',
  'settings.language.title',
  'marketplace.categories.all',
  'settings.experimental.title',
];
