import { beforeEach, describe, expect, it, vi } from 'vitest';
import { migrateAPIUsersToPhotoPacks } from '@/lib/migrations';

const items: Record<string, object> = {
  d58909e759ec: {
    id: 'd58909e759ec',
    name: 'Mue',
    type: 'photos',
    api_enabled: true,
    api_provider: 'mue',
    photos: [],
  },
  c0094361594f: {
    id: 'c0094361594f',
    name: 'Unsplash',
    type: 'photos',
    api_enabled: true,
    api_provider: 'unsplash',
    requires_api_key: true,
    photos: [],
  },
  '0c8a5bdebd13': { id: '0c8a5bdebd13', name: 'Quotes', type: 'quotes', quotes: [] },
};

const json = (key: string) => JSON.parse(localStorage.getItem(key) ?? 'null');

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      const id = url.split('/').pop() ?? '';
      return Promise.resolve(new Response(JSON.stringify(items[id] ? { data: items[id] } : {})));
    }),
  );
});

describe('migrateAPIUsersToPhotoPacks', () => {
  it('marks fresh installs as migrated without installing anything', async () => {
    await migrateAPIUsersToPhotoPacks();
    expect(localStorage.getItem('api_migration_completed')).toBe('true');
    expect(localStorage.getItem('installed')).toBeNull();
  });

  it('moves API background users onto the matching photo pack and keeps their settings', async () => {
    localStorage.setItem('backgroundType', 'api');
    localStorage.setItem('backgroundAPI', 'mue');
    localStorage.setItem('apiQuality', 'low');
    localStorage.setItem('quoteType', 'api');

    await migrateAPIUsersToPhotoPacks();

    expect(json('enabledPacks')).toEqual({
      d58909e759ec: true,
      c0094361594f: false,
      '0c8a5bdebd13': true,
    });
    expect(json('photopack_settings_d58909e759ec')).toEqual({
      quality: 'datasaver',
      categories: ['nature'],
    });
    expect(localStorage.getItem('backgroundType')).toBe('photo_pack');
    expect(localStorage.getItem('quoteType')).toBe('quote_pack');
    expect(
      json('installed')
        .map((pack: { id: string }) => pack.id)
        .sort(),
    ).toEqual(Object.keys(items).sort());
  });

  it('installs the default packs for other users without changing their sources', async () => {
    localStorage.setItem('backgroundType', 'colour');
    localStorage.setItem('quoteType', 'custom');
    await migrateAPIUsersToPhotoPacks();
    expect(json('enabledPacks')).toEqual({
      d58909e759ec: true,
      c0094361594f: false,
      '0c8a5bdebd13': true,
    });
    expect(localStorage.getItem('backgroundType')).toBe('colour');
    expect(localStorage.getItem('oldBackgroundType')).toBeNull();
    expect(localStorage.getItem('quoteType')).toBe('custom');
    expect(localStorage.getItem('oldQuoteType')).toBeNull();
  });
});
