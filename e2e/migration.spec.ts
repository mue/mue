import { expect, test } from '@playwright/test';

import { mockNetwork } from './helpers';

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
    .poll(() => page.evaluate(() => localStorage.getItem('api_migration_completed')))
    .toBe('true');

  const state = await page.evaluate(() => ({
    backgroundType: localStorage.getItem('backgroundType'),
    quoteType: localStorage.getItem('quoteType'),
    enabled: JSON.parse(localStorage.getItem('enabledPacks') ?? '{}'),
    installed: JSON.parse(localStorage.getItem('installed') ?? '[]').map(
      (pack: { id: string }) => pack.id,
    ),
  }));

  expect(state.backgroundType).toBe('photo_pack');
  expect(state.quoteType).toBe('quote_pack');

  expect(state.enabled).toMatchObject({
    d58909e759ec: true,
    c0094361594f: false,
    '0c8a5bdebd13': true,
  });

  expect(state.installed).toEqual(expect.arrayContaining(Object.keys(packs)));
  await expect(page.locator('.greeting')).toContainText('Seven');
});
