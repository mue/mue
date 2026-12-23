import {
  ChartColumnIcon,
  CompassIcon,
  ImageIcon,
  InfoIcon,
  LayoutDashboardIcon,
  PackageIcon,
  PaintRollerIcon,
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

type SidebarItem = { name: string; path: string; label: TranslationKey; icon: LucideIcon };

export const SIDEBAR_GROUPS: SidebarItem[][] = [
  [
    {
      name: 'widgets',
      path: '/settings/widgets',
      label: 'widgets.settings.title',
      icon: LayoutDashboardIcon,
    },
    {
      name: 'background',
      path: '/settings/background',
      label: 'background.settings.title',
      icon: ImageIcon,
    },
    {
      name: 'appearance',
      path: '/settings/appearance',
      label: 'settings.appearance.title',
      icon: PaintRollerIcon,
    },
    {
      name: 'general',
      path: '/settings/general',
      label: 'settings.groups.general',
      icon: SettingsIcon,
    },
  ],
  [
    { name: 'library', path: '/library/added', label: 'app.tabs.library', icon: PackageIcon },
    { name: 'discover', path: '/discover/all', label: 'app.tabs.discover', icon: CompassIcon },
  ],
  [
    {
      name: 'stats',
      path: '/settings/stats',
      label: 'stats.settings.title',
      icon: ChartColumnIcon,
    },
    { name: 'about', path: '/settings/about', label: 'settings.about.title', icon: InfoIcon },
  ],
];
