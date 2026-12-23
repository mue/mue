import {
  BadgeAlertIcon,
  BookmarkIcon,
  BugIcon,
  ChartColumnIcon,
  CompassIcon,
  ImageIcon,
  InfoIcon,
  LanguagesIcon,
  LayoutDashboardIcon,
  LibraryBigIcon,
  MenuIcon,
  PaintRollerIcon,
  QuoteIcon,
  SettingsIcon,
  SlidersHorizontalIcon,
  type LucideIcon,
} from 'lucide-react';

import type { TranslationKey } from '@/lib/i18n';

export const TAB_TYPES = {
  SETTINGS: 'settings',
  LIBRARY: 'library',
  DISCOVER: 'discover',
} as const;

export type TabType = (typeof TAB_TYPES)[keyof typeof TAB_TYPES];

export const SIDEBAR_ITEMS: Record<string, { icon: LucideIcon; divided?: boolean } | undefined> = {
  widgets: { icon: LayoutDashboardIcon },
  background: { icon: ImageIcon },
  navbar: { icon: MenuIcon, divided: true },
  appearance: { icon: PaintRollerIcon },
  language: { icon: LanguagesIcon, divided: true },
  advanced: { icon: SettingsIcon },
  stats: { icon: ChartColumnIcon },
  experimental: { icon: BugIcon, divided: true },
  changelog: { icon: BadgeAlertIcon },
  about: { icon: InfoIcon },
  all: { icon: BookmarkIcon, divided: true },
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

export const NAVBAR_BUTTONS: { tab: TabType; icon: LucideIcon; messageKey: TranslationKey }[] = [
  { tab: TAB_TYPES.SETTINGS, icon: SlidersHorizontalIcon, messageKey: 'app.tabs.settings' },
  { tab: TAB_TYPES.LIBRARY, icon: BookmarkIcon, messageKey: 'app.tabs.library' },
  { tab: TAB_TYPES.DISCOVER, icon: CompassIcon, messageKey: 'app.tabs.discover' },
];
