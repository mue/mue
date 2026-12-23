import { expect, test } from '@playwright/test';

import { openWith, ready } from './helpers';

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
