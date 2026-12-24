import { QuoteIcon } from 'lucide-react';

import { FREQUENCY_INTERVALS } from '@/lib/frequency-manager';

import { quoteSettings } from '@/features/quote/settings';
import { defineWidget } from '@/features/widgets/define';

export const quoteWidget = defineWidget({
  icon: QuoteIcon,
  title: 'quote.settings.title',
  about: 'quote.settings.about',
  sample: (t) => ({
    custom: [{ quote: t('quote.settings.sample.text'), author: t('quote.settings.sample.author') }],
  }),
  category: 'text',
  resizableWidth: true,
  defaults: quoteSettings,
  sharing: {
    zoom: 'look',
    type: 'content',
    frequency: 'look',
    custom: 'content',
    authorImage: 'look',
    authorLink: 'look',
    authorDetails: 'look',
    font: 'look',
    colour: 'look',
  },
  choices: {
    type: ['quote_pack', 'custom'],
    frequency: Object.keys(FREQUENCY_INTERVALS),
  },
  lists: { custom: { quote: '', author: '' } },
});
