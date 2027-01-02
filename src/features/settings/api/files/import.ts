import { setAppState } from '@/lib/app-state';
import { t } from '@/lib/i18n';
import { settingsStore } from '@/lib/settings';
import { withCurrentSettings } from '@/lib/settings/upgrades/former';
import {
  customBackgrounds,
  fromLegacy,
  isLegacyExport,
  stringify,
} from '@/lib/settings/upgrades/legacy/convert';
import { withoutNavbar } from '@/lib/settings/upgrades/navbar';
import { withQuoteInfo } from '@/lib/settings/upgrades/quote-info';
import { toast } from '@/lib/toast';
import { requestNewBackground, requestNewQuote, setPlacing } from '@/lib/ui';
import { undoToast } from '@/lib/undo-toast';
import { isDataUrl } from '@/utils/files/data-url';
import { isRecord } from '@/utils/values/is-record';

import {
  addNewBackgrounds,
  deleteBackgrounds,
  type CustomBackground,
} from '@/features/background/api/own-photos/custom-background-db';
import { backgroundState, type Favourite } from '@/features/background/state';
import { installDefaultPacks } from '@/features/marketplace/api/install/install-default-packs';
import { withCurrentName } from '@/features/marketplace/api/updates/renamed-packs';
import { libraryStore } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import type { QuoteData } from '@/features/quote/api/quote-loader';
import { quoteState } from '@/features/quote/state';
import { importFromExtension } from '@/features/settings/api/files/extensions/import-extension';
import { addEvents, removeEvents, type EventDetail } from '@/features/stats/api/history';
import { postEvent } from '@/features/stats/api/stats';
import { statsStore } from '@/features/stats/api/store';

type Backup = {
  settings?: object;
  library?: { installed?: MarketplaceItem[] };
  stats?: unknown;
  events?: unknown;
  eventDetails?: Record<string, EventDetail>;
  backgrounds?: unknown;
};

const BACKUP_PARTS = ['settings', 'library', 'stats'];

export const isBackup = (content: Record<string, unknown>) => {
  return (
    !('type' in content) &&
    (isLegacyExport(content) || BACKUP_PARTS.some((part) => isRecord(content[part])))
  );
};

function read(json: string) {
  try {
    const content: unknown = JSON.parse(json);

    return isRecord(content) ? content : null;
  } catch {
    return null;
  }
}

function snapshot() {
  const settings = settingsStore.getState();
  const library = libraryStore.getState();
  const stats = statsStore.getState();
  const background = backgroundState.getState().favourite;
  const quote = quoteState.getState().favourite;

  return () => {
    settingsStore.replace(settings);
    libraryStore.replace(library);
    statsStore.replace(stats);
    backgroundState.setState({ favourite: background });
    quoteState.setState({ favourite: quote });
    requestNewBackground();
    requestNewQuote();
  };
}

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

const text = (value: unknown) => (typeof value === 'string' ? value : undefined);
const isMedia = (url: string) => isDataUrl(url) && /^data:(image|video)\//i.test(url);

function imagesIn({ backgrounds }: Backup): CustomBackground[] {
  return (Array.isArray(backgrounds) ? backgrounds : []).filter(isRecord).flatMap((entry) => {
    const url = text(entry.url);

    if (!url || !(isMedia(url) || /^https?:\/\//i.test(url))) {
      return [];
    }

    const { width, height } = isRecord(entry.dimensions) ? entry.dimensions : {};
    const measured = typeof width === 'number' && typeof height === 'number';

    return [
      {
        url,
        name: text(entry.name),
        folder: text(entry.folder) ?? '',
        blurHash: text(entry.blurHash) ?? null,
        uploadDate: typeof entry.uploadDate === 'number' ? entry.uploadDate : undefined,
        dimensions: measured ? { width, height } : null,
      },
    ];
  });
}

async function addImages(images: (CustomBackground | string)[]) {
  const { added, complete } = await addNewBackgrounds(images);

  if (!complete) {
    toast(t('toasts.no_storage'));
  }

  return added;
}

async function addBackupImages(images: CustomBackground[]) {
  const added = await addImages(images);

  requestNewBackground();
  return added;
}

async function addLegacyExtras(flat: Record<string, string>) {
  const values = fromLegacy(flat);

  backgroundState.setState({ favourite: values['state:background:favourite'] as Favourite | null });
  quoteState.setState({ favourite: values['state:quote:favourite'] as QuoteData | null });
  setAppState({ defaultPacksPending: true });

  const added = await addImages(customBackgrounds(flat));

  await installDefaultPacks();
  requestNewBackground();
  requestNewQuote();

  return added;
}

export function importSettings(json: string, initial = false) {
  const content = read(json);

  if (content && importFromExtension(content)) {
    if (!initial) {
      postEvent('tab', 'Settings imported');
    }

    return true;
  }

  if (!content || !isBackup(content)) {
    toast(t('toasts.import_failed'));
    return false;
  }

  const restore = snapshot();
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

  const events = Array.isArray(backup.events)
    ? addEvents(backup.events, backup.eventDetails).catch((): number[] => [])
    : null;

  const images = imagesIn(backup);

  const extras = legacy
    ? addLegacyExtras(legacy)
    : images.length > 0
      ? addBackupImages(images)
      : null;

  if (!legacy) {
    requestNewQuote();
  }

  if (!extras) {
    requestNewBackground();
  }

  undoToast(t('toasts.imported'), () => {
    restore();
    void events?.then(removeEvents);

    void extras?.then(async (added) => {
      await deleteBackgrounds(added);
      restore();
    });
  });

  if (!initial) {
    postEvent('tab', 'Settings imported');
  }

  return true;
}
