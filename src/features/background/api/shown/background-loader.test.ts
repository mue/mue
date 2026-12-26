import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import {
  addBackground,
  deleteBackgrounds,
} from '@/features/background/api/own-photos/custom-background-db';
import {
  loadBackground,
  restoreBackground,
  shouldReplaceOnOpen,
} from '@/features/background/api/shown/background-loader';
import { toggleFavourite } from '@/features/background/api/shown/favourite';
import { backgroundState, shownBackground } from '@/features/background/state';
import { updateLibrary } from '@/features/marketplace/library';

vi.mock('@/features/background/media/files/avif-support', () => ({
  supportsAVIF: () => Promise.resolve(false),
}));

const apiImage = (id: string) => {
  return {
    file: `https://img/${id}`,
    photographer: 'Jane Doe',
    id,
    pun: 116,
    location: { name: 'Somewhere', latitude: 1, longitude: 2 },
  };
};

const pack = (urls: string[]) => {
  return {
    id: 'p',
    name: 'Pack',
    type: 'photos',
    photos: urls.map((url) => ({ photographer: 'P', location: 'L', url: { default: url } })),
  };
};

beforeEach(() => {
  resetStorage();
  vi.unstubAllGlobals();
});

describe('loadBackground', () => {
  it('returns the favourite before anything else', async () => {
    setSetting('background.type', 'colour');
    backgroundState.setState({ favourite: { type: 'random_colour', url: '#123456' } });
    expect(await loadBackground()).toEqual({ type: 'colour', style: 'background:#123456' });
  });

  it('builds a colour background and remembers when it was shown', async () => {
    setSetting('background.type', 'colour');
    setSetting('background.colour', 'rgb(1,2,3)');
    expect(await loadBackground()).toEqual({ type: 'colour', style: 'background: rgb(1,2,3)' });
    expect(backgroundState.getState().current?.style).toBe('background: rgb(1,2,3)');
    expect(backgroundState.getState().startTime).toBeGreaterThan(0);
  });

  it('serves a photo pack image from the pool', async () => {
    updateLibrary({ installed: [pack(['https://a/1.jpg'])] });
    const data = await loadBackground();

    expect(data?.type).toBe('photo_pack');

    expect(data?.photoInfo).toMatchObject({
      credit: 'P',
      location: 'L',
      pack_name: 'Pack',
      source: 'static',
    });
  });

  it('avoids photos it showed recently', async () => {
    updateLibrary({ installed: [pack(['https://a/1.jpg', 'https://a/2.jpg'])] });
    const first = await loadBackground();
    const second = await loadBackground();

    expect(first?.photoInfo?.url).not.toBe(second?.photoInfo?.url);
  });

  it('never shows the same photo twice in a row once all were seen', async () => {
    updateLibrary({ installed: [pack(['https://a/1.jpg', 'https://a/2.jpg', 'https://a/3.jpg'])] });

    let previous: string | undefined;

    for (let i = 0; i < 20; i++) {
      const url = (await loadBackground())?.url;

      expect(url).not.toBe(previous);
      previous = url;
    }
  });

  it('skips excluded pack photos by url or by Mue id', async () => {
    const photos = [
      { url: 'https://a/excluded.jpg' },
      { url: 'https://a/low.webp?v=1', pun: '116' },
      { url: 'https://a/kept.jpg' },
    ];

    updateLibrary({ installed: [{ ...pack([]), photos }] });
    setSetting('background.exclude', ['https://a/excluded.jpg', '116']);

    for (let i = 0; i < 10; i++) {
      expect((await loadBackground())?.url).toBe('https://a/kept.jpg');
    }
  });

  it('only sends Mue ids to the API when excluding photos', async () => {
    const fetch = vi.fn((_url: string) =>
      Promise.resolve(new Response(JSON.stringify(apiImage('i0')))),
    );

    vi.stubGlobal('fetch', fetch);
    setSetting('background.exclude', ['https://a/1.jpg?x=1&y=2', '116']);
    await loadBackground();

    expect(fetch.mock.calls[0]?.[0]).toMatch(/&exclude=116$/);
  });

  it('falls back to a Mue image when no photo pack is installed', async () => {
    const fetch = vi.fn(() => Promise.resolve(new Response(JSON.stringify(apiImage('i0')))));

    vi.stubGlobal('fetch', fetch);

    const data = await loadBackground();

    expect(data?.url).toBe('https://img/i0');
    expect(data?.photoInfo?.photographerURL).toBe('https://mue.photos/@jane-doe');
    expect(data?.photoInfo?.photoURL).toBe('https://mue.photos/p/i0');
    expect(data?.photoInfo?.pun).toBe('116');
  });
});

describe('photos on Imgur', () => {
  const address = 'https://i.imgur.com/a.png';
  const proxied = `https://proxy.duckduckgo.com/iu/?u=${encodeURIComponent(address)}`;

  it('load through DuckDuckGo and keep their own address', async () => {
    updateLibrary({ installed: [pack([address])] });

    const data = await loadBackground();

    expect(data?.url).toBe(proxied);
    expect(data?.photoInfo?.url).toBe(address);
    expect(backgroundState.getState().recent).toEqual([address]);
  });

  it('go through it when they were stored before, but only once', async () => {
    for (const url of [address, proxied]) {
      const current = {
        type: 'photo_pack',
        source: 'photo_pack',
        url,
        photoInfo: { url: address },
      };

      backgroundState.setState({ current, startTime: Date.now() });
      expect((await restoreBackground())?.url).toBe(proxied);
    }
  });

  it('never go through it when their address is private or they are videos', async () => {
    const [photo] = pack([address]).photos;

    updateLibrary({ installed: [{ ...pack([]), photos: [{ ...photo, private: true }] }] });
    expect((await loadBackground())?.url).toBe(address);

    backgroundState.setState({
      favourite: { type: 'photo_pack', url: address, private: true },
    });

    expect((await loadBackground())?.url).toBe(address);

    backgroundState.setState({ favourite: null });
    updateLibrary({ installed: [pack(['https://i.imgur.com/a.mp4'])] });
    expect((await loadBackground())?.url).toBe('https://i.imgur.com/a.mp4');
  });

  it('are favourites under their own address', async () => {
    const element = document.createElement('div');

    element.id = 'backgroundImage';
    element.style.backgroundImage = `url("${proxied}")`;
    document.body.append(element);
    updateLibrary({ installed: [pack([address])] });

    await toggleFavourite((await loadBackground())!.photoInfo!);
    element.remove();
    expect(backgroundState.getState().favourite).toMatchObject({ url: address, original: address });

    const shown = await loadBackground();

    expect(shown?.url).toBe(proxied);
    expect(shown?.photoInfo?.url).toBe(address);
  });

  it('are not asked for in offline mode', async () => {
    setSetting('background.frequency', 'day');
    updateLibrary({ installed: [pack([address])] });
    await loadBackground();
    expect(shouldReplaceOnOpen()).toBe(false);

    setSetting('app.offlineMode', true);
    backgroundState.setState({ favourite: { type: 'photo_pack', url: address } });
    expect(shouldReplaceOnOpen()).toBe(true);
    expect((await loadBackground())?.url).toMatch(/^offline-images\//);
    expect(shouldReplaceOnOpen()).toBe(false);
  });
});

it('pins an uploaded image without copying it, until it is removed', async () => {
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:picture');

  const id = await addBackground({ file: new Blob(['a'], { type: 'image/png' }), name: 'A' });
  const other = await addBackground({ file: new Blob(['b'], { type: 'image/png' }), name: 'B' });

  setSetting('background.type', 'custom');
  shownBackground.setState({ data: { id, type: 'custom' } });
  await toggleFavourite({});
  expect(backgroundState.getState().favourite).toEqual({ type: 'custom', url: '', image: id });

  for (let index = 0; index < 5; index++) {
    expect((await loadBackground())?.id).toBe(id);
  }

  await deleteBackgrounds([id]);
  expect((await loadBackground())?.id).toBe(other);
});
