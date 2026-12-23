import type { Page } from '@playwright/test';

import background from './fixtures/background.json' with { type: 'json' };

export const ready = {
  firstRun: 'true',
  stats: 'false',
  showWelcome: 'false',
  language: 'en_GB',
  theme: 'dark',
  offlineMode: 'true',
};

export async function mockNetwork(page: Page) {
  await page.route('**/api.muetab.com/**', (route) => {
    const url = route.request().url();

    if (url.includes('/images/')) {
      return route.fulfill({ json: background });
    }

    return route.fulfill({ status: 404, json: {} });
  });

  await page.route(
    /images\.unsplash\.com|wikidata\.org|wikimedia\.org|openfreemap|nominatim|cartocdn/,
    (route) => route.fulfill({ status: 404, body: '' }),
  );
}

export const stored = (page: Page, key: string) => {
  return page.evaluate((name) => JSON.parse(localStorage.getItem(name) ?? 'null'), key);
};

export async function openWith(page: Page, settings: Record<string, string>, hash = '') {
  await mockNetwork(page);

  await page.addInitScript((seed) => {
    if (sessionStorage.getItem('seeded')) {
      return;
    }

    sessionStorage.setItem('seeded', 'true');
    localStorage.clear();

    for (const [key, value] of Object.entries(seed)) {
      localStorage.setItem(key, value);
    }
  }, settings);

  await page.goto(`/${hash}`);
}
