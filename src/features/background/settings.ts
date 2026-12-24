import type { Frequency } from '@/lib/frequency-manager';

import type { Texture } from '@/features/background/media/texture';

export type BackgroundType =
  | 'photo_pack'
  | 'custom'
  | 'colour'
  | 'random_colour'
  | 'random_gradient';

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
  photoInformation: true,
  photoMap: true,
  mapCrosshair: false,
  colour: 'rgb(0,0,0)',
  customSort: 'date_desc',
  customOrder: 'random' as 'random' | 'sorted',
  exclude: [] as string[],
  texture: 'none' as Texture,
  textureAmount: 20,
  moving: false,
  dayPhotos: false,
  dayFolders: { morning: '', afternoon: '', evening: '', night: '' },
};
