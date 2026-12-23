import { expect, test } from '@playwright/test';

import { openWith, ready } from './helpers';

const home = {
  ...ready,
  notesEnabled: 'true',
  navbarHover: 'false',
  searchBar: 'true',
  view: 'true',
  background: 'true',
  greeting: 'true',
  greetingName: 'Ada',
  time: 'true',
  date: 'true',
  quote: 'true',
  quoteType: 'custom',
  customQuote: JSON.stringify([{ quote: 'Test Quote', author: 'Test Author' }]),
  quicklinksenabled: 'true',
  quicklinks: JSON.stringify([{ name: 'Example', url: 'https://example.com', key: '1' }]),
  message: 'true',
  messages: JSON.stringify(['Test Message']),
  order: JSON.stringify(['greeting', 'time', 'quicklinks', 'quote', 'date', 'message']),
};

test.beforeEach(async ({ page }) => {
  await openWith(page, home);
});

test('shows every enabled widget', async ({ page }) => {
  await expect(page.locator('.greeting')).toContainText('Ada');
  await expect(page.locator('.clock-container')).toBeVisible();
  await expect(page.locator('.date')).toBeVisible();
  await expect(page.locator('.quotediv')).toContainText('Test Quote');
  await expect(page.locator('.quicklinkscontainer a')).toHaveCount(1);
  await expect(page.locator('.message')).toContainText('Test Message');
});

test('types into the search bar', async ({ page }) => {
  await page.locator('#searchtext').fill('Playwright search');
  await expect(page.locator('#searchtext')).toHaveValue('Playwright search');
});

test('keeps notes across reloads', async ({ page }) => {
  await page.getByRole('button', { name: 'Notes' }).click();
  await page.locator('.notesContainer textarea').fill('A note');
  await page.reload();
  await page.getByRole('button', { name: 'Notes' }).click();
  await expect(page.locator('.notesContainer textarea')).toHaveValue('A note');
});

test('maximises and restores the background', async ({ page }) => {
  await page.getByRole('button', { name: 'Maximise' }).click();
  await expect(page.locator('#widgets')).toBeHidden();
  await page.getByRole('button', { name: 'Maximise' }).click();
  await expect(page.locator('#widgets')).toBeVisible();
});

test('turns widgets off and on from settings', async ({ page }) => {
  for (const [hash, selector] of [
    ['#/settings/greeting', '.greeting'],
    ['#/settings/time', '.clock-container'],
    ['#/settings/quote', '.quotediv'],
    ['#/settings/date', '.date'],
    ['#/settings/quicklinks', '.quicklinkscontainer'],
    ['#/settings/message', '.message'],
  ] as const) {
    await page.evaluate((h) => (location.hash = h), hash);
    await page.getByRole('button', { name: 'Hide' }).click();
    await expect(page.locator('#widgets').locator(selector)).toHaveCount(0);
    await page.getByRole('button', { name: 'Show' }).click();
    await expect(page.locator('#widgets').locator(selector)).toHaveCount(1);
  }
});

test('turns the search bar off and on from settings', async ({ page }) => {
  await page.evaluate(() => (location.hash = '#/settings/search'));
  await page.getByRole('button', { name: 'Hide' }).click();
  await expect(page.locator('#searchtext')).toHaveCount(0);
  await page.getByRole('button', { name: 'Show' }).click();
  await expect(page.locator('#searchtext')).toHaveCount(1);
});
