import { beforeEach, describe, expect, it, vi } from 'vitest';

import { resetStorage } from '@/lib/storage/persisted';

import {
  buildPhotoPool,
  refreshAPIPackCache,
} from '@/features/background/api/packs/photo-pack-api';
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

  it.each([
    ['one request where several photos come back', true, 1, 20],
    ['more requests where only one does', false, 5, 5],
  ])('fills the cache with %s', async (_, several, requests, photos) => {
    updateLibrary({
      installed: [
        {
          id: 'u',
          name: 'U',
          type: 'photos',
          api_enabled: true,
          api_provider: 'unsplash',
          api_endpoint: 'https://x.test/unsplash',
          settings_schema: [{ key: 'collections', label: 'Collections', type: 'text' }],
        },
      ],
      packSettings: { u: { collections: 'abc', topics: 'nature' } },
    });

    let made = 0;

    const fetch = vi.fn((_url: string) => {
      const photo = () => ({ file: `https://images.unsplash.com/${made++}`, photographer: 'P' });

      return Promise.resolve(
        new Response(JSON.stringify(several ? Array.from({ length: 20 }, photo) : photo())),
      );
    });

    vi.stubGlobal('fetch', fetch);
    await refreshAPIPackCache('u');

    expect(fetch).toHaveBeenCalledTimes(requests);
    expect(fetch.mock.calls[0]?.[0]).toMatch(/collections=abc&topics=nature&count=20$/);
    expect(backgroundState.getState().packCache.u?.photos).toHaveLength(photos);
  });

  it('skips packs that are not API packs', async () => {
    updateLibrary({ installed: [{ id: 's', name: 'S', type: 'photos' }] });
    expect(await refreshAPIPackCache('s')).toBe(false);
  });
});
