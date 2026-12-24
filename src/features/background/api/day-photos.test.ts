import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import {
  isBackgroundDue,
  loadBackground,
  shouldReplaceOnOpen,
} from '@/features/background/api/background-loader';
import { backgroundState } from '@/features/background/state';
import { updateLibrary } from '@/features/marketplace/library';

vi.mock('@/features/background/api/custom-background-db', () => ({
  getAllBackgroundsWithMetadata: async () => [
    { id: 1, url: 'data:image/png,1', folder: 'Sunrise' },
    { id: 2, url: 'data:image/png,2', folder: 'Stars' },
    { id: 3, url: 'data:image/png,3', folder: '' },
  ],
  getBackground: async () => undefined,
}));

const at = (hour: number) => vi.setSystemTime(new Date(2026, 5, 1, hour));

const shown = async () => {
  const ids = [];

  backgroundState.setState({ recent: [] });

  for (let index = 0; index < 6; index++) {
    ids.push((await loadBackground())?.id);
  }

  return [...new Set(ids)].toSorted();
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  resetStorage();
  setSetting('background.type', 'custom');
  setSetting('background.frequency', 'daily' as never);
  setSetting('background.dayPhotos', true);

  setSetting('background.dayFolders', {
    morning: 'Sunrise',
    afternoon: '',
    evening: 'Gone',
    night: 'Stars',
  });
});

afterEach(() => vi.useRealTimers());

describe('photos by time of day', () => {
  it('uses the folder for the time, and every image without one', async () => {
    at(8);
    expect(await shown()).toEqual([1]);
    at(23);
    expect(await shown()).toEqual([2]);
    at(14);
    expect(await shown()).toEqual([1, 2, 3]);
    at(19);
    expect(await shown()).toEqual([1, 2, 3]);
  });

  it('changes when the next part of the day starts', async () => {
    at(8);
    await loadBackground();
    at(10);
    expect(isBackgroundDue()).toBe(false);
    expect(shouldReplaceOnOpen()).toBe(false);
    at(13);
    expect(isBackgroundDue()).toBe(true);
    expect(shouldReplaceOnOpen()).toBe(true);
  });
});

it('plays a video from a pack, straight from its address', async () => {
  resetStorage();

  updateLibrary({
    installed: [
      { id: 'v', name: 'V', type: 'photos', photos: [{ url: { default: 'https://a/1.mp4' } }] },
    ] as never,
  });

  expect(await loadBackground()).toMatchObject({ url: 'https://a/1.mp4', video: true });
});
