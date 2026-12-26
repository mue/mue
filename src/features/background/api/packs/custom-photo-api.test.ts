import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetStorage } from '@/lib/storage/persisted';

import { fetchCustomPhotos, photosIn } from '@/features/background/api/packs/custom-photo-api';
import { refreshAPIPackCache } from '@/features/background/api/packs/pack-cache';
import { buildPhotoPool } from '@/features/background/api/packs/photo-pool';
import { install } from '@/features/marketplace/api/install/install';
import { getLibrary } from '@/features/marketplace/library';

const BASE = 'https://api.test/v1/random';

const urls = (data: unknown) => {
  return photosIn(data, BASE).map(({ url }) => (typeof url === 'string' ? url : url.default));
};

const respond = (body: BodyInit, type: string) => {
  const mock = vi.fn((_url: string) => {
    return Promise.resolve(new Response(body, { headers: { 'content-type': type } }));
  });

  vi.stubGlobal('fetch', mock);
  return mock;
};

beforeEach(resetStorage);
afterEach(() => vi.unstubAllGlobals());

describe('photos in an answer', () => {
  it('finds the photo rather than its page', () => {
    expect(urls([{ url: 'https://p.test/page', download_url: 'https://p.test/1.jpg' }])).toEqual([
      'https://p.test/1.jpg',
    ]);

    expect(
      urls({
        urls: { raw: 'https://u.test/raw', regular: 'https://u.test/regular' },
        links: { html: 'https://u.test/page' },
        user: { profile_image: { large: 'https://u.test/me' } },
      }),
    ).toEqual(['https://u.test/regular']);
  });

  it('reads lists, nested results and paths without a site', () => {
    expect(urls({ total: 2, results: [{ url: 'https://a/1' }, { url: 'https://a/2' }] })).toEqual([
      'https://a/1',
      'https://a/2',
    ]);

    expect(urls({ image: '/img/3.jpg' })).toEqual(['https://api.test/img/3.jpg']);
    expect(urls({ message: 'https://dog.test/1.jpg', status: 'success' })).toHaveLength(1);
  });

  it('ignores answers without a photo', () => {
    expect(urls({ message: 'Not allowed' })).toEqual([]);
    expect(urls(null)).toEqual([]);
  });

  it('credits whoever took it', () => {
    expect(photosIn({ url: 'https://a/1', user: { name: 'Ada' } }, BASE)[0]?.photographer).toBe(
      'Ada',
    );
  });
});

describe('a custom photo API', () => {
  it('uses the address itself when it answers with an image', async () => {
    respond('', 'image/jpeg');

    expect(await fetchCustomPhotos(BASE)).toEqual([{ url: { default: BASE }, private: true }]);
  });

  it('keeps an address that may hold a key to itself', async () => {
    const endpoint = `${BASE}?key=s3cret-key`;

    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
    expect(await fetchCustomPhotos(endpoint)).toEqual([
      { url: { default: endpoint }, private: true },
    ]);

    respond(
      JSON.stringify([
        { url: 'https://a.test/1.jpg?key=s3cret-key', author: 'Ada' },
        { url: 'https://a.test/2.jpg', author: 'Ada' },
      ]),
      'application/json',
    );

    expect((await fetchCustomPhotos(endpoint)).map((photo) => photo.private)).toEqual([
      true,
      undefined,
    ]);
  });

  it('is asked at its own address', async () => {
    const fetch = respond('{"url":"https://a/1.jpg"}', 'application/json');

    install(
      'photos',
      {
        id: 'mine',
        name: 'Mine',
        type: 'photos',
        api_enabled: true,
        api_provider: 'custom',
        api_endpoint: `${BASE}?key=1`,
      },
      { sideload: true },
    );

    const { id } = getLibrary().installed[0]!;

    await vi.waitFor(() => expect(buildPhotoPool()).toHaveLength(1));
    expect(await refreshAPIPackCache(id!)).toBe(true);

    expect(new Set(fetch.mock.calls.map(([url]) => url))).toEqual(new Set([`${BASE}?key=1`]));
    expect(buildPhotoPool()[0]).toMatchObject({
      pack_name: 'Mine',
      url: { default: 'https://a/1.jpg' },
    });
  });
});
