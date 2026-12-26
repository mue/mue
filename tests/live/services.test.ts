import { expect, it } from 'vitest';

import {
  API_URL,
  CHANGELOG_URL,
  EMBED_CHECK_URL,
  MARKETPLACE_DATA_URL,
  MARKETPLACE_URL,
  LINKS,
  VERSIONS_URL,
} from '@/config/constants';
import defaultPacks from '@/config/default-packs.json';
import { fetchJSON } from '@/lib/query';

import { fetchMarketplaceItem } from '@/features/marketplace/api/item';
import type { NewestWidget } from '@/features/marketplace/hooks/use-newest-widgets';
import { fetchFeed } from '@/features/news/api/feeds';
import { NEWS_SOURCES } from '@/features/news/sources';
import { fetchForecast, fetchWeather } from '@/features/weather/api/weather';

const LONDON = { name: 'London' };
const EXTENSION = 'chrome-extension://bngmbednanpcfochchhgbkookpiaiaid';

it.each([
  `${API_URL}/images/categories`,
  `${API_URL}/images/random?quality=high`,
  VERSIONS_URL,
  `${MARKETPLACE_DATA_URL}/shelf/widgets.json`,
])('lets the extension read %s', async (url) => {
  const { headers, ok } = await fetch(url, { headers: { Origin: EXTENSION } });

  expect(ok).toBe(true);
  expect(['*', EXTENSION]).toContain(headers.get('access-control-allow-origin'));
});

it('gives a photo that loads', async () => {
  const photo = await fetchJSON<{ file: string; photographer: string; id: string }>(
    `${API_URL}/images/random?quality=high`,
  );

  expect(photo).toMatchObject({ photographer: expect.any(String), id: expect.any(String) });

  const { ok, headers } = await fetch(photo.file, { method: 'HEAD' });

  expect(ok).toBe(true);
  expect(headers.get('content-type')).toMatch(/^image\//);
});

it.each([...defaultPacks.photos, ...defaultPacks.quotes].map(({ id }) => id))(
  'has the pack %s that new installs need',
  async (id) => {
    expect(await fetchMarketplaceItem(id)).toMatchObject({ id, name: expect.any(String) });
  },
);

it.each(['photo_packs', 'quote_packs'])('suggests %s', async (category) => {
  const { data } = await fetchJSON<{ data: object[] }>(
    `${API_URL}/marketplace/trending?limit=5&category=${category}`,
  );

  expect(data.length).toBeGreaterThan(0);
});

it('lists widgets and when each item last changed', async () => {
  const newest = await fetchJSON<NewestWidget[]>(`${MARKETPLACE_DATA_URL}/shelf/widgets.json`);
  const versions = await fetchJSON<Record<string, string>>(VERSIONS_URL);

  expect(newest.filter(({ item }) => item?.id && item.name).length).toBeGreaterThan(0);
  expect(Object.values(versions).length).toBeGreaterThan(0);
  expect(Object.values(versions).filter((date) => Number.isNaN(Date.parse(date)))).toEqual([]);
});

it('knows the weather, the forecast and where places are', async () => {
  const weather = await fetchWeather(LONDON, 'en-GB');

  expect(weather).toMatchObject({ status: 'ok', data: { temp: expect.any(Number) } });
  expect((await fetchForecast(LONDON, 'en-GB')).length).toBeGreaterThan(0);

  const [place] = await fetchJSON<object[]>(`${API_URL}/geocode?q=London`);

  expect(place).toMatchObject({ name: 'London', lat: expect.any(Number) });
});

it('reads at least one of the suggested news feeds', async () => {
  const feeds = await Promise.allSettled(NEWS_SOURCES.map(({ url }) => fetchFeed(url)));

  const stories = feeds.flatMap((feed) => {
    return feed.status === 'fulfilled' ? feed.value.stories : [];
  });

  expect(stories.length).toBeGreaterThan(0);
});

it('says whether a site can be embedded', async () => {
  const answer = await fetchJSON(EMBED_CHECK_URL, { method: 'POST', body: 'https://github.com/' });

  expect(answer).toEqual({ refused: true });
});

it.each([MARKETPLACE_URL, CHANGELOG_URL, LINKS.privacy, 'https://muetab.com/uninstall'])(
  'still has the page %s',
  async (url) => {
    expect((await fetch(url)).status).toBe(200);
  },
);
