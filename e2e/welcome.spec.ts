import { expect, test } from '@playwright/test';

import { mockNetwork, stored } from './helpers';

test.beforeEach(async ({ page }) => {
  await mockNetwork(page);
  await page.goto('/');
});

test('asks for a name on first run and shows the dashboard after', async ({ page }) => {
  const name = page.getByLabel('So, what should we call you?');

  await expect(name).toBeVisible();
  await name.fill('Grace');
  await expect(page.locator('.greeting')).toContainText('Grace');
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect(name).toBeHidden();
  await expect(page.locator('#widgets')).toHaveClass(/fade-in-widgets/);
  await expect.poll(() => stored(page, 'state:app')).toMatchObject({ showWelcome: false });

  await page.reload();
  await expect(page.locator('.greeting')).toContainText('Grace');
  await expect(page.getByLabel('So, what should we call you?')).toHaveCount(0);
});

test('skipping opens preview mode', async ({ page }) => {
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(page.getByRole('button', { name: 'Continue setup' })).toBeVisible();
});
