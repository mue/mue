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
] as const;

export const pick = <T extends object, Key extends keyof T>(values: T, keys: readonly Key[]) => {
  return Object.fromEntries(
    keys.filter((key) => key in values).map((key) => [key, values[key]]),
  ) as Pick<T, Key>;
};

export const pickLook = ({ app, background }: Pick<Settings, 'app' | 'background'>) => ({
  ...pick(app, LOOK_FIELDS),
  background: pick(background, BACKGROUND_FIELDS),
});

export const keysOf = (type: WidgetType, kinds: string[]) => {
  return Object.entries(WIDGETS[type].sharing)
    .filter(([, sharing]) => kinds.includes(sharing))
    .map(([key]) => key);
};
