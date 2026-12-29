import { expect, test } from '@playwright/test';

import { mockNetwork, stored } from '../helpers';

const packs: Record<string, object> = {
  d58909e759ec: {
    id: 'd58909e759ec',
    name: 'Mue',
    type: 'photos',
    api_enabled: true,
    api_provider: 'mue',
    api_endpoint: 'https://api.muetab.com/v2/images/random',
    photos: [],
  },
  c0094361594f: {
    id: 'c0094361594f',
    name: 'Unsplash',
    type: 'photos',
    api_enabled: true,
    api_provider: 'unsplash',
    requires_api_key: true,
    photos: [],
  },
  '0c8a5bdebd13': {
    id: '0c8a5bdebd13',
    name: 'Quotes',
    type: 'quotes',
    quotes: [{ quote: 'Packed quote', author: 'Someone' }],
  },
};

const legacy = {
  firstRun: 'true',
  stats: 'false',
  showWelcome: 'false',
  language: 'en_GB',
  backgroundType: 'api',
  backgroundAPI: 'mue',
  quoteType: 'api',
  apiQuality: 'high',
  greetingName: 'Seven',
  greeting: 'true',
  time: 'true',
  quote: 'true',
  order: JSON.stringify(['greeting', 'time', 'quote']),
};

test('moves a 7.x API user onto photo and quote packs and keeps their settings', async ({
  page,
}) => {
  await mockNetwork(page);

  await page.route('**/images.unsplash.com/**', (route) => {
    return route.fulfill({ path: 'src/assets/icon.png' });
  });

  await page.route('**/marketplace/item/*', (route) => {
    const id = route.request().url().split('/').pop() ?? '';

    return route.fulfill({ json: packs[id] ? { data: packs[id] } : {} });
  });

  await page.addInitScript((seed) => {
    if (sessionStorage.getItem('seeded')) {
      return;
    }

    sessionStorage.setItem('seeded', 'true');
    localStorage.clear();

    for (const [key, value] of Object.entries(seed)) {
      localStorage.setItem(key, value);
    }
  }, legacy);

  await page.goto('/');

  await expect
    .poll(async () => (await stored(page, 'state:app'))?.defaultPacksPending, { timeout: 15_000 })
    .toBe(false);

  await expect
    .poll(async () => (await stored(page, 'state:background:current'))?.url)
    .toContain('images.unsplash.com');

  expect(await stored(page, 'settings:background')).toMatchObject({ type: 'photo_pack' });
  expect(await stored(page, 'settings:quote')).toMatchObject({ type: 'quote_pack' });

  expect(await stored(page, 'library:enabled')).toMatchObject({
    d58909e759ec: true,
    c0094361594f: false,
    '0c8a5bdebd13': true,
  });

  const installed = (await stored(page, 'library:installed')) as { id: string }[];

  expect(installed.map(({ id }) => id)).toEqual(expect.arrayContaining(Object.keys(packs)));
  expect(await page.evaluate(() => localStorage.getItem('greetingName'))).toBeNull();
  await expect(page.locator('.greeting')).toContainText('Seven');
});
