import { useStore } from 'zustand';

import type { Settings } from '@/lib/settings';
import { createPersistedStore } from '@/lib/storage/persisted';

import { currentPackName } from '@/features/marketplace/api/updates/renamed-packs';
import type { MarketplaceItem } from '@/features/marketplace/types';
import type { SetupBackup } from '@/features/setups/api/go-back/snapshot';

export type PackSettings = Record<string, string>;

export const libraryStore = createPersistedStore(
  'library',
  {
    installed: [] as MarketplaceItem[],
    enabled: {} as Record<string, boolean>,
    packSettings: {} as Record<string, PackSettings>,
    presetBackup: null as SetupBackup | Settings | null,
    uninstalled: [] as string[],
  },
  { split: true },
);

export type Library = ReturnType<typeof libraryStore.getState>;

export const packId = (item: MarketplaceItem) => item.id || item.name;

export function isSamePack(item: MarketplaceItem, input: MarketplaceItem) {
  if (item.id && input.id) {
    return item.id === input.id;
  }

  const sameName = item.type === input.type && item.name === input.name;

  if (input.id) {
    return sameName && !item.sideload;
  }

  return sameName && (!item.id || Boolean(item.sideload));
}

export const packName = (item: MarketplaceItem) => item.display_name || item.name;

export const getLibrary = () => libraryStore.getState();

const READY_LOOK = 'mue-look-';

export const readyLookId = (name: string) => `${READY_LOOK}${name}`;

export const isFromOutside = ({ id, sideload }: MarketplaceItem) => {
  return Boolean(sideload) && !id?.startsWith(READY_LOOK);
};

export function withFreeId(pack: MarketplaceItem): MarketplaceItem {
  const taken = getLibrary().installed.some((item) => packId(item) === packId(pack));

  return taken && !pack.id ? { ...pack, id: `file-${crypto.randomUUID()}` } : pack;
}

export const updateLibrary = (changes: Partial<Library>) => libraryStore.setState(changes);

export const useLibrary = <T>(select: (library: Library) => T) => useStore(libraryStore, select);

export const useInstalled = () => useLibrary((library) => library.installed);

export const findPack = (key: string, { installed } = getLibrary()) => {
  return (
    installed.find((item) => item.id === key) ??
    installed.find((item) => item.name === key) ??
    installed.find((item) => packName(item) === currentPackName(key))
  );
};

export const hasPackSettings = (item: MarketplaceItem) => {
  return item.type === 'photos' && Boolean(item.settings_schema?.length);
};

export const isPackEnabled = (item: MarketplaceItem, library = getLibrary()) => {
  return library.enabled[packId(item)] !== false;
};

export const isPackActive = (id: string, library = getLibrary()) => {
  return library.installed.some((item) => packId(item) === id && isPackEnabled(item, library));
};

export function replacePack(pack: MarketplaceItem) {
  const id = packId(pack);

  updateLibrary({
    installed: getLibrary().installed.map((item) => (packId(item) === id ? pack : item)),
  });
}
