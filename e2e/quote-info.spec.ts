import { expect, test, type Page } from '@playwright/test';

import { openWith, ready, stored } from './helpers';

const pack = {
  id: 'wise',
  name: 'Wise words',
  type: 'quotes',
  quotes: [{ quote: 'Look twice', author: 'Ada Lovelace' }],
};

const entity = {
  claims: { P106: [{ mainsnak: { datavalue: { value: { id: 'Q2' } } } }] },
  sitelinks: { enwiki: { url: 'https://en.wikipedia.org/wiki/Ada_Lovelace' } },
  descriptions: { en: { value: 'English mathematician' } },
};

const openQuote = async (page: Page, items?: object[], settings?: Record<string, string>) => {
  let answer = () => {};

  const answered = new Promise<void>((resolve) => {
    answer = resolve;
  });

  await openWith(page, {
    ...ready,
    offlineMode: 'false',
    quote: 'true',
    installed: JSON.stringify([pack]),
    ...settings,
  });

  await page.route(/www\.wikidata\.org/, async (route) => {
    const url = route.request().url();

    await answered;

    if (url.includes('wbsearchentities')) {
      return route.fulfill({ json: { search: [{ id: 'Q1' }] } });
    }

    return route.fulfill({
      json: {
        entities: url.includes('Q2')
          ? { Q2: { labels: { en: { value: 'mathematician' } } } }
          : { Q1: entity },
      },
    });
  });

  await page.evaluate((widgets) => {
    localStorage.removeItem('cache:wikidata');

    if (widgets) {
      const saved = JSON.parse(localStorage.getItem('settings:widgets')!);

      localStorage.setItem('settings:widgets', JSON.stringify({ ...saved, items: widgets }));
    }
  }, items);

  await page.reload();

  return answer;
};

const author = (page: Page) => page.getByRole('button', { name: /Ada Lovelace/ });
const info = (page: Page) => page.getByRole('dialog', { name: 'Quote information' });

const settled = async (page: Page) => {
  await info(page).evaluate((element) =>
    Promise.all(
      element.getAnimations({ subtree: true }).map(({ playState, finished, effect }) => {
        return playState === 'running' && effect?.getTiming().iterations !== Infinity
          ? finished
          : null;
      }),
    ),
  );
};

test('keeps the size of quote information while the author loads', async ({ page }) => {
  const answer = await openQuote(page);

  await author(page).click();
  await settled(page);

  const before = (await info(page).boundingBox())!;

  await expect(info(page)).toHaveAttribute('aria-busy', 'true');
  answer();
  await expect(info(page).getByText('English mathematician')).toBeVisible();

  await expect(info(page).getByRole('link', { name: 'View article' })).toHaveAttribute(
    'href',
    'https://en.wikipedia.org/wiki/Ada_Lovelace',
  );

  await settled(page);

  const after = (await info(page).boundingBox())!;

  expect(Math.abs(after.height - before.height)).toBeLessThanOrEqual(1);
  expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(1);
});

test('works from the keyboard and never covers the quote', async ({ page }) => {
  (await openQuote(page))();

  await author(page).focus();
  await page.keyboard.press('Enter');
  await expect(info(page)).toBeVisible();
  await settled(page);

  const box = (await info(page).boundingBox())!;
  const quote = (await page.locator('.quote').boundingBox())!;

  expect(box.y >= quote.y + quote.height || box.y + box.height <= quote.y).toBe(true);

  await info(page).getByRole('button', { name: 'Favourite', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(info(page).getByRole('button', { name: 'Unfavourite' })).toBeVisible();
  expect((await stored(page, 'state:quote:favourite')).author).toBe('Ada Lovelace');

  await page.keyboard.press('Escape');
  await expect(info(page)).toHaveCount(0);
  await expect(author(page)).toBeFocused();
});

for (const [anchor, x, y] of [
  ['top-left', 0, 0],
  ['top-right', 0, 0],
  ['bottom-left', 0, 0],
  ['bottom-right', 0, 0],
] as const) {
  test(`stays on screen with the quote pinned ${anchor}`, async ({ page }) => {
    const answer = await openQuote(page, [
      {
        id: 'quote',
        type: 'quote',
        position: { anchor, x, y },
        width: null,
        height: null,
        settings: null,
      },
    ]);

    answer();
    await author(page).click();
    await settled(page);

    const box = (await info(page).boundingBox())!;

    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(1280);
    expect(box.y + box.height).toBeLessThanOrEqual(720);
  });
}

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true });

  test('opens and closes inside a scaled down group with taps', async ({ page }) => {
    const answer = await openQuote(
      page,
      [
        {
          id: 'group-1',
          type: 'group',
          position: { anchor: 'center', x: 0, y: 0 },
          width: null,
          height: null,
          settings: {},
        },
        {
          id: 'time',
          type: 'time',
          column: 'group-1',
          position: null,
          width: null,
          height: null,
          settings: null,
        },
        {
          id: 'quote',
          type: 'quote',
          column: 'group-1',
          position: null,
          width: null,
          height: null,
          settings: null,
        },
      ],
      { zoomClock: '400', zoomQuote: '400' },
    );

    answer();

    await expect
      .poll(() => page.locator('.author').evaluate((element) => element.currentCSSZoom))
      .toBeLessThan(1);

    await author(page).tap();
    await expect(info(page).getByText('English mathematician')).toBeVisible();
    await settled(page);

    const box = (await info(page).boundingBox())!;
    const card = (await page.locator('.author').boundingBox())!;

    expect(Math.abs(box.x + box.width / 2 - card.x - card.width / 2)).toBeLessThanOrEqual(2);

    await page.touchscreen.tap(20, 600);
    await expect(info(page)).toHaveCount(0);
  });
});
