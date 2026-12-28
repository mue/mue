import { beforeEach, expect, it, vi } from 'vitest';

import { getAppState, setAppState } from '@/lib/app-state';
import { getSetting, setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { installDefaultPacks } from '@/features/marketplace/api/install/install-default-packs';
import { getLibrary, updateLibrary } from '@/features/marketplace/library';

const MUE_PHOTOS = 'd58909e759ec';
const UNSPLASH_PHOTOS = 'c0094361594f';
const DEFAULT_QUOTES = '0c8a5bdebd13';

const unreachable = vi.hoisted(() => ({ id: '' }));

vi.mock('@/features/marketplace/api/item', () => ({
  fetchMarketplaceItem: async (id: string) => {
    if (id === unreachable.id) {
      throw new Error('offline');
    }

    return {
      id,
      name: id,
      ...(id === '0c8a5bdebd13'
        ? { type: 'quotes', quotes: [] }
        : {
            type: 'photos',
            api_enabled: true,
            requires_api_key: true,
            settings_schema: [
              { key: 'quality', default: 'high' },
              { key: 'categories', default: 'nature' },
            ],
          }),
    };
  },
}));

beforeEach(() => {
  vi.stubGlobal('fetch', async () => new Response('{}'));
  resetStorage();
  unreachable.id = '';
  setAppState({ defaultPacksPending: true });
});

it('leaves uploads, colours and custom quotes in use', async () => {
  setSetting('background.type', 'custom');
  setSetting('quote.type', 'custom');
  await installDefaultPacks();

  expect(getSetting('background.type')).toBe('custom');
  expect(getSetting('quote.type')).toBe('custom');
  expect(getLibrary().installed).toHaveLength(3);
  expect(getAppState().defaultPacksPending).toBe(false);
});

it('follows choices made before the packs were installed', async () => {
  updateLibrary({
    enabled: { [MUE_PHOTOS]: false, [UNSPLASH_PHOTOS]: true },
    packSettings: { [MUE_PHOTOS]: { categories: 'food' } },
    uninstalled: [DEFAULT_QUOTES],
  });

  await installDefaultPacks();

  const { enabled, installed, packSettings } = getLibrary();

  expect(enabled).toEqual({ [MUE_PHOTOS]: false, [UNSPLASH_PHOTOS]: true });
  expect(installed.map(({ id }) => id)).toEqual([MUE_PHOTOS, UNSPLASH_PHOTOS]);
  expect(packSettings[MUE_PHOTOS]).toEqual({ quality: 'high', categories: 'food' });
});

it('keeps trying until every default pack is installed', async () => {
  unreachable.id = UNSPLASH_PHOTOS;
  await installDefaultPacks();

  expect(getLibrary().installed.map(({ id }) => id)).toEqual([MUE_PHOTOS, DEFAULT_QUOTES]);
  expect(getAppState().defaultPacksPending).toBe(true);

  unreachable.id = '';
  await installDefaultPacks();

  expect(getLibrary().installed.map(({ id }) => id)).toHaveLength(3);
  expect(getAppState().defaultPacksPending).toBe(false);
});
