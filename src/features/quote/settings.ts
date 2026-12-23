import type { Frequency } from '@/lib/frequency-manager';

import { unsetFont } from '@/features/settings/app-settings';

export type CustomQuote = { quote: string; author: string };

export const quoteSettings = {
  enabled: true,
  zoom: 100,
  type: 'quote_pack' as 'quote_pack' | 'custom',
  frequency: 'refresh' as Frequency,
  custom: [] as CustomQuote[],
  buttons: { copy: false, share: false, favourite: false },
  authorImage: true,
  authorLink: true,
  authorDetails: true,
  font: unsetFont,
  colour: '',
};
