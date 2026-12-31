import { expect, test, type Page } from '@playwright/test';

import { openWith, ready, reloadWithWidgets, stored } from '../helpers';

const showWidget = async (page: Page, type: string, settings = {}) => {
  await expect.poll(() => stored(page, 'state:app')).toBeTruthy();

  await page.evaluate(
    ([key, changes]) => {
      const current = JSON.parse(localStorage.getItem(key) ?? '{}');

      localStorage.setItem(key, JSON.stringify({ ...current, ...changes, enabled: true }));
    },
    [`settings:${type}`, settings] as const,
  );

  await page.reload();
};

const goTo = (page: Page, path: string) => {
  return page.evaluate((hash) => (location.hash = hash), `#${path}`);
};

const pickRadio = (page: Page, name: string) => {
  return page.locator('#modal').getByRole('radio', { name, exact: true }).check();
};

test('writes the date in every style', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 5, 12));
  await openWith(page, { ...ready, date: 'true' });
  await showWidget(page, 'date');

  const date = page.locator('#widgets .date');

  await expect(date).toContainText('December 2026');
  await goTo(page, '/settings/widgets/date');

  await pickRadio(page, 'Short');
  await page.getByRole('combobox', { name: 'Short separator' }).click();
  await page.getByRole('option', { name: 'Slashes' }).click();
  await expect(date).toContainText(/0?5\/12\/2026/);

  await page.getByRole('combobox', { name: 'Week number' }).click();
  await page.getByRole('option', { name: /Monday/ }).click();
  await expect(date).toContainText('Week 49');

  await pickRadio(page, 'Custom');
  await page.getByRole('textbox', { name: 'Pattern' }).fill('{weekday}, week {week}');
  await expect(date).toContainText('Saturday, week 49');
});

test('runs the pomodoro timer through reloads and into the break', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 5, 12) });
  await openWith(page, ready);
  await showWidget(page, 'pomodoro');

  const card = page.locator('#widgets .pomodoro');
  const timer = card.getByRole('timer');

  await expect(timer).toHaveText('25:00');
  await card.getByRole('button', { name: 'Start', exact: true }).click();
  await page.clock.runFor('01:00');
  await expect(timer).toHaveText(/^2[34]:\d\d$/);

  await page.reload();
  await expect(card.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.clock.runFor('25:00');
  await expect(card).toContainText('Short break');
  await expect(card.getByRole('img', { name: '1 of 4 focus sessions done' })).toBeVisible();
  await expect(timer).toHaveText('5:00');
});

test('counts up after the day or hides the countdown', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 5, 12));
  await openWith(page, ready);
  await showWidget(page, 'countdown', { date: '2026-12-01' });

  const card = page.locator('#widgets .countdown');

  await expect(card.getByRole('definition').first()).toHaveText('4');
  await goTo(page, '/settings/widgets/countdown');
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Launch');
  await expect(card).toContainText('Launch');

  await pickRadio(page, 'Hide');
  await expect(card).toHaveCount(0);
});

test('chooses the time of a countdown from two lists', async ({ page }) => {
  await openWith(page, ready);
  await showWidget(page, 'countdown', { date: '2030-12-01' });
  await goTo(page, '/settings/widgets/countdown');

  const time = page.getByRole('button', { name: /^Time:/ });

  await time.click();

  const minutes = page.getByRole('radiogroup', { name: 'Minute' });

  await page.getByRole('radiogroup', { name: 'Hour' }).getByRole('radio', { name: '14' }).check();
  await minutes.getByRole('radio', { name: '38' }).check();
  await page.keyboard.press('ArrowDown');
  await expect(minutes.getByRole('radio', { name: '39' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(time).toHaveText('14:39');

  await page.keyboard.press('Escape');
  await expect(minutes).toHaveCount(0);
  await expect(time).toBeFocused();
});

test('opens a page from the value and the arrow of its row', async ({ page }) => {
  await openWith(page, ready);
  await page.goto('/#/edit/time');

  const panel = page.getByRole('complementary');
  const row = panel.locator('[data-row]').filter({ hasText: 'Position' });
  const place = row.locator('[data-control]');

  for (const part of [place, row.locator('.lucide-chevron-right')]) {
    const { x, y, width, height } = (await part.boundingBox())!;

    await page.mouse.click(x + width / 2, y + height / 2);
    await expect(row).toHaveCount(0);
    await panel.getByRole('button', { name: 'Back' }).click();
    await expect(row).toBeVisible();
  }
});

test('describes a group and places its widgets side by side', async ({ page }) => {
  await openWith(page, { ...ready, date: 'true' });

  await reloadWithWidgets(page, (items) => [
    ...items.map((item) => {
      return item.id === 'time' || item.id === 'greeting' ? { ...item, column: 'group-1' } : item;
    }),
    {
      id: 'group-1',
      type: 'group',
      position: { anchor: 'center', x: 0, y: 0 },
      width: null,
      height: null,
      settings: {},
    },
  ]);

  const top = async (id: string) => {
    return (await page.locator(`#widgets [data-widget="${id}"]`).boundingBox())!.y;
  };

  await expect(page.locator('#widgets .widget-group .clock')).toBeVisible();

  const apart = Math.abs((await top('time')) - (await top('greeting')));

  await goTo(page, '/settings/widgets/group-1');
  await page.getByRole('textbox', { name: 'Description', exact: true }).fill('Morning');
  await expect(page.locator('#widgets .widget-group-description')).toHaveText('Morning');

  await pickRadio(page, 'Across');

  await expect
    .poll(async () => Math.abs((await top('time')) - (await top('greeting'))))
    .toBeLessThan(apart);
});

test('shows photo information as a card, as text or not at all', async ({ page }) => {
  const pack = {
    id: 'towns',
    name: 'Towns',
    type: 'photos',
    photos: [
      { photographer: 'Ada', location: 'Whitby', url: { default: 'https://img.test/a.svg' } },
    ],
  };

  await page.route('https://img.test/**', (route) => {
    return route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>',
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  });

  await openWith(page, {
    ...ready,
    offlineMode: 'false',
    backgroundType: 'photo_pack',
    installed: JSON.stringify([pack]),
  });

  const photo = page.locator('[data-control="photo"]');

  await expect(photo).toContainText('Whitby');
  await expect(photo.locator('[data-part="card"]')).toBeVisible();
  await goTo(page, '/settings/background/photo');

  await pickRadio(page, 'Text');
  await expect(photo).toContainText('Ada');
  await expect(photo.locator('[data-part="card"]')).toHaveCount(0);

  await page.getByRole('switch', { name: 'Show photo information' }).click();
  await expect(photo).toHaveCount(0);
});

const openLake = async (page: Page) => {
  const pack = {
    id: 'lakes',
    name: 'Lakes',
    type: 'photos',
    photos: [
      {
        photographer: 'Adam Jang',
        location: 'Loch Lomond',
        latitude: 56.2466465,
        longitude: -4.7208886,
        url: { default: 'https://images.unsplash.com/photo-1472214103451-9374bd1c798e' },
      },
    ],
  };

  await openWith(page, {
    ...ready,
    offlineMode: 'false',
    backgroundType: 'photo_pack',
    installed: JSON.stringify([pack]),
  });

  await page.route('https://images.unsplash.com/**', (route) => {
    return route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>',
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  });
};

test('draws the map of a photo from its tiles', async ({ page }) => {
  await openLake(page);

  await page.route('https://tiles.openfreemap.org/**', (route) => {
    const headers = { 'Access-Control-Allow-Origin': '*' };

    return route.request().url().endsWith('.pbf')
      ? route.fulfill({ body: Buffer.alloc(0), headers })
      : route.fulfill({
          json: { tiles: ['https://tiles.openfreemap.org/{z}/{x}/{y}.pbf'] },
          headers,
        });
  });

  await page.reload();
  const photo = page.locator('[data-control="photo"]');

  await photo.locator('[data-part="card"]').hover();
  await expect(photo.locator('[data-loaded] canvas')).toBeVisible();
});

test('leaves the map of a photo empty when its tiles cannot be fetched', async ({ page }) => {
  await openLake(page);
  await page.reload();
  const photo = page.locator('[data-control="photo"]');

  const refused = page.waitForResponse('https://tiles.openfreemap.org/planet');

  await photo.locator('[data-part="card"]').hover();
  await refused;
  await expect(photo.getByRole('link', { name: 'Location' }).first()).toBeVisible();
  await expect(photo.locator('[data-loaded]')).toHaveCount(0);
  await expect(page.locator('.criticalError')).toHaveCount(0);
});

test('shares a quote with its author in every link', async ({ page }) => {
  await openWith(page, {
    ...ready,
    quote: 'true',
    quoteType: 'custom',
    customQuote: JSON.stringify([{ quote: 'Be kind & curious', author: 'Ada' }]),
  });

  await page.locator('#widgets .quote').click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Share', exact: true }).click();

  const dialog = page.getByRole('dialog');

  await expect(dialog).toContainText('Be kind & curious');

  for (const name of ['X', 'Facebook', 'Email', 'WeChat', 'Tencent QQ']) {
    const href = (await dialog.getByRole('link', { name, exact: true }).getAttribute('href'))!;

    expect(decodeURIComponent(new URL(href).search)).toContain('Be kind & curious');
    expect(href).toContain('Ada');
  }
});

test('lists quote packs as rows in the editor panel', async ({ page }) => {
  const pack = {
    name: 'Test quotes',
    type: 'quotes',
    quotes: [{ quote: 'Carry on.', author: 'Nobody' }],
  };

  await openWith(page, { ...ready, quote: 'true', installed: JSON.stringify([pack]) });
  await goTo(page, '/edit/quote');
  await page.getByRole('button', { name: /Your quote packs/ }).click();

  await expect(page.getByRole('switch', { name: 'Test quotes' })).toBeChecked();
  await expect(page.getByPlaceholder('Search packs')).toHaveCount(0);

  await page.getByRole('button', { name: 'More: Test quotes' }).click();
  await expect(page.getByRole('menuitem', { name: 'Remove' })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Discover more' }).click();
  await expect(page).toHaveURL(/#\/discover\/quote_packs/);
});

test('opens the photo packs from the photo information in the editor', async ({ page }) => {
  await openWith(page, ready);
  await goTo(page, '/edit/photo');
  await page.getByRole('button', { name: /Your photo packs/ }).click();

  await expect(page.getByRole('heading', { name: 'Your photo packs' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Discover more' })).toBeVisible();
  await expect(page.getByPlaceholder('Search packs')).toHaveCount(0);

  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('button', { name: /Your photo packs/ })).toBeVisible();
});
