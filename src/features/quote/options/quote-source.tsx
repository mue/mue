import { QuoteIcon } from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';

import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { EmptyState } from '@/components/ui/empty-state';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { uninstallWithUndo } from '@/features/marketplace/api/install/uninstall';
import { Items } from '@/features/marketplace/components/items/items';
import { SuggestedPacks } from '@/features/marketplace/components/packs/suggested-packs';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { CustomQuotes } from '@/features/quote/options/custom-quotes';
import { useQuotePacks } from '@/features/quote/options/quote-controls';
import { postEvent } from '@/features/stats/api/stats';

function QuotePacks() {
  const t = useT();
  const quotePacks = useQuotePacks();
  const offline = useOffline();

  const removePack = (pack: MarketplaceItem) => {
    uninstallWithUndo(pack);
    postEvent('marketplace-item', `${pack.name} uninstalled`);
    postEvent('marketplace', 'Uninstall');
  };

  return (
    <>
      {quotePacks.length > 0 ? (
        <Items
          items={quotePacks}
          onOpen={(pack) => {
            navigate(`/discover/item/${pack.id || pack.name}`);
            postEvent('marketplace', 'ItemPage viewed');
          }}
          onUninstall={removePack}
        />
      ) : (
        <Group>
          <EmptyState
            icon={<QuoteIcon />}
            title={t('quote.settings.no_packs.title')}
            description={t(
              offline ? 'marketplace.offline.description' : 'quote.settings.no_packs.description',
            )}
          />
        </Group>
      )}

      <SuggestedPacks category="quote_packs" />
    </>
  );
}

export function QuoteSource() {
  const t = useT();
  const quoteType = useSetting('quote.type');

  return (
    <>
      <Header
        title={t(
          quoteType === 'custom' ? 'quote.settings.custom.title' : 'quote.settings.installed_packs',
        )}
      />

      {quoteType === 'custom' && <CustomQuotes />}
      {quoteType === 'quote_pack' && <QuotePacks />}
    </>
  );
}
