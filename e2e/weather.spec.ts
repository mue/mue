import { expect, test } from '@playwright/test';

import { openWith, ready } from './helpers';

const london = {
  weather: [{ icon: '01d', description: 'clear sky' }],
  main: {
    temp: 293.15,
    temp_min: 290,
    temp_max: 295,
    feels_like: 292,
    humidity: 40,
    pressure: 1012,
  },
  wind: { speed: 3, deg: 90 },
  clouds: { all: 0 },
  visibility: 10000,
};

test('shows the weather and removes it and puts it back from settings', async ({ page }) => {
  await openWith(page, {
    ...ready,
    offlineMode: 'false',
    weatherEnabled: 'true',
    location: 'London',
    tempformat: 'celsius',
  });

  await page.route('**/weather?**', (route) => route.fulfill({ json: london }));
  await page.reload();

  const weather = page.locator('#widgets .weather');

  await expect(weather).toContainText('20°C');

  await page.evaluate(() => (location.hash = '#/settings/widgets/weather'));
  await page.getByRole('button', { name: 'Remove', exact: true }).first().click();
  await expect(weather).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).last().click();
  await expect(weather).toContainText('20°C');
});

test('says when the weather cannot be loaded', async ({ page }) => {
  await openWith(page, {
    ...ready,
    offlineMode: 'false',
    weatherEnabled: 'true',
    location: 'London',
  });

  await page.route('**/weather?**', (route) => route.fulfill({ status: 500, body: '' }));
  await page.reload();
  await expect(page.locator('#widgets .weather')).toContainText('Weather unavailable');
});

test('offers places before anything is typed, then searches', async ({ page }) => {
  await openWith(page, {
    ...ready,
    offlineMode: 'false',
    weatherEnabled: 'true',
    location: 'London',
  });

  await page.route('**/geocode?**', (route) =>
    route.fulfill({
      json: [
        { name: 'York', displayName: 'York, England, GB', state: 'England', lat: 54, lon: -1 },
      ],
    }),
  );

  await page.evaluate(() => (location.hash = '#/settings/widgets/weather'));

  const modal = page.locator('#modal');

  await modal.getByRole('button', { name: 'Location', exact: true }).click();
  await expect(page.getByRole('option', { name: 'Use my location' })).toBeVisible();
  await expect(page.getByRole('option', { name: 'London' })).toBeVisible();

  await page.getByPlaceholder('Type a town or city').fill('york');
  await page.getByRole('option', { name: /York/ }).click();
  await expect(modal.getByRole('button', { name: 'Location', exact: true })).toContainText('York');
});
