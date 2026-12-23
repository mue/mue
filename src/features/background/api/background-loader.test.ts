import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getBackgroundData } from '@/features/background/api/background-loader';
import { clearSettings, getRawSetting, setRawSetting } from '@/lib/settings';

vi.mock('@/features/background/api/avif-support', () => ({
  supportsAVIF: () => Promise.resolve(false),
}));

const apiImage = (id: string) => ({
  file: `https://img/${id}`,
  photographer: 'Jane Doe',
  id,
  pun: `pun-${id}`,
  location: { name: 'Somewhere', latitude: 1, longitude: 2 },
});

beforeEach(() => {
  clearSettings();
  vi.unstubAllGlobals();
});

describe('getBackgroundData', () => {
  it('returns the favourite before anything else', async () => {
    setRawSetting('backgroundType', 'colour');
    setRawSetting('favourite', JSON.stringify({ type: 'random_colour', url: '#123456' }));
    expect(await getBackgroundData()).toEqual({ type: 'colour', style: 'background:#123456' });
  });

  it('builds a colour background', async () => {
    setRawSetting('backgroundType', 'colour');
    setRawSetting('customBackgroundColour', 'rgb(1,2,3)');
    expect(await getBackgroundData()).toEqual({ type: 'colour', style: 'background: rgb(1,2,3)' });
  });

  it('fetches an API image, maps its credit links and queues more', async () => {
    setRawSetting('backgroundType', 'api');
    setRawSetting('offlineMode', 'false');
    let call = 0;
    const fetch = vi.fn((_url: string) =>
      Promise.resolve(new Response(JSON.stringify(apiImage(`i${call++}`)))),
    );
    vi.stubGlobal('fetch', fetch);

    const data = await getBackgroundData();
    expect(data?.url).toBe('https://img/i0');
    expect(data?.photoInfo?.photographerURL).toBe('https://mue.photos/jane-doe');
    expect(data?.photoInfo?.photoURL).toBe('https://mue.photos/p/i0');
    expect(String(fetch.mock.calls[0]?.[0])).toContain('/images/random?categories=&quality=high');

    await vi.waitFor(() => expect(JSON.parse(getRawSetting('imageQueue') ?? '[]')).toHaveLength(5));
    expect(JSON.parse(getRawSetting('currentBackground') ?? '{}').url).toBe('https://img/i0');
  });

  it('serves a photo pack image from the pool', async () => {
    setRawSetting('backgroundType', 'photo_pack');
    setRawSetting('offlineMode', 'false');
    setRawSetting(
      'installed',
      JSON.stringify([
        {
          id: 'p',
          name: 'Pack',
          type: 'photos',
          photos: [{ photographer: 'P', location: 'L', url: { default: 'https://a/1.jpg' } }],
        },
      ]),
    );
    const data = await getBackgroundData();
    expect(data?.type).toBe('photo_pack');
    expect(data?.photoInfo).toMatchObject({
      credit: 'P',
      location: 'L',
      pack_name: 'Pack',
      source: 'static',
    });
  });
});
