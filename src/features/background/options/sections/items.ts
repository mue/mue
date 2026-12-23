import type { Translate } from '@/lib/i18n';

export const sourceItems = (t: Translate, marketplaceEnabled: boolean) => [
  ...(marketplaceEnabled ? [{ value: 'photo_pack', text: t('marketplace.title') }] : []),
  { value: 'custom', text: t('background.settings.type.options.custom_image') },
  { value: 'colour', text: t('background.settings.type.options.custom_colour') },
  {
    value: 'random_colour',
    text: t('background.settings.type.options.random_colour'),
  },
  {
    value: 'random_gradient',
    text: t('background.settings.type.options.random_gradient'),
  },
];

export const qualityItems = (t: Translate) =>
  (['original', 'high', 'normal', 'datasaver'] as const).map((value) => ({
    value,
    text: t(`background.settings.source.quality.options.${value}`),
  }));

export const filterItems = (t: Translate) => [
  {
    value: 'none',
    text: t('navbar.settings.refresh.options.none'),
  },
  ...(['grayscale', 'sepia', 'invert', 'saturate', 'contrast'] as const).map((value) => ({
    value,
    text: t(`background.settings.effects.filters.options.${value}`),
  })),
];
