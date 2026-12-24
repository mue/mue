import { toast } from 'sonner';

import { t } from '@/lib/i18n';
import { settingsStore } from '@/lib/settings';
import { fromLegacy, isLegacyExport, stringify } from '@/lib/settings/legacy';
import { withoutNavbar } from '@/lib/settings/navbar';
import { withQuoteInfo } from '@/lib/settings/quote-info';
import { requestNewBackground, requestNewQuote, setPlacing } from '@/lib/ui';

import { withCurrentName } from '@/features/marketplace/api/renamed-packs';
import { libraryStore } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { postEvent } from '@/features/stats/api/stats';
import { statsStore } from '@/features/stats/api/store';

type Backup = { settings?: object; library?: { installed?: MarketplaceItem[] }; stats?: unknown };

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

export function importSettings(json: string, initial = false) {
  const content = JSON.parse(json) as Record<string, unknown>;
  const backup: Backup = isLegacyExport(content) ? fromLegacyExport(content) : content;

  if (backup.settings) {
    const upgraded = withQuoteInfo(withoutNavbar(backup.settings));

    if ('settingsButton' in upgraded && !('settingsButton' in backup.settings)) {
      setPlacing('settingsButton');
    }

    settingsStore.replace(upgraded);
  }

  if (backup.library) {
    const { installed, ...library } = backup.library;

    libraryStore.replace({ ...library, installed: installed?.map(withCurrentName) });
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
