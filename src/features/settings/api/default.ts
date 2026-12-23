import variables from '@/config/variables';
import languages from '@/i18n/languages.json';
import defaultSettings from '@/config/default-settings.json';

const languageCodes = languages.map(({ value }) => value);

const browserLanguage = () =>
  [...(navigator.languages ?? []), navigator.language]
    .flatMap((language) => [language.replace('-', '_'), language.split('-')[0] ?? ''])
    .find((language) => languageCodes.includes(language));

export function setDefaultSettings(reset = false) {
  localStorage.clear();
  for (const { name, value } of defaultSettings) localStorage.setItem(name, String(value));

  localStorage.setItem('language', browserLanguage() ?? 'en_GB');
  localStorage.setItem('tabName', variables.getMessage('tabname'));

  if (reset) {
    localStorage.setItem('showWelcome', 'false');
  } else {
    localStorage.setItem('photo_packs', JSON.stringify([]));
    localStorage.setItem('defaultPacksNeedInstall', 'true');
  }

  localStorage.setItem('firstRun', 'true');
}
