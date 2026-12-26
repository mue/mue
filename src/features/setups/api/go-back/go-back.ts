import { settingsStore, type Settings } from '@/lib/settings';
import { requestNewBackground, requestNewQuote } from '@/lib/ui';

import { countUses } from '@/features/custom/api/packs';
import { removePacks } from '@/features/marketplace/api/install/uninstall';
import { getLibrary, packId, updateLibrary } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { readBackup, restoreBackup } from '@/features/setups/api/go-back/backup';

export const isSetup = ({ type }: MarketplaceItem) => type === 'settings';

export const refresh = () => {
  requestNewBackground();
  requestNewQuote();
};

const packsById = (ids: string[]) => {
  return getLibrary().installed.filter((pack) => ids.includes(packId(pack)));
};

export function goBackTo(restore: (state: Settings) => Settings, packs: string[]) {
  const shared = packsById(packs).filter(({ type }) => type !== 'widget');
  const putBackShared = removePacks(shared);

  const before = settingsStore.getState();

  settingsStore.setState(restore(before), true);
  const after = settingsStore.getState();

  const unused = packsById(packs).filter((pack) => countUses([pack]) === 0);
  const putBackUnused = removePacks(unused);

  return () => {
    putBackUnused();

    const current = settingsStore.getState();
    const sections = Object.keys(current) as (keyof Settings)[];
    const untouched = sections.filter((section) => current[section] === after[section]);

    settingsStore.setState(
      Object.fromEntries(untouched.map((section) => [section, before[section]])),
    );

    putBackShared();
  };
}

export function goBack(pack: MarketplaceItem) {
  const { presetBackup, enabled } = getLibrary();
  const backup = readBackup(presetBackup);

  if (!presetBackup || (backup && backup.setup !== packId(pack))) {
    return undefined;
  }

  const undo = goBackTo(
    (current) => restoreBackup(current, presetBackup, pack),
    backup?.packs ?? [],
  );

  updateLibrary({
    presetBackup: null,
    enabled: { ...getLibrary().enabled, ...backup?.enabled },
  });

  refresh();

  return () => {
    undo();
    updateLibrary({ presetBackup, enabled: { ...getLibrary().enabled, ...enabled } });
    refresh();
  };
}

export function leaveSetup() {
  const { presetBackup, installed } = getLibrary();
  const id = readBackup(presetBackup)?.setup;

  const owner = id
    ? (installed.find((pack) => isSetup(pack) && packId(pack) === id) ?? { id })
    : (installed.findLast(isSetup) ?? {});

  return goBack({ name: '', type: 'settings', ...owner });
}
