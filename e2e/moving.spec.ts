import { expect, test } from '@playwright/test';

import { openWith, ready, settled } from './helpers';

test('keeps the same quote while it is moved between columns', async ({ page }) => {
  const quotes = Array.from({ length: 40 }, (_, index) => ({
    quote: `Quote number ${index}`,
    author: 'Someone',
  }));

  await openWith(page, {
    ...ready,
    quote: 'true',
    quoteType: 'custom',
    quoteFrequency: 'refresh',
    customQuote: JSON.stringify(quotes),
  });

  const quote = page.locator('#widgets .quote');

  await expect(quote).toContainText('Quote number');

  const text = (await quote.textContent())!;

  await page.locator('#widgets .quotediv').click({ button: 'right', position: { x: 5, y: 5 } });
  await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();

  await page.getByRole('button', { name: 'Position' }).click();

  for (const place of ['Left', 'Right', 'Free', 'Centre']) {
    await page.getByRole('radio', { name: place, exact: true }).check();
    await expect(page.getByRole('radio', { name: place, exact: true })).toBeChecked();
    await expect(quote).toHaveText(text);
  }

  expect(
    await quote.evaluate((element) => getComputedStyle(element.closest('.quotediv')!).opacity),
  ).toBe('1');
});

test('follows the pointer inside a scaled down group', async ({ page }) => {
  const place = { width: null, height: null, position: null };

  await openWith(page, { ...ready, time: 'true', quote: 'true', zoomClock: '1000' });
  await page.waitForLoadState('networkidle');

  await page.evaluate(
    (items) => {
      const saved = JSON.parse(localStorage.getItem('settings:widgets')!);

      localStorage.setItem('settings:widgets', JSON.stringify({ ...saved, items }));
    },
    [
      {
        ...place,
        id: 'group-1',
        type: 'group',
        position: { anchor: 'center', x: 0, y: 0 },
        settings: {},
      },
      { ...place, id: 'time', type: 'time', column: 'group-1', settings: null },
      { ...place, id: 'quote', type: 'quote', column: 'group-1', settings: null },
    ],
  );

  await page.reload();
  await page.evaluate(() => (location.hash = '#/edit'));

  const time = page.locator('#widgets [data-widget="time"]');
  const box = page.getByRole('button', { name: 'Time', exact: true });

  await expect(box).toBeVisible();

  await expect
    .poll(() => {
      return time.evaluate((element) => {
        return element.getBoundingClientRect().width / (element as HTMLElement).offsetWidth;
      });
    })
    .toBeLessThan(0.9);

  await settled(page.locator('#widgets'));

  const start = (await time.boundingBox())!;
  const from = { x: start.x + start.width / 2, y: start.y + start.height / 2 };

  await page.keyboard.down('Alt');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y + 60, { steps: 6 });

  await expect
    .poll(async () => Math.abs((await time.boundingBox())!.y - start.y - 60))
    .toBeLessThanOrEqual(1);

  await page.mouse.up();
  await page.keyboard.up('Alt');
});
