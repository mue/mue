import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { openWith, ready, settled } from './helpers';

const STANDARDS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

const widgets = {
  ...ready,
  searchBar: 'true',
  greeting: 'true',
  time: 'true',
  timeType: 'analogue',
  date: 'true',
  quote: 'true',
  quoteType: 'custom',
  customQuote: JSON.stringify([{ quote: 'Test Quote', author: 'Test Author' }]),
  quicklinksenabled: 'true',
  quicklinks: JSON.stringify([{ name: 'Example', url: 'https://example.com', key: '1' }]),
  message: 'true',
  messages: JSON.stringify(['Test Message']),
};

async function problemsOn(page: Page) {
  await settled(page.locator('body'));

  const { violations } = await new AxeBuilder({ page }).withTags(STANDARDS).analyze();

  return violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target).join()}`);
}

test('has no accessibility problems on the page', async ({ page }) => {
  await openWith(page, widgets);
  await expect(page.locator('.quotediv')).toContainText('Test Quote');

  expect(await problemsOn(page)).toEqual([]);
});

for (const path of [
  'widgets',
  'widgets/quicklinks',
  'widgets/date',
  'widgets/countdown',
  'widgets/weather',
  'background',
  'appearance',
  'general',
]) {
  test(`has no accessibility problems in ${path} settings`, async ({ page }) => {
    await openWith(page, widgets, `#/settings/${path}`);
    await expect(page.locator('#modal h1').first()).toBeVisible();

    expect(await problemsOn(page)).toEqual([]);
  });
}

test('reads out the analogue clock and the name of an icon', async ({ page }) => {
  await openWith(page, widgets);

  await expect(page.getByRole('img', { name: /^\d{1,2}:\d{2}/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Example', exact: true })).toBeVisible();
});
