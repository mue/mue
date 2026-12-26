import { expect, test, type Page } from '@playwright/test';

import { openWith, ready } from '../helpers';

const openEditor = async (page: Page) => {
  await page.locator('[data-page]').click({ button: 'right', position: { x: 300, y: 200 } });
  await page.getByRole('menuitem', { name: 'Edit layout' }).click();
};

const removeEditor = (page: Page, file: string) => {
  return page.route(file, (route) => {
    return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Mue</title>' });
  });
};

const openOldVersion = async (page: Page) => {
  let old = true;

  await page.route('**/assets/index-*.js', async (route) => {
    if (!old) {
      return route.continue();
    }

    const response = await route.fetch();
    const body = await response.text();

    return route.fulfill({
      contentType: 'text/javascript',
      headers: { 'Cache-Control': 'no-store' },
      body: body.replaceAll(/editor-[\w-]+\.js/g, 'editor-old.js'),
    });
  });

  await openWith(page, ready);
  old = false;
};

test('refreshes an out of date tab and carries on', async ({ page }) => {
  await removeEditor(page, '**/assets/editor-old.js');
  await openOldVersion(page);

  const refreshed = page.waitForEvent('load');

  await openEditor(page);
  await refreshed;

  await expect(page).toHaveURL(/#\/edit$/);
  await expect(page.getByRole('toolbar', { name: 'Edit layout' })).toBeVisible();
});

test('shows the error instead of refreshing for ever', async ({ page }) => {
  let loads = 0;

  await openWith(page, ready);
  await removeEditor(page, '**/assets/editor-*.js');
  page.on('load', () => (loads += 1));

  await openEditor(page);
  await expect(page.locator('.criticalError')).toBeVisible();
  expect(loads).toBe(1);
});
