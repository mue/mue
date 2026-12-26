import { FREQUENCY_INTERVALS } from '@/lib/frequency-manager';
import { customBackgrounds, fromLegacy } from '@/lib/settings/upgrades/legacy/convert';
import { MARKERS, SETTING_KEYS, type Flat } from '@/lib/settings/upgrades/legacy/keys';
import { isExtension, type StoredValues } from '@/lib/storage/backend';

import { addNewBackgrounds } from '@/features/background/api/own-photos/custom-background-db';

const isLegacyKey = (key: string) => !key.includes(':');

const UPGRADED_AT = 'state:upgradedAt';
const KEEP_LEGACY_FOR = 30 * FREQUENCY_INTERVALS.day;

const legacyKeys = () => {
  return typeof localStorage === 'undefined' ? [] : Object.keys(localStorage).filter(isLegacyKey);
};

function readLegacyStorage(): Flat | null {
  const keys = legacyKeys();

  if (!keys.some((key) => key in SETTING_KEYS || MARKERS.has(key))) {
    return null;
  }

  return Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key) ?? '']));
}

export function forgetLegacy() {
  if (!isExtension) {
    return;
  }

  for (const key of legacyKeys()) {
    localStorage.removeItem(key);
  }
}

export function forgetOldLegacy(values: StoredValues, now = Date.now()): StoredValues {
  const upgradedAt = values[UPGRADED_AT];

  if (typeof upgradedAt !== 'number' || now - upgradedAt < KEEP_LEGACY_FOR) {
    return {};
  }

  forgetLegacy();
  return { [UPGRADED_AT]: undefined };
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
