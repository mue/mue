import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetStorage } from '@/lib/storage/persisted';

import { fetchFeed, pickHeadlines, storeFeed } from '@/features/news/api/feeds';
import { newsState, type Story } from '@/features/news/state';

const story = (name: string, time: number | null): Story => ({
  title: name,
  link: `https://news.test/${name}`,
  time,
  image: null,
});

beforeEach(() => resetStorage());
afterEach(() => vi.unstubAllGlobals());

describe('choosing headlines', () => {
  it('gives every source a place, newest first', () => {
    const busy = [9, 8, 7, 6].map((time) => story(`busy${time}`, time));

    const picked = pickHeadlines(
      [
        { source: 'Busy', stories: busy },
        { source: 'Quiet', stories: [story('quiet', 1)] },
      ],
      3,
    );

    expect(picked.map(({ title }) => title)).toEqual(['busy9', 'busy8', 'quiet']);
    expect(picked.at(-1)?.source).toBe('Quiet');
  });

  it('shows the same story once and copes with missing dates', () => {
    const shared = story('shared', null);
    const picked = pickHeadlines(
      [
        { source: 'A', stories: [shared] },
        { source: 'B', stories: [shared, story('dated', 5)] },
      ],
      5,
    );

    expect(picked.map(({ title }) => title)).toEqual(['dated', 'shared']);
  });
});

describe('fetching a feed', () => {
  it('drops links that are not web addresses', async () => {
    const stories = [
      { ...story('good', 1), image: 'data:image/png;base64,x' },
      { ...story('bad', 1), link: 'javascript:alert(1)' },
    ];

    vi.stubGlobal('fetch', async () => Response.json({ url: 'u', title: 'T', stories }));

    expect((await fetchFeed('https://news.test/feed')).stories).toEqual([story('good', 1)]);
  });

  it('says why a feed could not be read', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ error: 'not_a_feed' }, { status: 422 }));

    await expect(fetchFeed('https://news.test')).rejects.toMatchObject({ reason: 'not_a_feed' });
  });
});

it('keeps only recent feeds', () => {
  for (let index = 0; index < 25; index++) {
    storeFeed(`https://news.test/${index}`, []);
  }

  expect(Object.keys(newsState.getState().feeds)).toHaveLength(20);
});
