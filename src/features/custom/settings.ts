import type { SavedEntries } from '@mue/widget-kit/recipe';

import { widgetAppearance } from '@/features/widgets/appearance';

export type CustomCard = 'auto' | 'glass' | 'plain';

export const customSettings = {
  recipe: '',
  options: {} as Record<string, unknown>,
  saved: {} as SavedEntries,
  name: '',
  card: 'auto' as CustomCard,
  zoom: 100,
  ...widgetAppearance,
};
