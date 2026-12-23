import type { Translate } from '@/lib/i18n';

export const sourceItems = (t: Translate, marketplaceEnabled: boolean) => [
  ...(marketplaceEnabled
    ? [{ value: 'photo_pack', text: t('modals.main.marketplace.title') }]
    : []),
  { value: 'custom', text: t('modals.main.settings.sections.background.type.custom_image') },
  { value: 'colour', text: t('modals.main.settings.sections.background.type.custom_colour') },
  {
    value: 'random_colour',
    text: t('modals.main.settings.sections.background.type.random_colour'),
  },
  {
    value: 'random_gradient',
    text: t('modals.main.settings.sections.background.type.random_gradient'),
  },
];

export const qualityItems = (t: Translate) =>
  (['original', 'high', 'normal', 'datasaver'] as const).map((value) => ({
    value,
    text: t(`modals.main.settings.sections.background.source.quality.${value}`),
  }));

export const filterItems = (t: Translate) => [
  {
    value: 'none',
    text: t('modals.main.settings.sections.appearance.navbar.refresh_options.none'),
  },
  ...(['grayscale', 'sepia', 'invert', 'saturate', 'contrast'] as const).map((value) => ({
    value,
    text: t(`modals.main.settings.sections.background.effects.filters.${value}`),
  })),
];
