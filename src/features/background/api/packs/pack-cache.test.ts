import { beforeEach, describe, expect, it, vi } from 'vitest';

import { queryClient } from '@/lib/query';
import { resetStorage } from '@/lib/storage/persisted';

import { refreshAPIPackCache } from '@/features/background/api/packs/pack-cache';
import { buildPhotoPool } from '@/features/background/api/packs/photo-pool';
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
    expect(fetch.mock.calls[0]?.[0]).toMatch(
      /collections=abc&topics=nature&count=20&quality=normal$/,
    );
    expect(backgroundState.getState().packCache.u?.photos).toHaveLength(photos);
  });

  it('skips packs that are not API packs', async () => {
    updateLibrary({ installed: [{ id: 's', name: 'S', type: 'photos' }] });
    expect(await refreshAPIPackCache('s')).toBe(false);
  });
});

describe('a pack from before packs said how to ask them', () => {
  const photo = { url: { default: 'https://x.test/old.jpg' } };

  const old = {
    id: 'p',
    name: 'P',
    type: 'photos',
    api_enabled: true,
    direct_api: true,
    api_endpoint: 'https://x.test/search',
    settings_schema: [{ key: 'api_key', label: 'Key', type: 'text', secure: true }],
  };

  const latest = {
    ...old,
    updated_at: '2026-12-26T00:00:00.000Z',
    requires_api_key: true,
    photo_map: {
      list: 'photos',
      params: { key: '{api_key}' },
      url: '{file}',
      photographer: '{by}',
    },
  };

  beforeEach(() => {
    queryClient.clear();

    updateLibrary({ installed: [old], packSettings: { p: { api_key: btoa('secret') } } });
    backgroundState.setState({ packCache: { p: { photos: [photo], fetchedAt: 0 } } });
  });

  it('gets its new version first, and keeps its key', async () => {
    const fetching = vi.fn((input: string | URL) => {
      return Promise.resolve(
        Response.json(
          String(input).endsWith('/marketplace/item/p')
            ? { data: latest }
            : { photos: [{ file: 'https://x.test/new.jpg', by: 'Ada' }] },
        ),
      );
    });

    vi.stubGlobal('fetch', fetching);

    expect(await refreshAPIPackCache('p')).toBe(true);
    expect(String(fetching.mock.calls.at(-1)?.[0])).toBe('https://x.test/search?key=secret');
    expect(buildPhotoPool()).toMatchObject([{ url: { default: 'https://x.test/new.jpg' } }]);
  });

  it('keeps its photos when the marketplace cannot be reached', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));

    expect(await refreshAPIPackCache('p')).toBe(false);
    expect(buildPhotoPool()).toMatchObject([photo]);
  });
});

it('does not ask a pack that needs a key without one', async () => {
  const fetching = vi.fn();

  vi.stubGlobal('fetch', fetching);

  updateLibrary({
    installed: [{ id: 'k', name: 'K', type: 'photos', api_enabled: true, requires_api_key: true }],
  });

  expect(await refreshAPIPackCache('k')).toBe(false);
  expect(fetching).not.toHaveBeenCalled();
});

it('asks again when the settings changed while it was asking', async () => {
  updateLibrary({
    installed: [
      {
        id: 'q',
        name: 'Q',
        type: 'photos',
        api_enabled: true,
        api_provider: 'mue',
        settings_schema: [{ key: 'categories', type: 'chipselect', label: 'Categories' }],
      },
    ],
    packSettings: { q: { categories: 'first' } },
  });

  const fetch = vi.fn((_url: string) => {
    return Promise.resolve(new Response(JSON.stringify([{ file: 'https://x.test/a.jpg' }])));
  });

  vi.stubGlobal('fetch', fetch);

  const asking = refreshAPIPackCache('q');

  updateLibrary({ packSettings: { q: { categories: 'second' } } });
  await refreshAPIPackCache('q');
  await asking;

  expect(fetch.mock.calls.at(-1)?.[0]).toContain('categories=second');
});
