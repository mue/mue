import { setDefaultSettings } from '@/features/settings/api/default';
import { clearSettings, getRawSetting, rawSettingKeys, setRawSetting } from '@/lib/settings';

export function moveSettings() {
  const keys = rawSettingKeys();
  if (keys.length === 0) {
    setDefaultSettings();
    return;
  }

  const settings = keys.map((key) => [key, getRawSetting(key) ?? ''] as const);

  clearSettings();
  setDefaultSettings();

  for (const [key, value] of settings) setRawSetting(key, value);
}
