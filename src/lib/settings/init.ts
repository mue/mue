import languages from '@/i18n/languages.json';
import { setAppState } from '@/lib/app-state';
import { setSetting } from '@/lib/settings';
import { schema } from '@/lib/settings/schema';
import { updateFormer } from '@/lib/settings/upgrades/former';
import { forgetOldLegacy, legacyKeys } from '@/lib/settings/upgrades/legacy/leftovers';
import { needsNavbarMove } from '@/lib/settings/upgrades/navbar-due';
import type { StoredValues } from '@/lib/storage/backend';
import { initStorage, resetStorage } from '@/lib/storage/persisted';
import { setPlacing } from '@/lib/ui';

import { renamePacks } from '@/features/marketplace/api/updates/renamed-packs';

const languageCodes = languages.map(({ value }) => value);

const browserLanguage = () => {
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

const hasSettings = (values: StoredValues) => {
  return Object.keys(values).some((key) => key.startsWith('settings:'));
};

async function fromLegacyStorage(values: StoredValues): Promise<StoredValues> {
  if (hasSettings(values) || !legacyKeys().length) {
    return {};
  }

  const { upgradeLegacy } = await import('@/lib/settings/upgrades/legacy/storage');

  return upgradeLegacy(values);
}

async function withoutOldNavbar(values: StoredValues): Promise<StoredValues> {
  if (!needsNavbarMove(values)) {
    return {};
  }

  const { moveNavbar } = await import('@/lib/settings/upgrades/navbar');

  return moveNavbar(values);
}

async function withSeparateAuthors(values: StoredValues): Promise<StoredValues> {
  if ('settings:quoteInfo' in values) {
    return {};
  }

  const { separateQuoteInfo } = await import('@/lib/settings/upgrades/quote-info');

  return separateQuoteInfo(values);
}

async function upgradeSettings(values: StoredValues): Promise<StoredValues> {
  const legacy = await fromLegacyStorage(values);

  if (Object.keys(legacy).length) {
    return placed(legacy);
  }

  if (hasSettings(values)) {
    const moved = await withoutOldNavbar(values);
    const separated = { ...moved, ...(await withSeparateAuthors({ ...values, ...moved })) };

    return {
      ...placed(separated),
      ...updateFormer({ ...values, ...separated }),
      ...forgetOldLegacy(values),
    };
  }

  return {
    'settings:app': { ...schema.app, language: browserLanguage() },
    'settings:widgets': schema.widgets,
    'settings:quoteInfo': schema.quoteInfo,
    'state:app': { defaultPacksPending: true },
  };
}

const REMOVED = ['settings:experimental'];

async function upgrade(values: StoredValues): Promise<StoredValues> {
  const upgraded = await upgradeSettings(values);
  const removed = REMOVED.filter((key) => key in values).map((key) => [key, undefined]);

  return {
    ...upgraded,
    ...renamePacks({ ...values, ...upgraded }),
    ...Object.fromEntries(removed),
  };
}

export const initSettings = () => initStorage(upgrade);

export function startAgain() {
  resetStorage();
  setSetting('app.language', browserLanguage());
  setAppState({ defaultPacksPending: true });
}
