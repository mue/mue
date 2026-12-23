import {
  BadgeAlertIcon,
  BookmarkIcon,
  BugIcon,
  ChartColumnIcon,
  ImageIcon,
  InfoIcon,
  LanguagesIcon,
  LayoutDashboardIcon,
  LibraryBigIcon,
  MenuIcon,
  PaintRollerIcon,
  QuoteIcon,
  SettingsIcon,
  type LucideIcon,
} from 'lucide-react';

import type { TranslationKey } from '@/lib/i18n';

export const TAB_TYPES = {
  SETTINGS: 'settings',
  LIBRARY: 'library',
  DISCOVER: 'discover',
} as const;

export type TabType = (typeof TAB_TYPES)[keyof typeof TAB_TYPES];

type SidebarItem = { icon: LucideIcon; group?: TranslationKey };

export const SIDEBAR_ITEMS: Record<string, SidebarItem | undefined> = {
  widgets: { icon: LayoutDashboardIcon, group: 'settings.groups.tab' },
  background: { icon: ImageIcon, group: 'settings.groups.tab' },
  navbar: { icon: MenuIcon, group: 'settings.groups.tab' },
  appearance: { icon: PaintRollerIcon, group: 'settings.groups.general' },
  language: { icon: LanguagesIcon, group: 'settings.groups.general' },
  advanced: { icon: SettingsIcon, group: 'settings.groups.general' },
  stats: { icon: ChartColumnIcon, group: 'settings.groups.general' },
  experimental: { icon: BugIcon, group: 'settings.groups.general' },
  changelog: { icon: BadgeAlertIcon, group: 'app.name' },
  about: { icon: InfoIcon, group: 'app.name' },
  all: { icon: BookmarkIcon },
  photo_packs: { icon: ImageIcon },
  quote_packs: { icon: QuoteIcon },
  preset_settings: { icon: SettingsIcon },
  collections: { icon: LibraryBigIcon },
};

const SETTINGS_ONLY_SECTIONS = [
  'appearance',
  'advanced',
  'experimental',
  'language',
  'changelog',
  'about',
];

export const settingsSectionKey = (name: string) => {
  return SETTINGS_ONLY_SECTIONS.includes(name) ? `settings.${name}` : `${name}.settings`;
};

export const WINDOW_TABS: { tab: TabType; messageKey: TranslationKey }[] = [
  { tab: TAB_TYPES.SETTINGS, messageKey: 'app.tabs.settings' },
  { tab: TAB_TYPES.LIBRARY, messageKey: 'app.tabs.library' },
  { tab: TAB_TYPES.DISCOVER, messageKey: 'app.tabs.discover' },
];
