import crypto from '@mue/widget-kit/examples/custom/crypto-price.json' with { type: 'json' };
import github from '@mue/widget-kit/examples/custom/github-contributions.json' with { type: 'json' };
import answer from '@mue/widget-kit/examples/responses/crypto-price.json' with { type: 'json' };
import contributions from '@mue/widget-kit/examples/responses/github-contributions.json' with { type: 'json' };
import { expect, test, type Page } from '@playwright/test';

import { openWith, ready, stored } from '../helpers';

const online = { ...ready, offlineMode: 'false' };

const pick = async (page: Page, file: object | string) => {
  await page.locator('#file-input').setInputFiles({
    name: 'widget.json',
    mimeType: 'application/json',
    buffer: Buffer.from(typeof file === 'string' ? file : JSON.stringify(file)),
  });
};

test('adds a widget from a file, keeps its data and removes it with its pack', async ({ page }) => {
  let requests = 0;

  await openWith(page, online, '#/library/added');

  await page.route('https://api.coingecko.com/**', (route) => {
    requests += 1;

    return route.fulfill({
      json: answer.data.coin,
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  });

  await pick(page, crypto);

  const dialog = page.getByRole('dialog').filter({ hasText: 'Add “Crypto price”?' });

  await expect(dialog).toContainText('api.coingecko.com');
  expect(requests).toBe(0);
  await dialog.getByRole('button', { name: 'Add to my page' }).click();

  const card = page.locator('#widgets .custom');

  await expect(card).toContainText('Bitcoin');
  await expect(card).toContainText('Powered by CoinGecko');
  expect(requests).toBe(1);

  await page.reload();
  await expect(card).toContainText('Bitcoin');
  await page.waitForTimeout(500);
  expect(requests).toBe(1);

  const panel = page.getByRole('complementary', { name: 'Edit layout' });

  await panel.getByRole('switch', { name: 'Show the chart' }).click();
  await expect(card.getByRole('img', { name: 'Price over the last week' })).toHaveCount(0);
  expect(requests).toBe(1);

  await page.evaluate(() => (location.hash = '#/library/added'));
  await pick(page, { ...crypto, recipe: { ...crypto.recipe, view: { text: 'A new version' } } });
  await expect(card).toContainText('A new version');

  await page.getByRole('button', { name: 'More: Crypto price' }).click();
  await page.getByRole('menuitem', { name: 'Remove' }).click();
  await expect(page.getByText('Crypto price removed, and 1 widget from your page')).toBeVisible();
  await expect(card).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(card).toContainText('A new version');
});

test('shows the last values offline and asks for nothing', async ({ page }) => {
  let requests = 0;

  await openWith(page, online);

  await page.route('https://api.coingecko.com/**', (route) => {
    requests += 1;

    return route.fulfill({
      json: answer.data.coin,
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  });

  await page.evaluate(() => (location.hash = '#/library/added'));
  await pick(page, crypto);
  await page.getByRole('button', { name: 'Add to my page' }).click();

  const card = page.locator('#widgets .custom');

  await expect(card).toContainText('Powered by CoinGecko');
  await page.evaluate(() => (location.hash = '#/settings/general'));
  await page.getByRole('switch', { name: /^Offline mode/ }).click();
  await expect.poll(async () => (await stored(page, 'settings:app')).offlineMode).toBe(true);
  await page.goto('/');
  await expect(card).toContainText('Bitcoin');
  expect(requests).toBe(1);
});

test('asks for an option by its name before it contacts a site', async ({ page }) => {
  let requests = 0;

  await openWith(page, online, '#/library/added');

  await page.route('https://github-contributions-api.jogruber.de/**', (route) => {
    requests += 1;

    return route.fulfill({
      json: contributions.data.github,
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  });

  const options = github.recipe.options.map((option) => ({ ...option, default: '' }));

  await pick(page, { ...github, recipe: { ...github.recipe, options } });
  await page.getByRole('button', { name: 'Add to my page' }).click();

  const card = page.locator('#widgets .custom');

  await expect(card).toContainText('Fill in Username to see this widget.');
  expect(requests).toBe(0);

  const field = page.getByRole('textbox', { name: 'Username' });

  await field.fill('octocat');
  await field.press('Enter');
  await expect(card.getByRole('img', { name: /Contributions on each day/ })).toBeVisible();
  await expect(card).toContainText('contributions in the last year');
});

test('explains what is wrong with a file and adds nothing', async ({ page }) => {
  await openWith(page, online, '#/library/added');

  await pick(page, '{ "name": "Broken",\n "type": }');
  await expect(page.getByText(/missing comma, quote mark or bracket/)).toBeVisible();
  await page.keyboard.press('Escape');

  await pick(page, {
    ...crypto,
    recipe: { v: 1, data: { a: { url: 'http://192.168.0.1/' } }, view: { text: '{data.a.b}' } },
  });

  const dialog = page.getByRole('dialog').filter({ hasText: 'can’t be added yet' });

  await expect(dialog).toContainText('recipe.data.a.url');
  await expect(page.locator('#widgets .custom')).toHaveCount(0);
});
