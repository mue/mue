import { favouritePhoto, favouriteQuote } from '@/lib/settings/upgrades/legacy/favourites';
import { SETTING_KEYS, type Flat } from '@/lib/settings/upgrades/legacy/keys';
import { parse, parseList, parseRecord } from '@/lib/settings/upgrades/legacy/parse';
import { legacySettings } from '@/lib/settings/upgrades/legacy/settings';
import { moveNavbar } from '@/lib/settings/upgrades/navbar';
import { separateQuoteInfo } from '@/lib/settings/upgrades/quote-info';
import type { StoredValues } from '@/lib/storage/backend';

import { legacyLibrary } from '@/features/marketplace/api/updates/legacy-library';

function presetBackup(flat: Flat) {
  const backup = parseList<{ name: string; value: string | null }>(flat.backup_settings);

  if (!backup.length) {
    return null;
  }

  return legacySettings(
    stringify(Object.fromEntries(backup.map((entry) => [entry.name, entry.value]))),
  );
}

export function customBackgrounds(flat: Flat) {
  const raw = flat.customBackground?.trim();

  if (!raw) {
    return [];
  }

  const saved = parse<unknown>(raw, raw);

  return (Array.isArray(saved) ? saved : [raw]).filter(
    (url): url is string => typeof url === 'string' && url !== '',
  );
}

export function fromLegacy(flat: Flat): StoredValues {
  const settings = legacySettings(flat);
  const values: StoredValues = Object.fromEntries(
    Object.entries(settings).map(([section, value]) => [`settings:${section}`, value]),
  );

  Object.assign(values, {
    ...legacyLibrary(flat),
    'library:presetBackup': presetBackup(flat),
    'stats:data': parseRecord(flat.statsData),
    'stats:achievements': parseList(flat.achievements),
    'stats:achievementTimestamps': parseRecord(flat.achievementTimestamps),
    'state:app': {
      showWelcome: flat.showWelcome === 'true',
      tour: flat.showWelcome === 'true' ? null : 'upgrade',
      defaultPacksPending: true,
      librarySort: flat.sortAddons || 'newest',
      libraryView: flat.addonsViewType === 'list' ? 'list' : 'grid',
    },
    'state:background:favourite': favouritePhoto(flat.favourite),
    'state:quote:favourite': favouriteQuote(flat.favouriteQuote),
  });

  const complete = { ...values, ...moveNavbar(values, { settingsInCorner: true }) };

  return { ...complete, ...separateQuoteInfo(complete) };
}

export const stringify = (values: Record<string, unknown>): Flat => {
  return Object.fromEntries(
    Object.entries(values)
      .filter(([, value]) => value !== null && value !== undefined)
      .map(([key, value]) => [key, typeof value === 'string' ? value : JSON.stringify(value)]),
  );
};

export const isLegacyExport = (data: Record<string, unknown>) => {
  return !('version' in data) && Object.keys(data).some((key) => key in SETTING_KEYS);
};
