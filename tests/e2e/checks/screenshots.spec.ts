import { expect, test, type Page } from '@playwright/test';

import { mockNetwork, openWith, ready, settled } from '../helpers';

const MOMENT = new Date('2026-06-10T12:00:00Z');

const page = {
  ...ready,
  greetingName: 'Ada',
  date: 'true',
  backgroundType: 'colour',
  customBackgroundColour: 'rgb(38,70,83)',
  quote: 'true',
  quoteType: 'custom',
  customQuote: JSON.stringify([{ quote: 'Look twice', author: 'Ada Lovelace' }]),
  quicklinksenabled: 'true',
  quicklinks: JSON.stringify([
    { name: 'Letter', url: 'https://example.com', key: '1', iconType: 'letter' },
  ]),
};

const PAGES = {
  widgets: '/settings/widgets/time',
  background: '/settings/background',
  appearance: '/settings/appearance',
  general: '/settings/general',
  shortcuts: '/settings/general/keybinds',
};

test.skip(process.platform !== 'linux', 'text is drawn differently on other systems');
test.use({ reducedMotion: 'reduce', timezoneId: 'Europe/London' });

const looksLike = async (tab: Page, name: string) => {
  await tab.evaluate(() => document.fonts.ready);
  await settled(tab.locator('body'));
  await tab.mouse.move(0, 0);

  await expect(tab).toHaveScreenshot(`${name}.png`, {
    animations: 'disabled',
    maxDiffPixelRatio: 0.005,
  });
};

test.beforeEach(({ page: tab }) => tab.clock.setFixedTime(MOMENT));

test('the page', async ({ page: tab }) => {
  await openWith(tab, page);
  await expect(tab.locator('#widgets .quote')).toContainText('Look twice');
  await looksLike(tab, 'page');
});

test('the layout editor', async ({ page: tab }) => {
  await openWith(tab, page, '#/edit/time');
  await expect(tab.getByRole('switch', { name: 'Seconds' })).toBeVisible();
  await looksLike(tab, 'editor');
});

test('the welcome', async ({ page: tab }) => {
  await mockNetwork(tab);
  await tab.goto('/');
  await expect(tab.getByLabel('Your name')).toBeVisible();

  await expect(tab.getByRole('dialog')).toHaveScreenshot('welcome.png', {
    animations: 'disabled',
    maxDiffPixelRatio: 0.005,
  });
});

for (const theme of ['light', 'dark']) {
  for (const [name, path] of Object.entries(PAGES)) {
    test(`${name} settings in the ${theme} theme`, async ({ page: tab }) => {
      await openWith(tab, { ...page, theme }, `#${path}`);
      await expect(tab.locator('#modal').getByRole('heading', { level: 1 })).toBeVisible();
      await looksLike(tab, `${name}-${theme}`);
    });
  }
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the page and settings', async ({ page: tab }) => {
    await openWith(tab, page);
    await expect(tab.locator('#widgets .clock')).toBeVisible();
    await looksLike(tab, 'phone-page');

    await tab.evaluate(() => (location.hash = '#/settings/general'));
    await expect(tab.locator('#modal').getByRole('heading', { level: 1 })).toBeVisible();
    await looksLike(tab, 'phone-settings');
  });
});
