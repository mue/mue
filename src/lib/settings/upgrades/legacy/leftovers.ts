import { FREQUENCY_INTERVALS } from '@/lib/frequency-manager';
import { isExtension, type StoredValues } from '@/lib/storage/backend';

export const UPGRADED_AT = 'state:upgradedAt';

const KEEP_LEGACY_FOR = 30 * FREQUENCY_INTERVALS.day;

const isLegacyKey = (key: string) => !key.includes(':');

export const legacyKeys = () => {
  return typeof localStorage === 'undefined' ? [] : Object.keys(localStorage).filter(isLegacyKey);
};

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
