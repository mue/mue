import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { followMatch } from '@/features/background/api/match/photo-match';
import {
  isBackgroundDue,
  loadBackground,
  shouldReplaceOnOpen,
} from '@/features/background/api/shown/background-loader';
import { backgroundState, shownBackground } from '@/features/background/state';
import { updateLibrary } from '@/features/marketplace/library';

vi.mock('@/features/background/api/own-photos/custom-background-db', () => ({
  getAllBackgrounds: async () => [
    { id: 1, url: 'https://a/1', folder: 'Sunrise' },
    { id: 2, url: 'https://a/2', folder: 'Stars' },
    { id: 3, url: 'https://a/3', folder: '' },
  ],
  getBackground: async () => undefined,
}));

const at = (hour: number) => vi.setSystemTime(new Date(2026, 5, 1, hour));

const sorted = (values: unknown[]) => [...new Set(values)].toSorted();

const several = async () => {
  const shown = [];

  backgroundState.setState({ recent: [] });

  for (let index = 0; index < 6; index++) {
    shown.push(await loadBackground());
  }

  return shown;
};

const images = async () => sorted((await several()).map((data) => data?.id));
const packs = async () => sorted((await several()).map((data) => data?.photoInfo?.pack_id));

const pack = (id: string, photos = 2) => ({
  id,
  name: id,
  type: 'photos',
  photos: Array.from({ length: photos }, (_, index) => ({
    url: { default: `https://${id}/${index}` },
  })),
});

const install = (enabled = {}) => {
  updateLibrary({ installed: [pack('sun'), pack('moon'), pack('empty', 0)], enabled } as never);
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  resetStorage();
  at(8);
  setSetting('background.type', 'custom');
  setSetting('background.frequency', 'day');
});

afterEach(() => vi.useRealTimers());

describe('photos by time of day', () => {
  beforeEach(() => {
    setSetting('background.match', 'time');

    setSetting('background.dayFolders', {
      morning: 'Sunrise',
      afternoon: '',
      evening: 'Gone',
      night: 'Stars',
    });
  });

  it('uses the folder for the time, and every image without one', async () => {
    expect(await images()).toEqual([1]);
    at(23);
    expect(await images()).toEqual([2]);
    at(14);
    expect(await images()).toEqual([1, 2, 3]);
    at(19);
    expect(await images()).toEqual([1, 2, 3]);
  });

  it('changes when the next part of the day starts', async () => {
    await loadBackground();
    at(10);
    expect(isBackgroundDue()).toBe(false);
    expect(shouldReplaceOnOpen()).toBe(false);
    at(13);
    expect(isBackgroundDue()).toBe(true);
    expect(shouldReplaceOnOpen()).toBe(true);
  });

  it('knows which part a photo from an earlier version was for', async () => {
    const current = { id: 1, type: 'custom', source: 'custom' };

    backgroundState.setState({ current, startTime: Date.now() });
    at(10);
    expect(isBackgroundDue()).toBe(false);
    at(13);
    expect(isBackgroundDue()).toBe(true);
  });

  it('does nothing for photo packs until one is chosen', async () => {
    install();
    setSetting('background.type', 'photo_pack');
    await loadBackground();
    at(13);
    expect(isBackgroundDue()).toBe(false);
    setSetting('background.dayPacks.afternoon', 'moon');
    expect(isBackgroundDue()).toBe(true);
    expect(await packs()).toEqual(['moon']);
  });
});

describe('photos by theme', () => {
  beforeEach(() => {
    setSetting('background.match', 'theme');
    setSetting('app.theme', 'light');
  });

  it('uses a folder for each', async () => {
    setSetting('background.themeFolders', { light: 'Sunrise', dark: 'Stars' });
    expect(await images()).toEqual([1]);
    expect(isBackgroundDue()).toBe(false);

    setSetting('app.theme', 'dark');
    expect(isBackgroundDue()).toBe(true);
    expect(await images()).toEqual([2]);
    expect(isBackgroundDue()).toBe(false);
  });

  it('uses a pack for each, and every pack when that one has nothing to show', async () => {
    install();
    setSetting('background.type', 'photo_pack');
    setSetting('background.themePacks', { light: 'sun', dark: 'moon' });
    expect(await packs()).toEqual(['sun']);
    setSetting('app.theme', 'dark');
    expect(await packs()).toEqual(['moon']);

    install({ moon: false });
    expect(await packs()).toEqual(['sun']);
    install();

    for (const missing of ['empty', 'removed']) {
      setSetting('background.themePacks.dark', missing);
      expect(await packs()).toEqual(['moon', 'sun']);
    }
  });

  it('lets a new pack, a photo someone chose and a favourite win', async () => {
    install();
    setSetting('background.themeFolders.light', 'Sunrise');
    setSetting('background.themePacks.light', 'sun');

    backgroundState.setState({ next: 3 });
    expect((await loadBackground())?.id).toBe(3);
    expect(isBackgroundDue()).toBe(false);

    setSetting('background.type', 'photo_pack');
    backgroundState.setState({ waitingPack: { id: 'moon', previousType: 'photo_pack' } });
    expect((await loadBackground())?.photoInfo?.pack_id).toBe('moon');

    backgroundState.setState({ favourite: { type: 'photo_pack', url: 'https://kept' } });
    expect((await loadBackground())?.url).toBe('https://kept');
  });

  it('changes an open tab with the theme, unless a favourite is pinned', async () => {
    const change = vi.fn();
    const stop = followMatch(change);

    setSetting('background.themeFolders.light', 'Sunrise');
    shownBackground.setState({ data: await loadBackground() });
    setSetting('app.animations', false);
    expect(change).not.toHaveBeenCalled();

    setSetting('app.theme', 'dark');
    expect(change).toHaveBeenCalledOnce();

    backgroundState.setState({ favourite: { type: 'custom', url: 'https://kept' } });
    setSetting('app.animations', true);
    expect(change).toHaveBeenCalledOnce();

    stop();
  });
});

it('plays a video from a pack, straight from its address', async () => {
  setSetting('background.type', 'photo_pack');

  updateLibrary({
    installed: [
      { id: 'v', name: 'V', type: 'photos', photos: [{ url: { default: 'https://a/1.mp4' } }] },
    ] as never,
  });

  expect(await loadBackground()).toMatchObject({ url: 'https://a/1.mp4', video: true });
});
