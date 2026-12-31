import { PencilLineIcon } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';

import { Tiles } from '@/components/settings/controls/tiles';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting, useWidgetScope } from '@/lib/settings';

import { PackIcons } from '@/features/marketplace/components/packs/pack-icons';
import { isPackEnabled, packName, useInstalled, useLibrary } from '@/features/marketplace/library';
import { changeQuoteSource } from '@/features/quote/api/quote-loader';

export const useQuotePacks = () => useInstalled().filter((item) => item.type === 'quotes');

export function QuoteSourceRows({ onManage }: { onManage: () => void }) {
  const t = useT();
  const scope = useWidgetScope();
  const custom = useSetting('quote.type') === 'custom';
  const own = useSetting('quote.custom').filter(({ quote }) => quote.trim()).length;
  const packs = useQuotePacks();

  const inUse = useLibrary(
    useShallow((library) => packs.filter((pack) => isPackEnabled(pack, library))),
  );

  const source = t('background.settings.source.title');

  return (
    <>
      <Row stacked title={source}>
        <Tiles
          name="quote.type"
          onChange={() => changeQuoteSource(scope)}
          label={source}
          options={[
            {
              value: 'quote_pack',
              label: t('marketplace.categories.quote_packs'),
              preview: <PackIcons type="quotes" />,
            },
            {
              value: 'custom',
              label: t('quote.settings.custom.title'),
              preview: <PencilLineIcon className="text-[24px] text-muted-foreground" />,
            },
          ]}
        />
      </Row>

      <Row
        title={t(custom ? 'quote.settings.custom.title' : 'quote.settings.installed_packs')}
        description={
          custom
            ? t('quote.settings.custom.count', { count: own })
            : inUse.map(packName).join(', ') || t('background.settings.source.no_packs_on')
        }
        onClick={onManage}
      />
    </>
  );
}
