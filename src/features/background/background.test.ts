import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';
import { toasterReady } from '@/lib/toast';
import { requestNewBackground, setVideoPaused, uiStore } from '@/lib/ui';

import type { CustomBackground } from '@/features/background/api/own-photos/custom-background-db';
import Background from '@/features/background/background';
import { prepareImage } from '@/features/background/media/files/prepare-image';
import { SourceTiles } from '@/features/background/options/sections/source-tiles';
import { backgroundState, shownBackground } from '@/features/background/state';
import { install } from '@/features/marketplace/api/install/install';
import { uninstall } from '@/features/marketplace/api/install/uninstall';
import { updateLibrary } from '@/features/marketplace/library';

const custom = vi.hoisted(() => ({ list: [] as CustomBackground[] }));

vi.mock('@/features/background/api/own-photos/custom-background-db', () => ({
  getAllBackgrounds: () => Promise.resolve(custom.list),
  getBackground: (id: number) => Promise.resolve(custom.list.find((item) => item.id === id)),
}));

vi.mock('@/features/background/media/files/prepare-image', () => ({ prepareImage: vi.fn() }));
vi.mock('@/features/background/components/photo-info/photo-information', () => ({
  default: () => null,
}));

const prepare = vi.mocked(prepareImage);

const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue();

let root: Root;

const wait = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));
const layers = () => [...document.querySelectorAll<HTMLElement>('.fixed.-z-2 > *')];
const image = () => document.getElementById('backgroundImage')?.style.backgroundImage ?? '';

const noImagesNotice = () => toast.getToasts().some(({ id }) => id === 'no-images');

const change = async (action: () => void) => {
  act(action);
  await wait();
};

beforeEach(async () => {
  toasterReady(toast);

  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

  resetStorage();

  updateLibrary({
    installed: [{ id: 'base', name: 'base', type: 'photos', photos: [{ url: 'https://img/api' }] }],
  });

  uiStore.setState({ videoPaused: null });
  custom.list = [];
  prepare.mockReset();
  prepare.mockImplementation((url) => Promise.resolve(url));

  document.body.innerHTML = '<div id="root"></div>';
  root = createRoot(document.getElementById('root')!);

  act(() => root.render(createElement(Background)));
  await wait(1000);
});

afterEach(() => {
  act(() => root.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Background', () => {
  it('fades from an API photo to a custom image, then drops the photo', async () => {
    expect(image()).toContain('https://img/api');

    custom.list = [{ id: 1, url: 'https://img/custom' }];
    await change(() => setSetting('background.type', 'custom'));

    expect(layers()).toHaveLength(2);
    expect(image()).toContain('https://img/custom');
    expect(layers()[1]?.className).toContain('page-fade');

    await wait(1000);
    expect(layers()).toHaveLength(1);
    expect(image()).toContain('https://img/custom');
  });

  it('brings back the photo each source had', async () => {
    updateLibrary({
      installed: [
        {
          id: 'base',
          name: 'base',
          type: 'photos',
          photos: [{ url: 'https://img/api' }, { url: 'https://img/other' }],
        },
      ],
    });

    await change(requestNewBackground);
    await wait(1000);

    const shown = image();

    custom.list = [{ id: 1, url: 'https://img/custom' }];
    await change(() => setSetting('background.type', 'custom'));
    await wait(1000);
    expect(image()).toContain('https://img/custom');

    await change(() => setSetting('background.type', 'photo_pack'));
    await wait(1000);
    expect(image()).toBe(shown);
    expect(backgroundState.getState().current?.source).toBe('photo_pack');
  });

  it('keeps the old photo and its preview until the next one is ready', async () => {
    const before = shownBackground.getState().data;
    let finish = (_url: string) => {};

    prepare.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    await change(requestNewBackground);
    await wait(2000);
    expect(image()).toContain('https://img/api');
    expect(shownBackground.getState().data).toBe(before);

    await change(() => finish('https://img/next'));
    expect(image()).toContain('https://img/next');
    expect(shownBackground.getState().data).not.toBe(before);
  });

  it('ignores a slow photo once another source was picked', async () => {
    let finish = (_url: string) => {};

    prepare.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    await change(requestNewBackground);
    await change(() => setSetting('background.type', 'colour'));
    await change(() => finish('https://img/late'));
    await wait(1000);

    expect(layers()).toHaveLength(1);
    expect(image()).not.toContain('https://img');
    expect(backgroundState.getState().current?.source).toBe('colour');
  });

  it('recolours in place while the colour is being picked', async () => {
    await change(() => setSetting('background.type', 'colour'));
    await wait(1000);

    const [layer] = layers();

    await change(() => setSetting('background.colour', 'rgb(1, 2, 3)'));
    expect(layers()).toEqual([layer]);
    expect(layer?.style.background).toBe('rgb(1, 2, 3)');
  });

  it('asks for images when there are none, and shows the first one added', async () => {
    await change(() => setSetting('background.type', 'custom'));
    expect(noImagesNotice()).toBe(true);

    custom.list = [{ id: 1, url: 'https://img/custom' }];
    await change(requestNewBackground);
    expect(noImagesNotice()).toBe(false);
    expect(image()).toContain('https://img/custom');
  });

  it('replaces the video element for each video', async () => {
    custom.list = [{ id: 1, url: 'https://img/1.mp4' }];
    await change(() => setSetting('background.type', 'custom'));

    const first = document.getElementById('backgroundVideo');

    custom.list = [{ id: 2, url: 'https://img/2.mp4' }];
    await change(requestNewBackground);

    const second = document.getElementById('backgroundVideo');

    expect(second).not.toBe(first);
    expect(second?.className).toContain('opacity-0');

    act(() => void second?.dispatchEvent(new Event('loadeddata')));
    await wait(1000);
    expect(layers()).toEqual([second]);
  });

  it('keeps a video still without animations until it is played', async () => {
    custom.list = [{ id: 1, url: 'https://img/1.mp4' }];
    setSetting('app.animations', false);
    play.mockClear();
    pause.mockClear();
    await change(() => setSetting('background.type', 'custom'));

    expect(document.querySelector('video')?.autoplay).toBe(false);
    expect(pause).toHaveBeenCalled();
    expect(play).not.toHaveBeenCalled();

    await change(() => setVideoPaused(false));
    expect(play).toHaveBeenCalled();

    pause.mockClear();
    await change(() => setVideoPaused(true));
    expect(pause).toHaveBeenCalled();
  });

  it('plays a video at its own speed and volume, and changes both at once', async () => {
    custom.list = [{ id: 1, url: 'https://img/1.mp4' }];
    setSetting('background.videoMute', false);
    setSetting('background.videoVolume', 40);
    await change(() => setSetting('background.type', 'custom'));

    const video = document.querySelector('video')!;

    expect(video).toMatchObject({ muted: false, volume: 0.4, playbackRate: 1 });

    await change(() => setSetting('background.videoSpeed', 50));
    expect(document.querySelector('video')).toBe(video);
    expect(video.playbackRate).toBe(0.5);
  });

  it('plays without sound while the browser blocks it, until someone does something', async () => {
    custom.list = [{ id: 1, url: 'https://img/1.mp4' }];
    setSetting('background.videoMute', false);
    play.mockRejectedValueOnce(new DOMException('No sound yet', 'NotAllowedError'));
    play.mockClear();
    await change(() => setSetting('background.type', 'custom'));

    const video = document.querySelector('video')!;

    expect(video.muted).toBe(true);
    expect(play).toHaveBeenCalledTimes(2);

    await change(() => document.body.click());
    expect(video.muted).toBe(false);
  });

  it('drops the favourite when another source is picked', async () => {
    const favourite = { type: 'photo_pack', url: 'https://img/favourite' };

    backgroundState.setState({ favourite });
    await change(requestNewBackground);
    expect(image()).toContain('https://img/favourite');

    await change(() =>
      root.render([createElement(Background, { key: 1 }), createElement(SourceTiles, { key: 2 })]),
    );
    await change(() => document.querySelector<HTMLInputElement>('[value=random_colour]')?.click());

    expect(backgroundState.getState().favourite).toBeNull();
    expect(shownBackground.getState().data?.type).toBe('colour');

    await change(() => document.querySelector<HTMLInputElement>('[value=photo_pack]')?.click());
    expect(image()).toContain('https://img/api');
  });

  it('leaves the page alone when a photo pack is installed and removed', async () => {
    await change(() => setSetting('background.type', 'colour'));
    await wait(1000);

    const before = layers();
    const pack = { id: 'p', name: 'p', type: 'photos', photos: [{ url: 'https://img/pack' }] };

    await change(() => void install('photos', pack));
    await change(() => uninstall('p'));
    expect(layers()).toEqual(before);

    await change(() => void install('photos', pack));
    await change(() => setSetting('background.type', 'random_colour'));
    await change(() => setSetting('background.type', 'photo_pack'));
    expect(image()).toContain('https://img/api');
  });
});
