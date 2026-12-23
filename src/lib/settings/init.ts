import languages from '@/i18n/languages.json';
import { upgradeLegacy } from '@/lib/settings/legacy';
import { moveNavbar } from '@/lib/settings/navbar';
import { schema } from '@/lib/settings/schema';
import type { StoredValues } from '@/lib/storage/backend';
import { initStorage } from '@/lib/storage/persisted';
import { setPlacing } from '@/lib/ui';

import { renamePacks } from '@/features/marketplace/api/renamed-packs';

const languageCodes = languages.map(({ value }) => value);

export const browserLanguage = () => {
  return (
    [...(navigator.languages ?? []), navigator.language]
      .flatMap((language) => [language, language.split('-')[0] ?? ''])
      .find((language) => languageCodes.includes(language)) ?? schema.app.language
  );
};

function placed(moved: StoredValues) {
  if ('settings:settingsButton' in moved) {
    setPlacing('settingsButton');
  }

  return moved;
}

async function upgradeSettings(values: StoredValues): Promise<StoredValues> {
  const legacy = await upgradeLegacy(values);

  if (Object.keys(legacy).length) {
    return placed(legacy);
  }

  if (Object.keys(values).some((key) => key.startsWith('settings:'))) {
    return placed(moveNavbar(values));
  }

  return {
    'settings:app': { ...schema.app, language: browserLanguage() },
    'settings:widgets': schema.widgets,
    'state:app': { defaultPacksPending: true },
  };
}

async function upgrade(values: StoredValues): Promise<StoredValues> {
  const upgraded = await upgradeSettings(values);

  return { ...upgraded, ...renamePacks({ ...values, ...upgraded }) };
}

export const initSettings = () => initStorage(upgrade);
