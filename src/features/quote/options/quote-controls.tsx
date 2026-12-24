import { Dropdown } from '@/components/settings/controls/dropdown';
import { useT } from '@/lib/i18n';
import { requestNewQuote } from '@/lib/ui';

import { useInstalled } from '@/features/marketplace/library';

export const useQuotePacks = () => useInstalled().filter((item) => item.type === 'quotes');

export function QuoteSourceDropdown() {
  const t = useT();

  return (
    <Dropdown
      name="quote.type"
      onChange={requestNewQuote}
      label={t('background.settings.type.title')}
      items={[
        { value: 'quote_pack', text: t('marketplace.categories.quote_packs') },
        { value: 'custom', text: t('quote.settings.custom.title') },
      ]}
    />
  );
}
