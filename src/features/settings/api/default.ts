import variables from '@/config/variables';
import languages from '@/i18n/languages.json';
import defaultSettings from '@/config/default-settings.json';
import { clearSettings, setRawSetting } from '@/lib/settings';

const languageCodes = languages.map(({ value }) => value);

const browserLanguage = () =>
  [...(navigator.languages ?? []), navigator.language]
    .flatMap((language) => [language.replace('-', '_'), language.split('-')[0] ?? ''])
    .find((language) => languageCodes.includes(language));

export function setDefaultSettings(reset = false) {
  clearSettings();
  for (const { name, value } of defaultSettings) setRawSetting(name, String(value));

  setRawSetting('language', browserLanguage() ?? 'en_GB');
  setRawSetting('tabName', variables.getMessage('tabname'));

  if (reset) {
    setRawSetting('showWelcome', 'false');
  } else {
    setRawSetting('photo_packs', JSON.stringify([]));
    setRawSetting('defaultPacksNeedInstall', 'true');
  }

  setRawSetting('firstRun', 'true');
}
