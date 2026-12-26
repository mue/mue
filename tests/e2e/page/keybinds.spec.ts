import { expect, test, type Page } from '@playwright/test';

import { openWith, ready } from '../helpers';

const PAGE = '#/settings/general/keybinds';

const keyOf = (page: Page, action: string) => {
  return page.locator('#modal').getByRole('button', { name: new RegExp(`^${action} `) });
};

test('a shortcut can be changed, and the new key works straight away', async ({ page }) => {
  await openWith(page, ready, PAGE);

  const search = keyOf(page, 'Search');

  await search.click();
  await expect(search).toContainText('Press keys');
  await page.keyboard.press('k');
  await expect(search).toContainText('K');

  await page.keyboard.press('Escape');
  await expect(page.locator('#modal')).toHaveCount(0);

  const field = page.getByRole('textbox', { name: 'Search' });

  await page.keyboard.press('/');
  await expect(field).not.toBeFocused();
  await page.keyboard.press('k');
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('');
});

test('recording a shortcut can be left without changing it or closing settings', async ({
  page,
}) => {
  await openWith(page, ready, PAGE);

  const search = keyOf(page, 'Search');

  await search.click();
  await page.keyboard.press('Escape');
  await expect(search).toContainText('/');
  await expect(page.locator('#modal')).toBeVisible();
});

test('says when a key is taken by another shortcut or by the browser', async ({ page }) => {
  await openWith(page, ready, PAGE);

  const search = keyOf(page, 'Search');
  const problem = page.locator('#modal').getByRole('alert');

  await search.click();
  await page.keyboard.press('q');
  await expect(problem.first()).toContainText('New quote');

  await page.getByRole('button', { name: 'Remove the key for Search' }).click();
  await expect(problem).toHaveCount(0);
  await expect(search).toContainText('Not set');

  await search.click();
  await page.keyboard.press('Control+T');
  await expect(problem).toContainText('Ctrl');
  await expect(search).toContainText('Not set');
});
