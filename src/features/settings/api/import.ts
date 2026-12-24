import { toast } from 'sonner';

import { setAppState } from '@/lib/app-state';
import { t } from '@/lib/i18n';
import { settingsStore } from '@/lib/settings';
import { withCurrentSettings } from '@/lib/settings/former';
import { customBackgrounds, fromLegacy, isLegacyExport, stringify } from '@/lib/settings/legacy';
import { withoutNavbar } from '@/lib/settings/navbar';
import { withQuoteInfo } from '@/lib/settings/quote-info';
import { requestNewBackground, requestNewQuote, setPlacing } from '@/lib/ui';

import { importBackgrounds } from '@/features/background/api/custom-background-db';
import { backgroundState, type Favourite } from '@/features/background/state';
import { installDefaultPacks } from '@/features/marketplace/api/install-default-packs';
import { withCurrentName } from '@/features/marketplace/api/renamed-packs';
import { libraryStore } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import type { QuoteData } from '@/features/quote/api/quote-loader';
import { quoteState } from '@/features/quote/state';
import { importFromExtension } from '@/features/settings/api/extensions/import-extension';
import { postEvent } from '@/features/stats/api/stats';
import { statsStore } from '@/features/stats/api/store';

type Backup = {
  settings?: object;
  library?: { installed?: MarketplaceItem[] };
  stats?: unknown;
};

const group = (values: Record<string, unknown>, prefix: string) => {
  return Object.fromEntries(
    Object.entries(values)
      .filter(([key]) => key.startsWith(`${prefix}:`))
      .map(([key, value]) => [key.slice(prefix.length + 1), value]),
  );
};

function fromLegacyExport(flat: Record<string, string>): Backup {
  const values = fromLegacy(flat);

  return {
    settings: group(values, 'settings'),
    library: group(values, 'library'),
    stats: group(values, 'stats'),
  };
}

async function addLegacyExtras(flat: Record<string, string>) {
  const values = fromLegacy(flat);

  backgroundState.setState({ favourite: values['state:background:favourite'] as Favourite | null });
  quoteState.setState({ favourite: values['state:quote:favourite'] as QuoteData | null });
  setAppState({ defaultPacksPending: true });

  try {
    await importBackgrounds(customBackgrounds(flat));
  } catch (error) {
    console.error('Failed to import custom backgrounds:', error);
  }

  await installDefaultPacks();
  requestNewBackground();
  requestNewQuote();
}

export function importSettings(json: string, initial = false) {
  const content = JSON.parse(json) as Record<string, unknown>;

  if (importFromExtension(content)) {
    if (!initial) {
      postEvent('tab', 'Settings imported');
    }

    return;
  }

  const legacy = isLegacyExport(content) ? stringify(content) : null;
  const backup: Backup = legacy ? fromLegacyExport(legacy) : content;

  if (backup.settings) {
    const upgraded = withCurrentSettings(withQuoteInfo(withoutNavbar(backup.settings)));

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

  if (legacy) {
    void addLegacyExtras(legacy);
  } else {
    requestNewBackground();
    requestNewQuote();
  }

  toast(t('toasts.imported'));

  if (!initial) {
    postEvent('tab', 'Settings imported');
  }
}
