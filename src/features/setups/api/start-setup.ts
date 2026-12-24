import type { Setup } from '@mue/widget-kit/setup';

import { settingsStore, type Settings } from '@/lib/settings';
import { requestNewBackground, requestNewQuote, setPlacing } from '@/lib/ui';

import { install, trackDownload } from '@/features/marketplace/api/install';
import { getLibrary, packId, updateLibrary, type Library } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { applySetup } from '@/features/setups/api/apply';
import { readBackup, restoreBackup } from '@/features/setups/api/preset';
import { restoreSnapshot, takeSnapshot, type SetupBackup } from '@/features/setups/api/snapshot';
import { isShown } from '@/features/widgets/api/items';

const refresh = () => {
  requestNewBackground();
  requestNewQuote();
};

export function enabledWith({ installed, enabled }: Library, wanted: string[]) {
  const chosen = installed.filter((pack) => wanted.includes(packId(pack)));
  const types = new Set(chosen.map(({ type }) => type));

  return {
    ...enabled,
    ...Object.fromEntries(
      installed
        .filter(({ type }) => types.has(type))
        .map((pack) => [packId(pack), wanted.includes(packId(pack))]),
    ),
  };
}

const settingsButton = (state: Settings) => {
  return state.widgets.items.find(({ id }) => id === 'settingsButton');
};

function makeRoomForSettings(setup: Setup, state: Settings) {
  const button = settingsButton(state);
  const placed = setup.widgets?.some(({ type }) => type === 'settingsButton');

  if (setup.widgets && button && !placed && isShown(state, button)) {
    setPlacing(button.id);
  }
}

export function startSetup(pack: MarketplaceItem, setup: Setup, missing: MarketplaceItem[]) {
  const library = getLibrary();
  const { presetBackup, enabled } = library;

  const start = settingsStore.getState();
  const snapshot = takeSnapshot(start);
  const previous = readBackup(presetBackup);

  const owner = library.installed.findLast(({ type }) => type === 'settings');
  const base = presetBackup && !previous ? restoreBackup(start, presetBackup, owner) : start;

  missing.forEach((item) => install(item.type, item, { now: true }));

  const { state, added } = applySetup(base, setup);
  const id = packId(pack);

  const backup: SetupBackup = {
    setup: id,
    before: previous?.before ?? takeSnapshot(base),
    added: { ...previous?.added, ...added },
    enabled: previous?.enabled ?? enabled,
  };

  settingsStore.setState(state, true);
  makeRoomForSettings(setup, state);

  updateLibrary({
    installed: [...getLibrary().installed.filter((item) => packId(item) !== id), pack],
    enabled: enabledWith(getLibrary(), setup.packs ?? []),
    presetBackup: backup,
  });

  refresh();

  const isNew = !library.installed.some((item) => packId(item) === id);

  if (isNew && pack.id && !pack.sideload) {
    void trackDownload(pack.id);
  }

  return () => {
    settingsStore.setState(restoreSnapshot(settingsStore.getState(), snapshot, added), true);

    updateLibrary({
      installed: getLibrary().installed.filter((item) => !isNew || packId(item) !== id),
      enabled: { ...getLibrary().enabled, ...enabled },
      presetBackup,
    });

    refresh();
  };
}

export function goBack(pack: MarketplaceItem) {
  const { presetBackup, enabled } = getLibrary();
  const backup = readBackup(presetBackup);

  if (!presetBackup || (backup && backup.setup !== packId(pack))) {
    return undefined;
  }

  const before = settingsStore.getState();

  settingsStore.setState(restoreBackup(before, presetBackup, pack), true);
  updateLibrary({ presetBackup: null, enabled: { ...enabled, ...backup?.enabled } });
  refresh();

  const after = settingsStore.getState();

  return () => {
    const current = settingsStore.getState();
    const sections = Object.keys(current) as (keyof Settings)[];
    const untouched = sections.filter((section) => current[section] === after[section]);

    settingsStore.setState(
      Object.fromEntries(untouched.map((section) => [section, before[section]])),
    );

    updateLibrary({ presetBackup, enabled: { ...getLibrary().enabled, ...enabled } });
    refresh();
  };
}
