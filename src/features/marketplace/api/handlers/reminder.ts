import { setRawSetting } from '@/lib/settings';
export function showReminder() {
  setRawSetting('showReminder', 'true');
}
