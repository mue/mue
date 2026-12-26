import type { Setup } from '@mue/widget-kit/setup';

import { settingsStore, type Settings } from '@/lib/settings';
import { requestNewBackground, requestNewQuote, setPlacing } from '@/lib/ui';

import { countUses } from '@/features/custom/api/packs';
import { install, trackDownload } from '@/features/marketplace/api/install/install';
import { removePacks } from '@/features/marketplace/api/install/uninstall';
import { getLibrary, packId, updateLibrary, type Library } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { applySetup } from '@/features/setups/api/apply/apply';
import {
  restoreSnapshot,
  same,
  shownIds,
  takeSnapshot,
  withAddedSince,
  type SetupBackup,
} from '@/features/setups/api/apply/snapshot';
import { readBackup, restoreBackup } from '@/features/setups/api/read/preset';
import { isShown } from '@/features/widgets/api/items/read';

const isSetup = ({ type }: MarketplaceItem) => type === 'settings';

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

function withOwnId(pack: MarketplaceItem): MarketplaceItem {
  if (pack.id || !pack.sideload) {
    return pack;
  }

  const known = getLibrary().installed.find((item) => {
    const isSame = same([item.setup, item.settings], [pack.setup, pack.settings]);

    return isSetup(item) && item.sideload && item.name === pack.name && isSame;
  });

  return known ?? { ...pack, id: `setup-${crypto.randomUUID()}` };
}

const packsById = (ids: string[]) => {
  return getLibrary().installed.filter((pack) => ids.includes(packId(pack)));
};

function goBackTo(restore: (state: Settings) => Settings, packs: string[]) {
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

export function startSetup(given: MarketplaceItem, setup: Setup, missing: MarketplaceItem[]) {
  const library = getLibrary();
  const { presetBackup, enabled } = library;

  const start = settingsStore.getState();
  const snapshot = takeSnapshot(start);
  const previous = readBackup(presetBackup);

  const owner = library.installed.findLast(isSetup);
  const base = presetBackup && !previous ? restoreBackup(start, presetBackup, owner) : start;

  missing.forEach((item) => install(item.type, item, { now: true }));

  const had = new Set(library.installed.map(packId));
  const packs = getLibrary()
    .installed.map(packId)
    .filter((other) => !had.has(other));

  const { state, added } = applySetup(base, setup);
  const pack = withOwnId(given);
  const id = packId(pack);
  const changes = { added, shown: shownIds(state) };

  const backup: SetupBackup = {
    ...changes,
    setup: id,
    before: previous ? withAddedSince(previous.before, start, previous) : takeSnapshot(base),
    added: { ...previous?.added, ...added },
    enabled: previous?.enabled ?? enabled,
    packs: [...(previous?.packs ?? []), ...packs],
  };

  settingsStore.setState(state, true);
  makeRoomForSettings(setup, state);

  const isThis = (item: MarketplaceItem) => isSetup(item) && packId(item) === id;
  const isNew = !library.installed.some(isThis);

  updateLibrary({
    installed: [...getLibrary().installed.filter((item) => !isThis(item)), pack],
    enabled: enabledWith(getLibrary(), setup.packs ?? []),
    presetBackup: backup,
  });

  refresh();

  if (isNew && pack.id && !pack.sideload) {
    void trackDownload(pack.id);
  }

  return () => {
    goBackTo((current) => restoreSnapshot(current, snapshot, changes), packs);

    const { installed } = getLibrary();
    const kept = library.installed.filter((item) => isThis(item) || installed.includes(item));
    const since = installed.filter((item) => !isThis(item) && !library.installed.includes(item));

    updateLibrary({
      installed: [...kept, ...since],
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
