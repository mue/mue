import { expect, test } from '@playwright/test';

import { openWith, ready, stored } from '../helpers';

const photo = (id: string, location: string) => ({
  photographer: 'P',
  location,
  url: { default: `https://img.test/${id}.jpg` },
});

const pack = {
  id: 'towns',
  name: 'Towns',
  type: 'photos',
  photos: [photo('agra', 'Agra'), photo('whitby', 'Whitby')],
};

test('hides a photo, even a favourite, and brings it back', async ({ page }) => {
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
    installed: JSON.stringify([pack]),
  });

  const credit = page.locator('.photoInformationHolder');

  await expect(credit).toContainText(/Agra|Whitby/);

  const [first, second] = (await credit.textContent())!.includes('Agra')
    ? ['Agra', 'Whitby']
    : ['Whitby', 'Agra'];

  await credit.hover();
  await credit.getByRole('button', { name: 'Favourite', exact: true }).click();
  await expect(credit.getByRole('button', { name: 'Unfavourite' })).toBeVisible();
  await credit.getByRole('button', { name: "Don't show again" }).click();
  await expect(credit).toContainText(second!);
  await expect.poll(() => stored(page, 'state:background:favourite')).toBeNull();

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(credit).toContainText(first!);

  await expect
    .poll(async () => (await stored(page, 'state:background:favourite'))?.location)
    .toBe(first);

  await page.mouse.move(640, 60);
  await credit.click({ button: 'right' });
  await page.getByRole('menuitem', { name: "Don't show again" }).click();
  await expect(credit).toContainText(second!);

  await page.evaluate(() => (location.hash = '#/settings/background'));
  await page.getByRole('button', { name: 'Hidden photos' }).click();

  const row = page.locator('.modalTabContent').getByRole('listitem').filter({ hasText: first });

  await expect(row).toContainText('Photo by P');
  await row.getByRole('button', { name: 'Show again' }).click();
  await expect(page.getByText('No hidden photos')).toBeVisible();

  await expect
    .poll(async () => (await stored(page, 'settings:background'))?.exclude ?? [])
    .toEqual([]);
});
