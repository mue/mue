import { expect, test } from '@playwright/test';

import { openWith, ready, settled, stored } from '../helpers';

const gradient = 'linear-gradient(90deg, #ff0000 0%, #0000ff 100%)';

const colourSource = {
  ...ready,
  backgroundType: 'colour',
  customBackgroundColour: gradient,
};

test('edits a gradient with the pointer and the keyboard', async ({ page }) => {
  await openWith(page, colourSource, '#/settings/background');

  const colour = async () => (await stored(page, 'settings:background'))?.colour as string;
  const bar = page.getByRole('group', { name: 'Colours', exact: true });
  const stops = bar.getByRole('slider');

  await expect(stops).toHaveCount(2);
  await bar.scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Remove colour' })).toBeDisabled();

  const box = (await bar.boundingBox())!;

  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(stops).toHaveCount(3);
  await expect.poll(colour).toContain('#800080 50%');

  await stops.nth(1).focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect.poll(colour).toContain('#800080 60%');

  const code = page.getByRole('textbox', { name: /colour code/ });

  await code.fill('#0f0');
  await expect.poll(colour).toContain('#00ff00 60%');

  const middle = (await stops.nth(1).boundingBox())!;

  await page.mouse.move(middle.x + middle.width / 2, middle.y + middle.height / 2);
  await page.mouse.down();
  await page.mouse.move(middle.x + 20, middle.y + 160, { steps: 5 });
  await page.mouse.up();
  await expect(stops).toHaveCount(2);
  await expect.poll(colour).toBe(gradient);

  await page.getByRole('slider', { name: 'Angle' }).focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect.poll(colour).toContain('105deg');
});

test('picks a text colour from the popover and remembers it', async ({ page }) => {
  await openWith(page, ready, '#/settings/widgets/greeting');
  await page.getByRole('button', { name: /^Text colour: #/ }).click();

  const shade = page.getByRole('slider', { name: 'Text colour: shade' });
  const box = (await shade.boundingBox())!;

  await page.mouse.click(box.x + box.width - 8, box.y + 12);

  await expect
    .poll(async () => (await stored(page, 'settings:greeting'))?.colour)
    .toMatch(/^#[ef].[0-2].[0-2].$/);

  await page.keyboard.press('Escape');

  await expect.poll(async () => (await stored(page, 'state:app')).recentColours).toHaveLength(1);
});

test('names reset, shows it on demand and moves nothing', async ({ page }) => {
  await openWith(page, ready, '#/settings/widgets/time');

  const zoom = page.getByRole('slider', { name: 'Size' });
  const reset = page.getByRole('button', { name: 'Reset Size' });

  await expect(zoom).toBeVisible();
  await settled(page.locator('#modal'));

  const before = await zoom.boundingBox();

  await expect(reset).toHaveCount(0);
  await zoom.press('ArrowRight');
  await expect(reset).toBeVisible();
  expect(await zoom.boundingBox()).toEqual(before);

  await reset.hover();
  await expect(page.getByRole('tooltip', { name: 'Reset Size' })).toBeVisible();
  await reset.press('Enter');
  await expect(zoom).toHaveValue('100');
  await expect(zoom).toBeFocused();
});

test('says what a reset removes and offers a backup', async ({ page }) => {
  await openWith(page, ready, '#/settings/general');
  await page.locator('.modalTabContent').getByRole('button', { name: 'Reset' }).click();

  const dialog = page.getByRole('dialog', { name: 'Reset Mue?' });

  await expect(dialog).toContainText('Photos are not removed');

  const download = page.waitForEvent('download');

  await dialog.getByRole('button', { name: 'Save backup' }).click();
  await download;
  await expect(dialog.getByRole('button', { name: 'Backup saved' })).toBeVisible();
});

test('explains a crash and lets people start again', async ({ page }) => {
  await openWith(page, ready);

  await page.addInitScript(() => {
    Object.defineProperty(document, 'title', {
      set() {
        throw new Error('Broken on purpose');
      },
    });
  });

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Mue ran into a problem' })).toBeVisible();
  await expect(page.locator('body')).toHaveClass(/\bdark\b/);

  const download = page.waitForEvent('download');

  await page.getByRole('button', { name: 'Save backup' }).click();
  await download;
  await expect(page.getByRole('button', { name: 'Backup saved' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copy details' })).toBeVisible();
  await page.getByRole('button', { name: 'Reset Mue' }).click();
  await expect(page.getByRole('dialog', { name: 'Reset Mue?' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('button', { name: 'Reload' })).toBeVisible();
});

test('follows an effect slider without waiting for a fade or saving every step', async ({
  page,
}) => {
  await openWith(page, { ...ready, backgroundType: 'photo_pack' }, '#/settings/background');

  const blur = page.getByRole('slider', { name: 'Blur' });

  await blur.scrollIntoViewIfNeeded();

  const box = (await blur.boundingBox())!;

  await page.mouse.move(box.x + 8, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);

  const shown = await page.locator('#backgroundFilterOverlay').evaluate((overlay) => ({
    now: getComputedStyle(overlay).backdropFilter.split(' ')[0],
    wanted: (overlay as HTMLElement).style.backdropFilter.split(' ')[0],
  }));

  await page.mouse.up();
  expect(shown.now).toBe(shown.wanted);
  expect(shown.now).not.toBe('blur(0px)');
});
