import { PencilLineIcon } from 'lucide-react';

import { Tiles } from '@/components/settings/controls/tiles';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { requestNewQuote } from '@/lib/ui';

import { PackIcons } from '@/features/marketplace/components/pack-icons';
import { useInstalled } from '@/features/marketplace/library';

export const useQuotePacks = () => useInstalled().filter((item) => item.type === 'quotes');

export function QuoteSourceRows({ onManage }: { onManage: () => void }) {
  const t = useT();
  const custom = useSetting('quote.type') === 'custom';
  const own = useSetting('quote.custom').filter(({ quote }) => quote.trim()).length;
  const packs = useQuotePacks().length;

  const source = t('background.settings.source.title');

  return (
    <>
      <Row stacked title={source}>
        <Tiles
          name="quote.type"
          onChange={requestNewQuote}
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
            : t('background.settings.source.pack_count', { count: packs })
        }
        onClick={onManage}
      />
    </>
  );
}
