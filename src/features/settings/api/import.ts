import { toast } from 'react-toastify';
import variables from '@/config/variables';
import { t } from '@/lib/i18n';
import { requestNewQuote } from '@/lib/ui';
import { getRawSetting, removeRawSetting, setRawSetting } from '@/lib/settings';

const legacyTypes = [
  ['backgroundType', 'photo_pack'],
  ['quoteType', 'quote_pack'],
] as const;

export function importSettings(json: string, initial = false) {
  const content = JSON.parse(json) as Record<string, unknown>;

  for (const [key, value] of Object.entries(content)) setRawSetting(key, String(value));

  for (const [key, replacement] of legacyTypes) {
    if (getRawSetting(key) === 'api') {
      setRawSetting(key, replacement);
      removeRawSetting('api_migration_completed');
    }
  }

  requestNewQuote();
  toast(t('toasts.imported'));
  if (!initial) variables.stats.postEvent('tab', 'Settings imported');
}
