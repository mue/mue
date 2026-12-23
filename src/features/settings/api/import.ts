import { toast } from 'sonner';

import { t } from '@/lib/i18n';
import { settingsStore } from '@/lib/settings';
import { fromLegacy, isLegacyExport, stringify } from '@/lib/settings/legacy';
import { moveNavbarLists } from '@/lib/settings/navbar-lists';
import { requestNewBackground, requestNewQuote } from '@/lib/ui';

import { libraryStore } from '@/features/marketplace/library';
import { postEvent } from '@/features/stats/api/stats';
import { statsStore } from '@/features/stats/api/store';

type Backup = { settings?: object; library?: unknown; stats?: unknown };

const group = (values: Record<string, unknown>, prefix: string) => {
  return Object.fromEntries(
    Object.entries(values)
      .filter(([key]) => key.startsWith(`${prefix}:`))
      .map(([key, value]) => [key.slice(prefix.length + 1), value]),
  );
};

function fromLegacyExport(content: Record<string, unknown>): Backup {
  const values = fromLegacy(stringify(content));

  return {
    settings: group(values, 'settings'),
    library: group(values, 'library'),
    stats: group(values, 'stats'),
  };
}

function withNavbarLists(settings: object) {
  const values = Object.fromEntries(
    Object.entries(settings).map(([section, value]) => [`settings:${section}`, value]),
  );

  return { ...settings, ...group(moveNavbarLists(values), 'settings') };
}

export function importSettings(json: string, initial = false) {
  const content = JSON.parse(json) as Record<string, unknown>;
  const backup: Backup = isLegacyExport(content) ? fromLegacyExport(content) : content;

  if (backup.settings) {
    settingsStore.replace(withNavbarLists(backup.settings));
  }

  if (backup.library) {
    libraryStore.replace(backup.library);
  }

  if (backup.stats) {
    statsStore.replace(backup.stats);
  }

  requestNewBackground();
  requestNewQuote();
  toast(t('toasts.imported'));

  if (!initial) {
    postEvent('tab', 'Settings imported');
  }
}
