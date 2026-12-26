import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetStorage } from '@/lib/storage/persisted';

import {
  refreshAPIPackCache,
  refreshStaleAPIPacks,
} from '@/features/background/api/packs/pack-cache';
import { buildPhotoPool } from '@/features/background/api/packs/photo-pool';
import { backgroundState } from '@/features/background/state';
import { updateLibrary } from '@/features/marketplace/library';
import type { PhotoMap } from '@/features/marketplace/types';

const respond = (body: string, type: string) => {
  const fetching = vi.fn((_url: URL, _options?: RequestInit) => {
    return Promise.resolve(new Response(body, { headers: { 'content-type': type } }));
  });

  vi.stubGlobal('fetch', fetching);
  return fetching;
};

const add = (photo_map: PhotoMap, api_endpoint: string, settings = {}) => {
  updateLibrary({
    installed: [
      {
        id: 'day',
        name: 'Day',
        type: 'photos',
        api_enabled: true,
        api_endpoint,
        photo_map,
        settings_schema: [
          { key: 'width', label: 'Width', type: 'dropdown' },
          {
            key: 'license',
            label: 'Licence',
            type: 'dropdown',
            options: [{ value: 'cc_by', label: 'CC BY', sends: '4' }],
          },
          { key: 'api_key', label: 'Key', type: 'text', secure: true },
        ],
      },
    ],
    packSettings: { day: settings },
  });
};

beforeEach(resetStorage);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('a pack that says where its photos are', () => {
  it('reads JSON, and puts the date and settings in the address', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-04T10:00:00Z'), toFake: ['Date'] });

    add(
      {
        list: 'query.pages',
        url: '{info.0.file}',
        photographer: '{info.0.artist} ({info.0.licence})',
        description: '{about}',
        photo_page: '{page}',
      },
      'https://x.test/api?title=Potd/{date}',
      { width: '1920', api_key: btoa('secret') },
    );

    const fetching = respond(
      JSON.stringify({
        query: {
          pages: [
            {
              info: [
                { file: 'https://x.test/1.jpg', artist: '<a href="/u">Ada</a>', licence: 'CC BY' },
              ],
              about: 'A <i>room</i> &amp;<br>a garden',
              page: 'javascript:alert(1)',
            },
            { info: [{ file: 'http://x.test/2.jpg' }] },
          ],
        },
      }),
      'application/json',
    );

    expect(await refreshAPIPackCache('day')).toBe(true);
    expect(fetching).toHaveBeenCalledTimes(1);

    expect(String(fetching.mock.calls[0]![0])).toBe(
      'https://x.test/api?title=Potd%2F2026-12-04&width=1920&api_key=secret',
    );

    const photos = buildPhotoPool();

    expect(photos).toHaveLength(1);

    expect(photos[0]).toMatchObject({
      url: { default: 'https://x.test/1.jpg' },
      photographer: 'Ada (CC BY)',
      description: 'A room & a garden',
      photo_page: undefined,
    });
  });

  it('reads a feed, and only takes as many as the pack says', async () => {
    add(
      { list: 'item', take: 1, url: '{apod:hdurl}', photographer: '{apod:credit}' },
      'https://x.test/feed/',
    );

    const item = (name: string) => {
      return `<item><apod:hdurl>https://x.test/${name}.jpg</apod:hdurl><apod:credit><![CDATA[<a href="#">NASA</a> &amp; ESA]]></apod:credit></item>`;
    };

    respond(
      `<?xml version="1.0"?><rss xmlns:apod="https://x.test/"><channel>${item('new')}${item('old')}</channel></rss>`,
      'application/rss+xml; charset=UTF-8',
    );

    await refreshAPIPackCache('day');

    expect(buildPhotoPool()).toMatchObject([
      { url: { default: 'https://x.test/new.jpg' }, photographer: 'NASA & ESA' },
    ]);
  });

  it('sends settings under the names and in the place the pack says', async () => {
    add(
      {
        list: 'photos',
        params: { q: '{width} wide', licence: '{license}', empty: '{missing}', type: 'photo' },
        headers: { Authorization: '{api_key}' },
        url: '{file}',
        photographer: '{user}',
        photographer_page: 'https://x.test/{user}/',
        colour: '{colour}',
      },
      'https://x.test/api',
      { width: '1920', license: 'cc_by', api_key: btoa('secret') },
    );

    const fetching = respond(
      JSON.stringify({
        photos: [
          { file: 'https://x.test/1.jpg', user: 'ada', colour: '#aabbcc' },
          { file: 'https://x.test/2.jpg', user: 'ada', colour: 'url(https://y.test)' },
        ],
      }),
      'application/json',
    );

    await refreshAPIPackCache('day');

    const [address, options] = fetching.mock.calls[0]!;

    expect(String(address)).toBe('https://x.test/api?q=1920+wide&licence=4&type=photo');
    expect(options?.headers).toEqual({ Authorization: 'secret' });

    expect(buildPhotoPool()).toMatchObject([
      { photographer_page: 'https://x.test/ada/', colour: '#aabbcc' },
      { photographer_page: 'https://x.test/ada/' },
    ]);

    expect(buildPhotoPool()[1]?.colour).toBeUndefined();
  });

  it('chooses a page, and takes the first one when that is empty', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99);

    add(
      { list: 'data', params: { page: '{page}' }, pages: 5, url: '{file}', photographer: 'Me' },
      'https://x.test/',
    );

    const fetching = vi.fn((url: URL) => {
      const data = url.searchParams.get('page') === '1' ? [{ file: 'https://x.test/1.jpg' }] : [];

      return Promise.resolve(Response.json({ data }));
    });

    vi.stubGlobal('fetch', fetching);

    expect(await refreshAPIPackCache('day')).toBe(true);
    expect(fetching.mock.calls.map(([url]) => url.searchParams.get('page'))).toEqual(['5', '1']);
  });

  it('asks again only once its photo is old', async () => {
    add({ list: 'data', url: '{file}', photographer: 'Me' }, 'https://x.test/');

    const fetching = respond('{"data":[{"file":"https://x.test/1.jpg"}]}', 'application/json');

    await refreshAPIPackCache('day');
    refreshStaleAPIPacks();
    expect(fetching).toHaveBeenCalledTimes(1);

    backgroundState.setState(({ packCache }) => ({
      packCache: { day: { photos: packCache.day!.photos, fetchedAt: 0 } },
    }));

    refreshStaleAPIPacks();
    expect(fetching).toHaveBeenCalledTimes(2);
  });
});
