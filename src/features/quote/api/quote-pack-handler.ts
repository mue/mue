import type { PackHandler } from '@/features/marketplace/api/types';
import { requestNewQuote } from '@/lib/ui';
import { setSetting } from '@/lib/settings';

export const quotePackHandler: PackHandler = {
  install: () => {
    setSetting('quote.type', 'quote_pack');
    return { refresh: requestNewQuote };
  },

  uninstall: () => ({ refresh: requestNewQuote }),
};
