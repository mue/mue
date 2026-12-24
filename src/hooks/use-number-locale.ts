import { useSetting } from '@/lib/settings';
import { numberLocale } from '@/utils/format-number';

export function useNumberLocale() {
  const language = useSetting('app.language');
  const enabled = useSetting('app.localeFormatting');

  return enabled ? numberLocale(language) : null;
}
