import { customBackgrounds, fromLegacy } from '@/lib/settings/upgrades/legacy/convert';
import { MARKERS, SETTING_KEYS, type Flat } from '@/lib/settings/upgrades/legacy/keys';
import { legacyKeys, UPGRADED_AT } from '@/lib/settings/upgrades/legacy/leftovers';
import { isExtension, type StoredValues } from '@/lib/storage/backend';

import { addNewBackgrounds } from '@/features/background/api/own-photos/custom-background-db';

function readLegacyStorage(): Flat | null {
  const keys = legacyKeys();

  if (!keys.some((key) => key in SETTING_KEYS || MARKERS.has(key))) {
    return null;
  }

  return Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key) ?? '']));
}

export async function upgradeLegacy(values: StoredValues): Promise<StoredValues> {
  if (Object.keys(values).some((key) => key.startsWith('settings:'))) {
    return {};
  }

  const flat = readLegacyStorage();

  if (!flat) {
    return {};
  }

  const upgraded = fromLegacy(flat);

  await addNewBackgrounds(customBackgrounds(flat));

  return isExtension
    ? { ...upgraded, [UPGRADED_AT]: Date.now() }
    : { ...upgraded, ...Object.fromEntries(Object.keys(flat).map((key) => [key, undefined])) };
}
