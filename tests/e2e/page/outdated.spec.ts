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

test('opens the dialog that was asked for after refreshing', async ({ page }) => {
  let gone = true;

  await page.route('**/assets/setup-dialogs-*.js', (route) => {
    if (!gone) {
      return route.continue();
    }

    gone = false;
    return route.fulfill({ status: 404, body: '' });
  });

  await openWith(page, ready);
  await page.locator('[data-page]').click({ button: 'right', position: { x: 300, y: 200 } });

  const refreshed = page.waitForEvent('load');

  await page.getByRole('menuitem', { name: 'Share my setup' }).click();
  await refreshed;

  const link = page.getByRole('textbox', { name: 'Link' });

  await expect(link).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(link).toBeHidden();

  await page.reload();
  await expect(page.locator('[data-page]')).toBeVisible();
  await expect(link).toBeHidden();
});

test('loads the share dialog once settings are open', async ({ page }) => {
  const loaded = page.waitForResponse('**/assets/setup-dialogs-*.js');

  await openWith(page, ready, '#/settings/general');
  await loaded;
  await expect(page.getByRole('textbox', { name: 'Link' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Link' })).toBeVisible();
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
