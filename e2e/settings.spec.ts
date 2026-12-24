import { readFile } from 'node:fs/promises';

import { expect, test } from '@playwright/test';

import { openWith, ready, stored } from './helpers';

test('exports settings as JSON', async ({ page }) => {
  await openWith(page, { ...ready, greetingName: 'Export Me' }, '#/settings/advanced');

  const download = page.waitForEvent('download');

  await page.getByRole('button', { name: 'Export' }).click();

  const file = await (await download).path();
  const { version, settings } = JSON.parse(await readFile(file, 'utf8'));

  expect(version).toBe(8);
  expect(settings.greeting.name).toBe('Export Me');
  expect(settings.app.theme).toBe('dark');
});

test('imports a 7.x settings file', async ({ page }) => {
  await openWith(page, { ...ready, greeting: 'true', theme: 'dark' }, '#/settings/advanced');
  await expect(page.locator('body')).toHaveClass(/\bdark\b/);

  await page.locator('#file-input').setInputFiles({
    name: 'mue-settings.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({ greetingName: 'Imported', theme: 'light', backgroundType: 'api' }),
    ),
  });

  await expect(page.locator('.greeting')).toContainText('Imported');
  await expect(page.locator('body')).not.toHaveClass(/\bdark\b/);
  await expect.poll(() => stored(page, 'settings:app')).toMatchObject({ theme: 'light' });
  await expect
    .poll(() => stored(page, 'settings:background'))
    .toMatchObject({ type: 'photo_pack' });
});

test('resets settings to their defaults without showing the welcome again', async ({ page }) => {
  await openWith(page, { ...ready, greetingName: 'Gone soon' }, '#/settings/advanced');
  await page.getByRole('button', { name: 'Reset' }).click();
  await page.getByRole('dialog').last().getByRole('button', { name: 'Reset' }).click();

  await expect
    .poll(async () => (await stored(page, 'settings:app').catch(() => null))?.theme)
    .toBe('auto');

  await expect
    .poll(() => stored(page, 'settings:greeting').catch(() => null))
    .toMatchObject({ name: '' });
  await expect(page.locator('.greeting')).toBeVisible();
  await expect(page.getByLabel('Your name')).toHaveCount(0);
});

test('picks a birthday with the keyboard', async ({ page }) => {
  await openWith(
    page,
    { ...ready, birthdayenabled: 'true', birthday: new Date(2000, 4, 17).toString() },
    '#/settings/greeting/events',
  );

  await page.getByRole('button', { name: '17/05/2000' }).press('Enter');
  await expect(page.getByRole('grid').locator('th').first()).toHaveText('Mon');
  await expect(page.getByRole('button', { name: 'Wednesday, 17 May 2000' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: '25/05/2000' })).toBeVisible();
});

test('offers a reset only for settings that have changed', async ({ page }) => {
  await openWith(page, ready, '#/settings/widgets/time');

  const zoom = page.getByRole('slider', { name: 'Widget zoom' });
  const reset = page.getByRole('button', { name: 'Reset' });

  await expect(zoom).toHaveValue('100');
  await expect(reset).toHaveCount(0);
  await zoom.press('ArrowRight');
  await expect(zoom).toHaveValue('101');
  await reset.click();
  await expect(zoom).toHaveValue('100');
  await expect(reset).toHaveCount(0);
});

test('applies the theme and text shadow straight away', async ({ page }) => {
  await openWith(page, ready, '#/settings/appearance');
  await page.getByRole('radio', { name: 'Light' }).check();
  await expect(page.locator('body')).not.toHaveClass(/\bdark\b/);
  await page
    .getByRole('radiogroup', { name: 'Text shadow' })
    .getByRole('radio', { name: 'Legacy' })
    .check();
  await expect(page.locator('#center')).toHaveClass(/\btextBorder\b/);
});

test('opens links to sections that have moved', async ({ page }) => {
  await openWith(page, ready, '#/settings/language');
  await expect(page.getByRole('heading', { name: 'Language', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Navigate back' }).click();
  await expect(page).toHaveURL(/#\/settings\/general$/);
  await expect(page.getByRole('heading', { name: 'General', exact: true })).toBeVisible();
});

test('follows a link to a page inside another section', async ({ page }) => {
  await openWith(page, ready, '#/settings/appearance');
  await expect(page.getByRole('heading', { name: 'Appearance' })).toBeVisible();
  await page.evaluate(() => (location.hash = '#/settings/widgets/time'));
  await expect(page.getByRole('heading', { name: 'Time', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/#\/settings\/widgets\/time$/);
});

test('puts focus back on the button that opened a dialog', async ({ page }) => {
  await openWith(page, ready, '#/settings/advanced');

  const reset = page.getByRole('button', { name: 'Reset' });

  await reset.click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(reset).toBeFocused();
});

test('shows activity in stats and leaves room below the last section', async ({ page }) => {
  await openWith(page, { ...ready, stats: 'true' }, '#/settings/stats');
  await expect(page.getByRole('figure', { name: 'Tabs opened over time' })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Open 10 tabs' })).toBeVisible();

  const content = page.locator('.modalTabContent');

  await content.evaluate((element) => element.scrollTo(0, element.scrollHeight));

  const edge = (await content.boundingBox())!;
  const last = (await content.getByRole('listitem').last().boundingBox())!;

  expect(edge.y + edge.height - (last.y + last.height)).toBeGreaterThanOrEqual(32);
});

test('opens stats with the real numbers from the first frame', async ({ page }) => {
  await openWith(page, { ...ready, stats: 'true' });

  const logged = () => {
    return page.evaluate(async () => {
      const databases = await indexedDB.databases();

      return databases.some(({ name }) => name === 'MueStats');
    });
  };

  await expect.poll(logged).toBe(true);

  await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('MueStats');

        request.onerror = reject;

        request.onsuccess = () => {
          const change = request.result.transaction('events', 'readwrite');
          const month = 30 * 24 * 60 * 60 * 1000;

          for (let index = 0; index < 600; index++) {
            const timestamp = Date.now() - (index % 2) * 2 * month;

            change.objectStore('events').add({ type: 'tab-load', name: 'new-tab', timestamp });
          }

          change.oncomplete = () => {
            request.result.close();
            resolve(null);
          };
        };
      }),
  );

  await page.addInitScript(() => {
    const getAll = IDBIndex.prototype.getAll;

    IDBIndex.prototype.getAll = function (...args) {
      const request = getAll.apply(this, args);
      const listen = request.addEventListener.bind(request);

      request.addEventListener = (type: string, listener: (event: Event) => void) => {
        listen(type, (event) => setTimeout(() => listener(event), 200));
      };

      return request;
    };

    const seen: string[] = [];

    const sample = () => {
      const activity = document.querySelector('.modalTabContent section');
      const text = activity?.querySelector('div:has(> figure), div:has(> .grid)')?.textContent;

      if (text && text !== seen.at(-1)) {
        seen.push(text);
      }

      requestAnimationFrame(sample);
    };

    Object.assign(window, { seen });
    sample();
  });

  const frames = () => page.evaluate(() => (window as unknown as { seen: string[] }).seen);

  await page.goto('about:blank');
  await page.goto('/#/settings/stats');
  await expect(page.getByRole('figure', { name: 'Tabs opened over time' })).toBeVisible();
  await page.waitForTimeout(500);

  const week = expect.stringMatching(/^30\dTabs opened/);
  const year = expect.stringMatching(/^60\dTabs opened/);

  expect(await frames()).toEqual([week]);

  await page.getByText('Year', { exact: true }).click();
  await expect(page.getByText(/^60\d$/)).toBeVisible();
  await page.waitForTimeout(500);

  expect(await frames()).toEqual([week, year]);
});

for (const [tag, message] of [
  ['v0.0.1', "You're up to date"],
  ['v99.0.0', 'Update available: v99.0.0'],
  [null, "Couldn't check for updates"],
] as const) {
  test(`says "${message}" without moving the about page`, async ({ page }) => {
    let answer = () => {};

    const waiting = new Promise<void>((resolve) => (answer = resolve));

    await openWith(page, { ...ready, offlineMode: 'false' });

    await page.route('https://api.github.com/**/releases/latest', async (route) => {
      await waiting;
      await route.fulfill(tag ? { json: { tag_name: tag } } : { status: 500, body: '' });
    });

    await page.evaluate(() => (location.hash = '#/settings/about'));

    const status = page.locator('.modalTabContent').getByRole('status');
    const changelog = page.getByRole('button', { name: 'Changelog' });

    await expect(page.getByText('Checking for updates')).toBeVisible();
    await expect(status).toBeEmpty();
    await page.waitForTimeout(500);

    const before = await changelog.boundingBox();

    answer();
    await expect(status).toContainText(message);
    await expect(page.getByText('Checking for updates')).toHaveCount(0);
    expect(await changelog.boundingBox()).toEqual(before);
  });
}

test('keeps the background until the next tab after installing a pack', async ({ page }) => {
  const pack = (id: string, name: string, location: string) => ({
    id,
    name,
    type: 'photos',
    author: 'Someone',
    photos: [{ photographer: 'P', location, url: { default: `https://img.test/${id}.jpg` } }],
  });

  const taj = pack('taj', 'Taj Mahal', 'Agra');

  await page.route('https://img.test/**', (route) => {
    return route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8"/></svg>',
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  });

  await openWith(page, {
    ...ready,
    offlineMode: 'false',
    backgroundType: 'photo_pack',
    backgroundFrequency: 'day',
    installed: JSON.stringify([pack('harbour', 'Harbours', 'Whitby')]),
  });

  await page.route('**/marketplace/item/taj', (route) => route.fulfill({ json: { data: taj } }));

  await page.route('**/marketplace/trending?**', (route) =>
    route.fulfill({ json: { data: [taj, pack('fjord', 'Fjords', 'Bergen')] } }),
  );

  const credit = page.locator('.photoInformationHolder');
  const message = page.getByText("You'll see it the next time you open a tab");

  await expect(credit).toContainText('Whitby');
  await page.evaluate(() => (location.hash = '#/settings/background/source'));
  await page.getByRole('button', { name: 'Add: Taj Mahal' }).click();
  await expect(message).toBeVisible();
  await expect(credit).toContainText('Whitby');

  await page.evaluate(() => (location.hash = ''));
  await page.reload();
  await expect(credit).toContainText('Agra');
});

test('picks a font from the searchable list', async ({ page }) => {
  await openWith(page, ready, '#/settings/appearance');

  const content = page.locator('.modalTabContent');

  await content.getByText('Lexend Deca', { exact: true }).first().click();
  await page.getByRole('option', { name: 'Roboto', exact: true }).click();

  await expect(page.getByRole('option')).toHaveCount(0);
  await expect(content.getByText('Roboto', { exact: true })).toBeVisible();
});

test('brings back an image that was removed', async ({ page }) => {
  await openWith(page, { ...ready, backgroundType: 'custom' }, '#/settings/background/source');

  const remove = page.getByRole('button', { name: 'Remove image' });

  await page.locator('input[type="file"][multiple]').setInputFiles({
    name: 'dot.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64',
    ),
  });

  await expect(remove).toHaveCount(1);
  await remove.click();
  await expect(remove).toHaveCount(0);

  await page
    .getByRole('listitem')
    .filter({ hasText: '1 image removed' })
    .getByRole('button', { name: 'Undo' })
    .click();

  await expect(remove).toHaveCount(1);
});
