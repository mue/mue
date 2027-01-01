import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { loadBackground } from '@/features/background/api/shown/background-loader';
import { hasPrevious, showNext, showPrevious } from '@/features/background/api/shown/photo-steps';
import { backgroundState, shownBackground } from '@/features/background/state';
import { updateLibrary } from '@/features/marketplace/library';

vi.mock('@/features/stats/api/stats', () => ({ postEvent: vi.fn() }));

const pack = {
  id: 'p',
  name: 'Pack',
  type: 'photos',
  photos: Array.from({ length: 15 }, (_, index) => ({
    photographer: 'P',
    location: 'L',
    url: { default: `https://img.example/${index}` },
  })),
};

async function load() {
  const data = await loadBackground();

  shownBackground.setState({ data });
  return data?.url;
}

const back = () => showPrevious().then(load);
const forward = () => showNext().then(load);

beforeEach(() => {
  resetStorage();
  shownBackground.setState({ data: undefined });
  setSetting('background.type', 'photo_pack');
  updateLibrary({ installed: [pack] });
});

describe('going back and forward', () => {
  it('goes back through the photos, forward again, and then on to new ones', async () => {
    const first = await load();

    expect(hasPrevious()).toBe(false);

    const second = await load();
    const third = await load();

    expect(await back()).toBe(second);
    expect(await back()).toBe(first);
    expect(hasPrevious()).toBe(false);

    expect(await forward()).toBe(second);
    expect(await forward()).toBe(third);
    expect([first, second, third]).not.toContain(await forward());
    expect(await back()).toBe(third);
  });

  it('goes back twice when asked twice before anything loads', async () => {
    const first = await load();

    await load();
    await load();
    await showPrevious();

    expect(await back()).toBe(first);
  });

  it('remembers the last ten', async () => {
    for (let shown = 0; shown < 14; shown += 1) {
      await load();
    }

    expect(backgroundState.getState().history).toHaveLength(10);
  });

  it('skips a photo that was hidden, and forgets one that no longer loads', async () => {
    const first = await load();
    const second = await load();
    const third = await load();

    await load();
    setSetting('background.exclude', [third!]);
    await showPrevious();

    await expect(loadBackground(() => Promise.reject(new Error('Gone')))).rejects.toThrow('Gone');

    expect(backgroundState.getState().history.map(({ url }) => url)).not.toContain(second);
    expect(await back()).toBe(first);
  });

  it('leaves the photo ready for the next tab alone', async () => {
    await load();
    await load();

    const prepared = { type: 'photo_pack', source: 'photo_pack', url: 'x' };

    backgroundState.setState({ prepared });
    await back();
    expect(backgroundState.getState().prepared).toEqual(prepared);
  });

  it('brings back random colours', async () => {
    setSetting('background.type', 'random_colour');

    const first = await loadBackground();

    shownBackground.setState({ data: first });
    await load();
    await showPrevious();

    expect((await loadBackground())?.style).toBe(first?.style);
  });
});
