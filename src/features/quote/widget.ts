import { QuoteIcon, UserRoundIcon } from 'lucide-react';

import { FREQUENCY_INTERVALS } from '@/lib/frequency-manager';

import { type CustomQuote, quoteInfoSettings, quoteSettings } from '@/features/quote/settings';
import { appearanceChoices, appearanceSharing } from '@/features/widgets/appearance';
import { defineWidget } from '@/features/widgets/registry/define-widget';

const PERSON = /^(Q\d{1,12}|none)$/;

export const quoteWidget = defineWidget({
  icon: QuoteIcon,
  title: 'quote.settings.title',
  sample: (t) => ({
    custom: [{ quote: t('quote.settings.sample.text'), author: t('quote.settings.sample.author') }],
  }),
  category: 'text',
  resizableWidth: true,
  boxed: true,
  defaults: quoteSettings,
  sharing: {
    zoom: 'look',
    type: 'content',
    frequency: 'look',
    custom: 'content',
    exclude: 'private',
    ...appearanceSharing,
  },
  choices: {
    type: ['quote_pack', 'custom'],
    frequency: Object.keys(FREQUENCY_INTERVALS),
    ...appearanceChoices,
  },
  lists: { custom: { quote: '', author: '', person: '' } },
  complete: (settings) => {
    const custom = (settings.custom as Partial<CustomQuote>[])
      .filter(({ quote }) => quote?.trim())
      .map(({ quote, author = '', person = '' }) => {
        return { quote, author, ...(PERSON.test(person) && { person }) };
      });

    return { ...settings, custom, type: custom.length ? settings.type : 'quote_pack' };
  },
});

export const quoteInfoWidget = defineWidget({
  icon: UserRoundIcon,
  title: 'quote_info.settings.title',
  category: 'text',
  choices: appearanceChoices,
  defaults: quoteInfoSettings,
  sharing: {
    zoom: 'look',
    quote: 'private',
    image: 'look',
    link: 'look',
    beneath: 'look',
    ...appearanceSharing,
  },
  links: ['quote'],
});
