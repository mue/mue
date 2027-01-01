import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import type { Hint } from '@/features/background/api/first-paint/first-paint';
import { readyNextTab } from '@/features/background/api/first-paint/next-tab';
import { loadBackground } from '@/features/background/api/shown/background-loader';
import { backgroundState } from '@/features/background/state';
import { updateLibrary } from '@/features/marketplace/library';

vi.mock('@/features/stats/api/stats', () => ({ postEvent: vi.fn() }));

const photos = (names: string[]) => {
  return {
    id: 'p',
    name: 'Pack',
    type: 'photos',
    photos: names.map((name) => ({
      photographer: 'P',
      location: 'L',
      colour: `#${name}`,
      url: { default: `https://img.example/${name}` },
    })),
  };
};

const hint = () => JSON.parse(localStorage.getItem('paint:next')!) as Hint;

beforeEach(() => {
  localStorage.clear();
  resetStorage();
  setSetting('background.type', 'photo_pack');
  setSetting('background.frequency', 'refresh');
});

describe('readyNextTab', () => {
  it('says which photo comes next, and the next tab shows that one', async () => {
    updateLibrary({ installed: [photos(['111111', '222222', '333333'])] });

    for (let tab = 0; tab < 6; tab += 1) {
      await readyNextTab();

      const { until, then } = hint();
      const shown = await loadBackground();

      expect(until).toBe(0);
      expect(then.url).toBe(shown?.url);
      expect(then.paint).toBe(shown?.photoInfo?.colour);
      expect(backgroundState.getState().prepared).toBeNull();
    }
  });

  it('keeps its choice until the photo is gone', async () => {
    updateLibrary({ installed: [photos(['111111', '222222'])] });
    await readyNextTab();

    const first = hint().then.url;

    await readyNextTab();
    expect(hint().then.url).toBe(first);

    updateLibrary({ installed: [photos(['333333'])] });
    await readyNextTab();
    expect(hint().then.url).toBe('https://img.example/333333');
  });

  it('shows the photo on the page again until it is time for another', async () => {
    setSetting('background.frequency', 'hour');
    updateLibrary({ installed: [photos(['111111', '222222'])] });

    const shown = await loadBackground();

    await readyNextTab();

    expect(hint().now.url).toBe(shown?.url);
    expect(hint().then.url).not.toBe(shown?.url);
    expect(hint().until).toBeGreaterThan(Date.now());
  });

  it('knows the next random colour', async () => {
    setSetting('background.type', 'random_colour');
    await readyNextTab();

    const { paint } = hint().then;

    expect((await loadBackground())?.style).toBe(`background:${paint};`);
  });
});
