import variables from '@/config/variables';
import { saveFile } from '@/utils/save-file';
import { getRawSetting, rawSettingKeys } from '@/lib/settings';

const pad = (value: number) => value.toString().padStart(2, '0');

export function exportSettings() {
  const settings = Object.fromEntries(rawSettingKeys().map((key) => [key, getRawSetting(key)]));

  const date = new Date();
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;

  saveFile(settings, `mue_settings_backup_${day}_${time}.json`);
  variables.stats.postEvent('tab', 'Settings exported');
}
