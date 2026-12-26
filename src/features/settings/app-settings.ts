import type { FontSource } from '@/features/settings/api/look/fonts';
import type { TabIconStyle } from '@/features/settings/api/tab-icon/tab-icon';
import type { GalleryTheme, Palette, Theme } from '@/features/settings/api/theme/theme';
import { pageSurface } from '@/features/settings/surface';

export type Font = { family: string; weight: string; style: string };

export const unsetFont: Font = { family: '', weight: '', style: '' };

export const appSettings = {
  theme: 'auto' as Theme,
  palette: { background: '#1d2433', text: '', accent: '#8ab4ff' } as Palette,
  galleryTheme: { name: '', background: '', text: '', accent: '' } as GalleryTheme,
  themeWidgets: true,
  accent: '',
  widgetColour: '',
  language: 'en-GB',
  localeFormatting: true,
  tabName: '',
  tabIconStyle: 'mue' as TabIconStyle,
  tabIcon: '',
  timezone: 'auto',
  offlineMode: false,
  animations: true,
  textShadow: 'new' as 'new' | 'old' | 'none',
  widgetStyle: 'new' as 'new' | 'legacy',
  toastDuration: 5000,
  widgetSize: 100,
  customCss: '',
  styles: '',
  widgetFont: { family: '', weight: '400', style: 'normal' } as Font,
  settingsFont: { family: '', weight: '400', style: 'normal' } as Font,
  fontSource: 'google' as FontSource,
  surface: pageSurface,
  imageProxy: false,
  sync: false,
};
