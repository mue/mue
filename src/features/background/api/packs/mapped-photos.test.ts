import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetStorage } from '@/lib/storage/persisted';

import {
  buildPhotoPool,
  refreshAPIPackCache,
  refreshStaleAPIPacks,
} from '@/features/background/api/packs/photo-pack-api';
import { backgroundState } from '@/features/background/state';
import { updateLibrary } from '@/features/marketplace/library';
import type { PhotoMap } from '@/features/marketplace/types';

const respond = (body: string, type: string) => {
  const fetching = vi.fn((_url: URL) => {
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
