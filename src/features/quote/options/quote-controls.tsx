import { MdRefresh } from 'react-icons/md';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { useT } from '@/lib/i18n';
import { resetSetting } from '@/lib/settings';
import { useInstalled } from '@/features/marketplace/library';
import { requestNewQuote } from '@/lib/ui';

export const useQuotePacks = () => useInstalled().filter((item) => item.type === 'quotes');

export function QuoteResetButton({ stopPropagation = false }: { stopPropagation?: boolean }) {
  const t = useT();
  return (
    <Button
      type="settings"
      onClick={(event) => {
        if (stopPropagation) event.stopPropagation();
        resetSetting('quote.font');
        resetSetting('quote.colour');
        toast(t('toasts.reset'));
      }}
      icon={<MdRefresh />}
      label={t('common.actions.reset')}
    />
  );
}

export function QuoteSourceDropdown() {
  const t = useT();
  const packsAvailable = useQuotePacks().length > 0;
  return (
    <Dropdown
      name="quote.type"
      onChange={requestNewQuote}
      label={t('background.settings.type.title')}
      items={[
        ...(packsAvailable ? [{ value: 'quote_pack', text: t('marketplace.title') }] : []),
        { value: 'custom', text: t('quote.settings.custom.title') },
      ]}
    />
  );
}
