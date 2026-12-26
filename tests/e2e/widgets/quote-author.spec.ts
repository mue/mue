import { expect, test, type Locator, type Page } from '@playwright/test';

import { mockNetwork, openWith, ready, settled, stored } from '../helpers';

const long =
  'The only way to do great work is to love what you do, and if you have not found it yet then keep looking and do not settle for anything less than that';

const short = 'Look twice before you leap, and once more after that';

const settings = {
  ...ready,
  time: 'true',
  greeting: 'true',
  quote: 'true',
  quoteType: 'custom',
  customQuote: JSON.stringify([{ quote: long, author: 'Ada Lovelace' }]),
};

const quote = (page: Page) => page.locator('#widgets [data-widget="quote"]');
const author = (page: Page) => page.locator('#widgets [data-widget="quoteInfo"]');
const panel = (page: Page) => page.getByRole('complementary', { name: 'Edit layout' });

const rectOf = async (locator: Locator) => (await locator.boundingBox())!;

const near = (a: number, b: number, by = 1) => expect(Math.abs(a - b)).toBeLessThanOrEqual(by);

async function expectAt(locator: Locator, place: Awaited<ReturnType<typeof rectOf>>, by = 1) {
  const rect = await rectOf(locator);

  near(rect.x, place.x, by);
  near(rect.y, place.y, by);
}

async function drag(page: Page, name: string, x: number, y: number) {
  const box = await rectOf(page.getByRole('button', { name, exact: true }));
  const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };

  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + x, from.y + y, { steps: 8 });
  await page.mouse.up();
}

async function pullCorner(page: Page, widget: Locator, x: number, y: number) {
  const { x: left, y: top, width, height } = await rectOf(widget);

  await page.mouse.move(left + width, top + height);
  await page.mouse.down();
  await page.mouse.move(left + width + x, top + height + y, { steps: 8 });
  await page.mouse.up();
}

const itemOf = async (page: Page, id: string) => {
  const { items } = (await stored(page, 'settings:widgets')) as { items: { id: string }[] };

  return items.find((item) => item.id === id);
};

async function openPinned(page: Page, hash = '') {
  await mockNetwork(page);

  await page.addInitScript((text) => {
    if (sessionStorage.getItem('seeded')) {
      return;
    }

    const save = (key: string, value: object) => localStorage.setItem(key, JSON.stringify(value));
    const place = { position: null, width: null, height: null, settings: null };

    sessionStorage.setItem('seeded', 'true');
    save('settings:app', { offlineMode: true, theme: 'dark' });
    save('state:app', { showWelcome: false });

    save('settings:quote', {
      enabled: true,
      type: 'custom',
      custom: [{ quote: text, author: 'Ada Lovelace' }],
      authorDetails: true,
      authorImage: true,
      authorLink: true,
    });

    save('settings:widgets', {
      items: [
        { ...place, id: 'time', type: 'time' },
        {
          ...place,
          id: 'quote',
          type: 'quote',
          position: { anchor: 'bottom', x: 0, y: 40 },
        },
      ],
    });
  }, short);

  await page.goto(`/${hash}`);
  await expect(author(page)).toContainText('Ada Lovelace');
}

test('moves and resizes a quote and its author on their own', async ({ page }) => {
  await openWith(page, settings, '#/edit');
  await expect(author(page)).toContainText('Ada Lovelace');
  await settled(page.locator('#widgets'));

  const start = { quote: await rectOf(quote(page)), author: await rectOf(author(page)) };

  near(start.author.y, start.quote.y + start.quote.height + 20);
  near(start.author.x + start.author.width / 2, start.quote.x + start.quote.width / 2);

  await page.getByRole('button', { name: 'Quote author', exact: true }).click();
  await pullCorner(page, author(page), 90, 28);

  const grown = await rectOf(author(page));
  const text = await rectOf(quote(page));

  expect(grown.width).toBeGreaterThan(start.author.width * 1.3);
  near(grown.width / grown.height, start.author.width / start.author.height, 0.15);
  near(text.width, start.quote.width);
  near(text.height, start.quote.height);

  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await rectOf(author(page))).width).toBeLessThan(200);

  await page.getByRole('button', { name: 'Quote', exact: true }).click();
  await pullCorner(page, quote(page), -120, -30);

  const smaller = await rectOf(quote(page));

  expect(smaller.width).toBeLessThan(start.quote.width * 0.9);
  near(smaller.width / smaller.height, start.quote.width / start.quote.height, 0.6);
  near((await rectOf(author(page))).width, start.author.width);
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await rectOf(quote(page))).width).toBe(start.quote.width);
});

test('stays where it was after upgrading a pinned quote, then comes apart', async ({ page }) => {
  await openPinned(page, '#/edit');
  await settled(page.locator('#widgets'));

  const before = { quote: await rectOf(quote(page)), author: await rectOf(author(page)) };

  near(before.author.y + before.author.height, 720 - 40 - 10);
  near(before.quote.y + before.quote.height + 20, before.author.y);

  await drag(page, 'Quote author', -420, -160);
  await expect.poll(async () => (await rectOf(author(page))).x).toBeLessThan(before.author.x - 300);
  await expectAt(quote(page), before.quote);

  const moved = await rectOf(author(page));

  await drag(page, 'Quote', 60, -30);
  await expect.poll(async () => (await rectOf(quote(page))).x).toBeGreaterThan(before.quote.x + 30);
  await expectAt(author(page), moved);

  await page.keyboard.press('Control+z');
  await expectAt(quote(page), before.quote);
  await page.keyboard.press('Control+z');
  await expectAt(author(page), before.author);
  await expectAt(quote(page), before.quote);

  await expect
    .poll(async () => (await itemOf(page, 'quote')) ?? {})
    .toMatchObject({
      column: 'group-quote',
    });
});

test('comes and goes with its quote in one step, and shares its menu', async ({ page }) => {
  await openWith(page, settings);

  const authors = page.locator('#widgets .author');
  const quotes = page.locator('#widgets .quotediv');

  const choose = async (target: Locator, name: string) => {
    await target.click({ button: 'right', position: { x: 8, y: 8 } });
    await page.getByRole('menuitem', { name, exact: true }).click();
    await expect(page.getByRole('menu')).toHaveCount(0);
  };

  await expect(authors).toHaveCount(1);
  await choose(quotes, 'Duplicate');
  await expect(quotes).toHaveCount(2);
  await expect(authors).toHaveCount(2);

  await choose(quotes.last(), 'Undo');
  await expect(quotes).toHaveCount(1);
  await expect(authors).toHaveCount(1);

  await choose(authors, 'Favourite');
  await expect
    .poll(async () => (await stored(page, 'state:quote:favourite'))?.author)
    .toBe('Ada Lovelace');

  await choose(quotes, 'Delete');
  await expect(quotes).toHaveCount(0);
  await expect(authors).toHaveCount(0);

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(quotes).toHaveCount(1);
  await expect(authors).toHaveCount(1);

  await choose(authors, 'Delete');
  await expect(authors).toHaveCount(0);
  await expect(quotes).toHaveCount(1);
});

test('has its own settings, and asks which quote only when there are several', async ({ page }) => {
  await openWith(page, settings, '#/edit/quoteInfo');

  const picture = panel(page).getByRole('switch', { name: 'Show author image' });

  await expect(picture).toBeVisible();
  await expect(panel(page).getByRole('combobox', { name: 'Quote' })).toHaveCount(0);
  await picture.click();
  await expect(author(page).locator('.author-img')).toHaveCount(0);

  await page.locator('#widgets').evaluate(() => (location.hash = '#/edit/quote'));
  await panel(page).getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Duplicate' }).click();
  await page.evaluate(() => (location.hash = '#/edit/quoteInfo'));
  await expect(panel(page).getByRole('combobox', { name: 'Quote' })).toBeVisible();
});
