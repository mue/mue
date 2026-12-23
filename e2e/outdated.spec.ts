import { expect, test, type Page } from '@playwright/test';

import { openWith, ready } from './helpers';

const openEditor = async (page: Page) => {
  await page.locator('[data-page]').click({ button: 'right', position: { x: 300, y: 200 } });
  await page.getByRole('menuitem', { name: 'Edit layout' }).click();
};

const replaceEditor = (page: Page, isGone: () => boolean) => {
  return page.route('**/assets/editor-*.js', (route) => {
    return isGone()
      ? route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Mue</title>' })
      : route.continue();
  });
};

test('refreshes an out of date tab and carries on', async ({ page }) => {
  let gone = true;

  await openWith(page, ready);
  await replaceEditor(page, () => gone);

  const refreshed = page.waitForEvent('load');

  await openEditor(page);
  gone = false;
  await refreshed;

  await expect(page).toHaveURL(/#\/edit$/);
  await expect(page.getByRole('toolbar', { name: 'Edit layout' })).toBeVisible();
});

test('shows the error instead of refreshing for ever', async ({ page }) => {
  let loads = 0;

  await openWith(page, ready);
  await replaceEditor(page, () => true);
  page.on('load', () => (loads += 1));

  await openEditor(page);
  await expect(page.locator('.criticalError')).toBeVisible();
  expect(loads).toBe(1);
});
