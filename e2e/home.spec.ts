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

test('removes widgets from settings and puts them back', async ({ page }) => {
  for (const [id, selector] of [
    ['greeting', '.greeting'],
    ['time', '.clock-container'],
    ['quote', '.quotediv'],
    ['date', '.date'],
    ['quicklinks', '.quicklinkscontainer'],
    ['message', '.message'],
    ['search', '#searchtext'],
  ] as const) {
    const widget = page.locator('#widgets').locator(selector);

    await page.evaluate((hash) => (location.hash = hash), `#/settings/widgets/${id}`);
    await page.getByRole('button', { name: 'Remove', exact: true }).first().click();
    await expect(widget).toHaveCount(0);
    await page.getByRole('button', { name: 'Undo' }).last().click();
    await expect(widget).toHaveCount(1);
  }
});

test('adds a second clock and drags it out of the column', async ({ page }) => {
  await page.getByRole('button', { name: 'Edit layout' }).click();

  const panel = page.getByRole('complementary', { name: 'Edit layout' });

  await panel.getByRole('button', { name: 'Time', exact: true }).last().click();
  await expect(page.locator('#widgets .clock')).toHaveCount(2);

  const box = page.getByRole('button', { name: 'Time 2', exact: true });
  const start = (await box.boundingBox())!;

  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(200, 300, { steps: 5 });
  await page.mouse.up();

  await expect(panel.getByRole('button', { name: 'Free' })).toHaveAttribute('aria-pressed', 'true');
});
