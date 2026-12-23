import { readFile } from 'node:fs/promises';

import { expect, test } from '@playwright/test';

import { openWith, ready, stored } from './helpers';

test('exports settings as JSON', async ({ page }) => {
  await openWith(page, { ...ready, greetingName: 'Export Me' }, '#/settings/advanced/data');

  const download = page.waitForEvent('download');

  await page.getByRole('button', { name: 'Export' }).click();

  const file = await (await download).path();
  const { version, settings } = JSON.parse(await readFile(file, 'utf8'));

  expect(version).toBe(8);
  expect(settings.greeting.name).toBe('Export Me');
  expect(settings.app.theme).toBe('dark');
});

test('imports a 7.x settings file', async ({ page }) => {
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
  await expect(page.locator('body')).not.toHaveClass(/\bdark\b/);
  expect(await stored(page, 'settings:app')).toMatchObject({ theme: 'light' });
  expect(await stored(page, 'settings:background')).toMatchObject({ type: 'photo_pack' });
});

test('resets settings to their defaults without showing the welcome again', async ({ page }) => {
  await openWith(page, { ...ready, greetingName: 'Gone soon' }, '#/settings/advanced/data');
  await page.getByRole('button', { name: 'Reset' }).click();
  await page.getByRole('dialog').last().getByRole('button', { name: 'Reset' }).click();

  await expect
    .poll(async () => (await stored(page, 'settings:app').catch(() => null))?.theme)
    .toBe('auto');

  expect(await stored(page, 'settings:greeting')).toMatchObject({ name: '' });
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
