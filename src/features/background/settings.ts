import type { Frequency } from '@/lib/frequency-manager';

import type { Texture } from '@/features/background/media/look/texture';
import { widgetAppearance } from '@/features/widgets/appearance';

export type BackgroundType =
  | 'photo_pack'
  | 'custom'
  | 'colour'
  | 'random_colour'
  | 'random_gradient';

export type MovingSpeed = 'slow' | 'medium' | 'fast';

export type BackgroundFit = 'fill' | 'fit';

export type PhotoMatch = 'none' | 'time' | 'theme';

export type PhotoQuality = 'auto' | 'datasaver' | 'normal' | 'high';

export const backgroundSettings = {
  enabled: true,
  type: 'photo_pack' as BackgroundType,
  frequency: 'refresh' as Frequency,
  transition: true,
  blur: 0,
  brightness: 90,
  filter: 'none',
  filterAmount: 0,
  videoLoop: true,
  videoMute: true,
  videoVolume: 100,
  videoSpeed: 100,
  photoInformation: true,
  photoMap: true,
  mapCrosshair: false,
  colour: 'rgb(0,0,0)',
  customSort: 'date_desc',
  customOrder: 'random' as 'random' | 'sorted',
  exclude: [] as string[],
  texture: 'none' as Texture,
  textureAmount: 20,
  textureSize: 100,
  moving: false,
  movingSpeed: 'slow' as MovingSpeed,
  fit: 'fill' as BackgroundFit,
  match: 'none' as PhotoMatch,
  quality: 'auto' as PhotoQuality,
  dayFolders: { morning: '', afternoon: '', evening: '', night: '' },
  dayPacks: { morning: '', afternoon: '', evening: '', night: '' },
  themeFolders: { light: '', dark: '' },
  themePacks: { light: '', dark: '' },
};

export const photoInfoSettings = {
  zoom: 100,
  layout: 'card' as 'card' | 'compact' | 'text',
  title: true,
  ...widgetAppearance,
};
