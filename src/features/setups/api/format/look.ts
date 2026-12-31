import type { Settings } from '@/lib/settings';

import { WIDGETS, type WidgetType } from '@/features/widgets/registry/registry';

const LOOK_FIELDS = [
  'theme',
  'palette',
  'accent',
  'widgetStyle',
  'textShadow',
  'animations',
  'widgetFont',
  'themeWidgets',
  'widgetSize',
  'widgetColour',
  'surface',
  'styles',
] as const;

const BACKGROUND_FIELDS = [
  'enabled',
  'type',
  'colour',
  'blur',
  'brightness',
  'filter',
  'filterAmount',
  'transition',
  'photoInformation',
  'texture',
  'textureAmount',
  'textureSize',
  'moving',
  'movingSpeed',
  'fit',
  'photoMap',
  'mapCrosshair',
] as const;

const PHOTO_INFO_FIELDS = ['zoom', 'layout', 'title', 'colour', 'font', 'surface'] as const;

export const ADDED_LATER = {
  app: ['widgetSize'],
  background: ['movingSpeed', 'fit', 'photoMap', 'mapCrosshair'],
};

export const pick = <T extends object, Key extends keyof T>(values: T, keys: readonly Key[]) => {
  return Object.fromEntries(
    keys.filter((key) => key in values).map((key) => [key, values[key]]),
  ) as Pick<T, Key>;
};

type Looked = Pick<Settings, 'app' | 'background' | 'photoInfo'>;

export const pickLook = ({ app, background, photoInfo }: Looked) => ({
  ...pick(app, LOOK_FIELDS),
  background: pick(background, BACKGROUND_FIELDS),
  photoInfo: pick(photoInfo, PHOTO_INFO_FIELDS),
});

export const keysOf = (type: WidgetType, kinds: string[]) => {
  return Object.entries(WIDGETS[type].sharing)
    .filter(([, sharing]) => kinds.includes(sharing))
    .map(([key]) => key);
};
