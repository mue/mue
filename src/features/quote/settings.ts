import type { Frequency } from '@/lib/frequency-manager';

import { widgetAppearance } from '@/features/widgets/appearance';

export const JUST_A_NAME = 'none';

export type CustomQuote = { quote: string; author: string; person?: string };

export const quoteSettings = {
  enabled: true,
  zoom: 100,
  type: 'quote_pack' as 'quote_pack' | 'custom',
  frequency: 'refresh' as Frequency,
  custom: [] as CustomQuote[],
  exclude: [] as string[],
  ...widgetAppearance,
};

export const quoteInfoSettings = {
  enabled: true,
  zoom: 100,
  quote: 'quote',
  image: true,
  link: true,
  beneath: true,
  ...widgetAppearance,
};
