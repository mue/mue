import { readFile } from 'node:fs/promises';

import { expect, test } from '@playwright/test';

import { openWith, ready } from './helpers';

test('exports settings as JSON', async ({ page }) => {
  await openWith(page, { ...ready, greetingName: 'Export Me' }, '#/settings/advanced/data');

  const download = page.waitForEvent('download');

  await page.getByRole('button', { name: 'Export' }).click();

  const file = await (await download).path();
  const settings = JSON.parse(await readFile(file, 'utf8'));

  expect(settings.greetingName).toBe('Export Me');
  expect(settings.theme).toBe('dark');
});

test('imports a settings file', async ({ page }) => {
  await openWith(page, { ...ready, greeting: 'true', theme: 'dark' }, '#/settings/advanced/data');
  await expect(page.locator('body')).toHaveClass(/\bdark\b/);

  await page.locator('#file-input').setInputFiles({
    name: 'mue-settings.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({ greetingName: 'Imported', theme: 'light', backgroundType: 'api' }),
    ),
  });

  await expect(page.locator('.greeting')).toContainText('Imported');
  expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('light');
  await expect(page.locator('body')).not.toHaveClass(/\bdark\b/);
  expect(await page.evaluate(() => localStorage.getItem('backgroundType'))).toBe('photo_pack');
});

test('resets settings to their defaults without showing the welcome again', async ({ page }) => {
  await openWith(page, { ...ready, greetingName: 'Gone soon' }, '#/settings/advanced/data');
  await page.getByRole('button', { name: 'Reset' }).click();
  await page.locator('.ReactModal__Content').getByRole('button', { name: 'Reset' }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('theme'))).toBe('auto');
  expect(await page.evaluate(() => localStorage.getItem('greetingName'))).toBeFalsy();
  await expect(page.locator('.greeting')).toBeVisible();
  await expect(page.getByLabel('So, what should we call you?')).toHaveCount(0);
});

test('picks a birthday with the keyboard', async ({ page }) => {
  await openWith(
    page,
    { ...ready, birthdayenabled: 'true', birthday: new Date(2000, 4, 17).toString() },
    '#/settings/greeting/events',
  );

  await page.getByRole('button', { name: '17/05/2000' }).press('Enter');
  await expect(page.getByRole('grid').locator('th').first()).toHaveText('Mon');
  await expect(page.getByRole('button', { name: 'Wednesday, 17 May 2000' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: '25/05/2000' })).toBeVisible();
});
