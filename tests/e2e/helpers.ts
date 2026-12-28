import { expect, type Locator, type Page } from '@playwright/test';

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

export const settled = async (locator: Locator) => {
  await locator.evaluate(async (root) => {
    const running = () => {
      return root.getAnimations({ subtree: true }).filter(({ playState, effect }) => {
        return playState === 'running' && effect?.getTiming().iterations !== Infinity;
      });
    };

    await new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });

    for (let animations = running(); animations.length > 0; animations = running()) {
      await Promise.allSettled(animations.map(({ finished }) => finished));
    }
  });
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

  await page.route('**/assets/tour-*.js', (route) => {
    return route.fulfill({
      contentType: 'text/javascript',
      body: 'export const Tour = () => null;',
    });
  });

  await page.goto(`/${hash}`);
}

type Item = { id: string; type: string; settings: Record<string, unknown> | null };

export async function reloadWithWidgets<T extends object>(
  page: Page,
  change: (items: Item[]) => T[],
) {
  const saved = async () => (await stored(page, 'settings:widgets'))?.items;

  await expect.poll(saved).toBeTruthy();

  const items = change(await saved());

  await page.addInitScript(
    ([widgets, token]) => {
      if (sessionStorage.getItem(token)) {
        return;
      }

      const current = JSON.parse(localStorage.getItem('settings:widgets')!);

      sessionStorage.setItem(token, 'true');
      localStorage.setItem('settings:widgets', JSON.stringify({ ...current, items: widgets }));
    },
    [items, crypto.randomUUID()] as const,
  );

  await page.reload();
}
