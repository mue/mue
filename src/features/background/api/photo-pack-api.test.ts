import { beforeEach, describe, expect, it, vi } from 'vitest';

import { resetStorage } from '@/lib/storage/persisted';

import { buildPhotoPool, refreshAPIPackCache } from '@/features/background/api/photo-pack-api';
import { backgroundState } from '@/features/background/state';
import { updateLibrary } from '@/features/marketplace/library';

beforeEach(() => {
  resetStorage();
  vi.unstubAllGlobals();
});

describe('buildPhotoPool', () => {
  it('combines enabled static packs with cached API photos', () => {
    updateLibrary({
      installed: [
        {
          id: 's',
          name: 'Static',
          type: 'photos',
          photos: [{ photographer: 'P', url: { default: 'a' } }],
        },
        { id: 'off', name: 'Off', type: 'photos', photos: [{ url: { default: 'x' } }] },
        { id: 'api', name: 'Api', type: 'photos', api_enabled: true, api_provider: 'pexels' },
        { id: 'q', name: 'Quotes', type: 'quotes' },
      ],
      enabled: { off: false },
    });

    backgroundState.setState({
      packCache: { api: { photos: [{ url: { default: 'b' } }], fetchedAt: Date.now() } },
    });

    expect(buildPhotoPool().map((photo) => [photo.source, photo.pack_id])).toEqual([
      ['static', 's'],
      ['api:pexels', 'api'],
    ]);
  });
});

describe('refreshAPIPackCache', () => {
  it('stores unique photos from the provider', async () => {
    updateLibrary({
      installed: [
        { id: 'p', name: 'P', type: 'photos', api_enabled: true, api_endpoint: 'https://x.test/r' },
      ],
    });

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
      backgroundState
        .getState()
        .packCache.p?.photos.map((photo) => (photo.url as { default: string }).default),
    ).toEqual(['f0', 'f1']);
  });

  it('skips packs that are not API packs', async () => {
    updateLibrary({ installed: [{ id: 's', name: 'S', type: 'photos' }] });
    expect(await refreshAPIPackCache('s')).toBe(false);
  });
});
