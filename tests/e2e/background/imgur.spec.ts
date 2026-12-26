import { expect, test } from '@playwright/test';

import { openWith, ready, stored } from '../helpers';

const address = 'https://i.imgur.com/agra.png';

const pack = {
  id: 'towns',
  name: 'Towns',
  type: 'photos',
  photos: [{ photographer: 'P', location: 'Agra', url: { default: address } }],
};

test('loads photos on Imgur through DuckDuckGo, also as a favourite', async ({ page, context }) => {
  const asked: string[] = [];

  await context.route(/imgur\.com|duckduckgo\.com/, (route) => {
    asked.push(new URL(route.request().url()).hostname);

    return route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8"/></svg>',
    });
  });

  await openWith(page, {
    ...ready,
    offlineMode: 'false',
    backgroundType: 'photo_pack',
    backgroundFrequency: 'day',
    installed: JSON.stringify([pack]),
  });

  const background = page.locator('#backgroundImage');
  const credit = page.locator('.photoInformationHolder');

  await expect(background).toHaveCSS('background-image', /proxy\.duckduckgo\.com/);

  await credit.hover();
  await credit.getByRole('button', { name: 'Favourite', exact: true }).click();

  await expect
    .poll(async () => (await stored(page, 'state:background:favourite'))?.url)
    .toBe(address);

  const opened = page.waitForEvent('popup');

  await credit.getByRole('button', { name: 'Download' }).click();
  await expect(await opened).toHaveURL(/^https:\/\/proxy\.duckduckgo\.com/);

  await page.reload();
  await expect(background).toHaveCSS('background-image', /proxy\.duckduckgo\.com/);

  expect(new Set(asked)).toEqual(new Set(['proxy.duckduckgo.com']));
});
