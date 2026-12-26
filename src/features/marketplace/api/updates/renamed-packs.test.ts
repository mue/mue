import { beforeEach, describe, expect, it, vi } from 'vitest';

import { resetStorage } from '@/lib/storage/persisted';

import { install } from '@/features/marketplace/api/install/install';
import { renamePacks } from '@/features/marketplace/api/updates/renamed-packs';
import { findPack, getLibrary, packName, updateLibrary } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

const old = {
  id: 'd58909e759ec',
  name: 'mue_photos',
  display_name: 'Mue API Photos',
  type: 'photos',
  photos: [],
};

beforeEach(() => {
  resetStorage();
  vi.stubGlobal('fetch', () => Promise.resolve(new Response('{}')));
});

describe('packs that were renamed', () => {
  it('renames an installed pack and the photo on the page, once', () => {
    const values = {
      'library:installed': [{ ...old }, { id: 'x', name: 'x', type: 'photos' }],
      'state:background:current': {
        url: 'u',
        photoInfo: { credit: 'P', pack_name: old.display_name },
      },
    };

    const changes = renamePacks(values);
    const installed = changes['library:installed'] as MarketplaceItem[];

    expect(installed.map(packName)).toEqual(['Mue Photos', 'x']);

    expect(changes['state:background:current']).toEqual({
      url: 'u',
      photoInfo: { credit: 'P', pack_name: 'Mue Photos' },
    });

    expect(renamePacks({ ...values, ...changes })).toEqual({});
  });

  it('keeps the name a pack without an id is stored under', () => {
    const { 'library:installed': installed } = renamePacks({
      'library:installed': [{ name: 'Mue API Photos', type: 'photos' }],
    });

    expect(installed).toEqual([
      { name: 'Mue API Photos', display_name: 'Mue Photos', type: 'photos' },
    ]);
  });

  it('finds the pack by its id and by any name it has had', () => {
    install('photos', old);
    expect(packName(getLibrary().installed[0]!)).toBe('Mue Photos');

    for (const key of [old.id, 'mue_photos', 'Mue API Photos', 'Mue Photos']) {
      expect(findPack(key)?.id).toBe(old.id);
    }

    updateLibrary({ installed: [] });
    expect(findPack('Mue Photos')).toBeUndefined();
  });
});
