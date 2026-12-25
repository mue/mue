import { t } from '@/lib/i18n';
import { settingsStore } from '@/lib/settings';
import { requestNewBackground, requestNewQuote, setPlacing } from '@/lib/ui';
import { undoToast } from '@/lib/undo-toast';

import {
  addNewBackgrounds,
  deleteBackgrounds,
} from '@/features/background/api/custom-background-db';
import { applyImported } from '@/features/settings/api/extensions/apply';
import { fromBonjourr, isBonjourr } from '@/features/settings/api/extensions/bonjourr';
import { fromRenewedTab, isRenewedTab } from '@/features/settings/api/extensions/renewed-tab';
import type { Values } from '@/features/settings/api/extensions/shared';
import { fromTabliss, isTabliss } from '@/features/settings/api/extensions/tabliss';

const EXTENSIONS = [
  { name: 'Tabliss', matches: isTabliss, read: fromTabliss },
  { name: 'Bonjourr', matches: isBonjourr, read: fromBonjourr },
  { name: 'Renewed Tab', matches: isRenewedTab, read: fromRenewedTab },
];

const refresh = () => {
  requestNewBackground();
  requestNewQuote();
};

async function addPhotos(photos: string[]) {
  const { added } = await addNewBackgrounds(photos);

  requestNewBackground();
  return added;
}

export function importFromExtension(file: Values) {
  const extension = EXTENSIONS.find(({ matches }) => matches(file));

  if (!extension) {
    return false;
  }

  const { name, read } = extension;
  const imported = read(file);
  const before = settingsStore.getState();
  const count = imported.skipped;

  settingsStore.setState(applyImported(before, imported), true);
  setPlacing('settingsButton');
  refresh();

  const photos = imported.photos.length ? addPhotos(imported.photos) : null;

  const message = count
    ? t('toasts.imported_from_some', { name, count })
    : t('toasts.imported_from', { name });

  undoToast(message, () => {
    settingsStore.setState(before, true);
    refresh();

    void photos?.then(async (added) => {
      await deleteBackgrounds(added);
      requestNewBackground();
    });
  });

  return true;
}
