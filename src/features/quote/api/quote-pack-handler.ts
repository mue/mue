import { setSetting } from '@/lib/settings';
import { requestNewQuote } from '@/lib/ui';

import type { PackHandler } from '@/features/marketplace/api/types';

export const quotePackHandler: PackHandler = {
  install: () => {
    setSetting('quote.type', 'quote_pack');
    return { refresh: requestNewQuote };
  },

  uninstall: () => ({ refresh: requestNewQuote }),
};
