import { readFileSync } from 'node:fs';

import { expect, type Page, test } from '@playwright/test';

import type { Hint } from '../../../src/features/background/api/first-paint/first-paint';
import { openWith, ready, stored } from '../helpers';

const picture = readFileSync('src/assets/icon.png');

const pack = {
  id: 'views',
  name: 'Views',
  type: 'photos',
  version: '1.0.0',
  sideload: true,
  photos: ['one', 'two', 'three'].map((name) => ({
    photographer: 'Ada',
    location: name,
    blur_hash: 'LEHV6nWB2yk8pyo0adR*.7kCMdnj',
    url: { default: `https://photos.example/${name}.png` },
  })),
};

const nextLook = async (page: Page) => ((await stored(page, 'paint:next')) as Hint | null)?.then;

const paintedFirst = (page: Page) => {
  return page.evaluate(
    () => getComputedStyle(document.documentElement, '::before').backgroundImage,
  );
};

test('a new tab starts with the blur of its photo, before anything has loaded', async ({
  page,
}) => {
  await page.route('https://photos.example/**', (route) => {
    return route.fulfill({
      body: picture,
      contentType: 'image/png',
      headers: { 'access-control-allow-origin': '*' },
    });
  });

  await page.route(/fonts\.googleapis\.com/, (route) => {
    return route.fulfill({ contentType: 'text/css', body: '' });
  });

  await openWith(page, { ...ready, offlineMode: 'false' });
  await expect.poll(() => stored(page, 'state:app')).toBeTruthy();

  await page.evaluate(
    (installed) => {
      localStorage.setItem('library:installed', JSON.stringify(installed));
      localStorage.setItem('state:background:prepared', 'null');
      localStorage.removeItem('paint:next');

      const app = JSON.parse(localStorage.getItem('settings:app')!);
      const widgetFont = { family: 'Open Sans', weight: '400', style: 'normal' };

      localStorage.setItem('settings:app', JSON.stringify({ ...app, widgetFont }));
    },
    [pack],
  );

  await page.reload();
  await expect.poll(async () => (await nextLook(page))?.url).toContain('photos.example');

  const { url, image } = (await nextLook(page))!;

  let start = () => {};
  const held = new Promise<void>((resolve) => (start = resolve));

  await page.route('**/assets/*.js', async (route) => {
    await held;
    await route.fallback();
  });

  await page.addInitScript(() => {
    const source = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')!;
    const loaded: string[] = [];

    Object.assign(window, { loaded });

    Object.defineProperty(HTMLImageElement.prototype, 'src', {
      ...source,
      set(value: string) {
        loaded.push(value);
        source.set!.call(this, value);
      },
    });
  });

  await page.reload({ waitUntil: 'commit' });
  await expect.poll(() => paintedFirst(page)).toContain(image);
  await expect(page.locator('link[data-font="Open Sans"]')).toHaveCount(1);

  start();
  await expect(page.locator('#backgroundImage')).toHaveCSS('background-image', `url("${url}")`);

  await expect.poll(async () => (await stored(page, 'state:background:current'))?.url).toBe(url);

  await expect.poll(() => paintedFirst(page)).toBe('none');

  const loaded = await page.evaluate(() => (window as unknown as { loaded: string[] }).loaded);

  expect(loaded.filter((source) => source === url)).toHaveLength(1);
  await expect(page.locator('link[data-font="Open Sans"]')).toHaveCount(1);
});
