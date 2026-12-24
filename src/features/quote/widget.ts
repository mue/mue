import { QuoteIcon, UserRoundIcon } from 'lucide-react';

import { FREQUENCY_INTERVALS } from '@/lib/frequency-manager';

import { quoteInfoSettings, quoteSettings, type CustomQuote } from '@/features/quote/settings';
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
    font: 'look',
    colour: 'look',
  },
  choices: {
    type: ['quote_pack', 'custom'],
    frequency: Object.keys(FREQUENCY_INTERVALS),
  },
  lists: { custom: { quote: '', author: '' } },
  complete: (settings) => {
    const custom = (settings.custom as Partial<CustomQuote>[])
      .filter(({ quote }) => quote?.trim())
      .map(({ quote, author = '' }) => ({ quote, author }));

    return { ...settings, custom, type: custom.length ? settings.type : 'quote_pack' };
  },
});

export const quoteInfoWidget = defineWidget({
  icon: UserRoundIcon,
  title: 'quote_info.settings.title',
  about: 'quote_info.settings.about',
  category: 'text',
  defaults: quoteInfoSettings,
  sharing: {
    zoom: 'look',
    quote: 'private',
    image: 'look',
    link: 'look',
    beneath: 'look',
    font: 'look',
    colour: 'look',
  },
  links: ['quote'],
});
