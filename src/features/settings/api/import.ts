import { toast } from 'react-toastify';
import variables from '@/config/variables';
import { requestNewQuote } from '@/lib/ui';

const legacyTypes = [
  ['backgroundType', 'photo_pack'],
  ['quoteType', 'quote_pack'],
] as const;

export function importSettings(json: string, initial = false) {
  const content = JSON.parse(json) as Record<string, unknown>;

  for (const [key, value] of Object.entries(content)) localStorage.setItem(key, String(value));

  for (const [key, replacement] of legacyTypes) {
    if (localStorage.getItem(key) === 'api') {
      localStorage.setItem(key, replacement);
      localStorage.removeItem('api_migration_completed');
    }
  }

  requestNewQuote();
  toast(variables.getMessage('toasts.imported'));
  if (!initial) variables.stats.postEvent('tab', 'Settings imported');
}
