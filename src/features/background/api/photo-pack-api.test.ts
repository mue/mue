import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildPhotoPool, refreshAPIPackCache } from '@/features/background/api/photo-pack-api';
import { clearSettings, getRawSetting, setRawSetting } from '@/lib/settings';

const json = (key: string) => JSON.parse(getRawSetting(key) ?? 'null');

beforeEach(() => {
  clearSettings();
  vi.unstubAllGlobals();
});

describe('buildPhotoPool', () => {
  it('combines enabled static packs with ready API caches', () => {
    setRawSetting(
      'installed',
      JSON.stringify([
        {
          id: 's',
          name: 'Static',
          type: 'photos',
          photos: [{ photographer: 'P', url: { default: 'a' } }],
        },
        { id: 'off', name: 'Off', type: 'photos', photos: [{ url: { default: 'x' } }] },
        { id: 'api', name: 'Api', type: 'photos', api_enabled: true, api_provider: 'pexels' },
        { id: 'q', name: 'Quotes', type: 'quotes' },
      ]),
    );
    setRawSetting('enabledPacks', JSON.stringify({ off: false }));
    setRawSetting('api_packs_ready', JSON.stringify(['api']));
    setRawSetting(
      'api_pack_cache',
      JSON.stringify({ api: { photos: [{ url: { default: 'b' } }] } }),
    );

    expect(buildPhotoPool().map((photo) => [photo.source, photo.pack_id])).toEqual([
      ['static', 's'],
      ['api:pexels', 'api'],
    ]);
  });
});

describe('refreshAPIPackCache', () => {
  it('stores unique photos from the provider and marks the pack ready', async () => {
    setRawSetting(
      'installed',
      JSON.stringify([
        { id: 'p', name: 'P', type: 'photos', api_enabled: true, api_endpoint: 'https://x.test/r' },
      ]),
    );
    let call = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(JSON.stringify({ file: `f${call++ % 2}`, photographer: 'P' })),
        ),
      ),
    );

    expect(await refreshAPIPackCache('p')).toBe(true);
    expect(
      json('api_pack_cache').p.photos.map(
        (photo: { url: { default: string } }) => photo.url.default,
      ),
    ).toEqual(['f0', 'f1']);
    expect(json('api_packs_ready')).toEqual(['p']);
  });

  it('skips packs that are not API packs', async () => {
    setRawSetting('installed', JSON.stringify([{ id: 's', name: 'S', type: 'photos' }]));
    expect(await refreshAPIPackCache('s')).toBe(false);
  });
});
