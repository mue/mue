import languages from '@/i18n/languages.json';
import { schema } from '@/lib/settings/schema';
import { upgradeLegacy } from '@/lib/settings/legacy';
import { initStorage } from '@/lib/storage/persisted';
import type { StoredValues } from '@/lib/storage/backend';

const languageCodes = languages.map(({ value }) => value);

export const browserLanguage = () =>
  [...(navigator.languages ?? []), navigator.language]
    .flatMap((language) => [language, language.split('-')[0] ?? ''])
    .find((language) => languageCodes.includes(language)) ?? schema.app.language;

async function upgrade(values: StoredValues): Promise<StoredValues> {
  const legacy = await upgradeLegacy(values);
  if (Object.keys(legacy).length) return legacy;
  if (Object.keys(values).some((key) => key.startsWith('settings:'))) return {};
  return {
    'settings:app': { ...schema.app, language: browserLanguage() },
    'state:app': { defaultPacksPending: true },
  };
}

export const initSettings = () => initStorage(upgrade);
