import { getSetting, setSetting } from '@/lib/settings';
import { requestNewQuote } from '@/lib/ui';

import type { PackHandler } from '@/features/marketplace/api/install/types';
import { packId } from '@/features/marketplace/library';
import { quoteState } from '@/features/quote/state';

export const quotePackHandler: PackHandler = {
  install: (pack, { enabled }) => {
    if (!enabled) {
      return {};
    }

    const { waitingPack, favourite } = quoteState.getState();
    const previousType = waitingPack?.previousType ?? getSetting('quote.type');

    quoteState.setState({ waitingPack: { id: packId(pack), previousType } });
    setSetting('quote.type', 'quote_pack');

    return {
      show: requestNewQuote,
      waiting: getSetting('quote.enabled') && !getSetting('app.offlineMode') && favourite === null,
    };
  },

  uninstall: (pack) => {
    const { waitingPack } = quoteState.getState();

    if (waitingPack?.id !== packId(pack)) {
      return undefined;
    }

    setSetting('quote.type', waitingPack.previousType);
    quoteState.setState({ waitingPack: null });

    return () => {
      if (getSetting('quote.type') === waitingPack.previousType) {
        quoteState.setState({ waitingPack });
        setSetting('quote.type', 'quote_pack');
      }
    };
  },
};
