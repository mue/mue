import { expect, test } from '@playwright/test';

import { mockNetwork, ready, stored } from './helpers';

const NAME = 'Your name';

test.beforeEach(({ page }) => mockNetwork(page));

test('sets up a name and layout on first run and shows the dashboard after', async ({ page }) => {
  await page.goto('/');

  const name = page.getByLabel(NAME);

  await name.fill('Grace');
  await expect(page.locator('#widgets .greeting')).toContainText('Grace');
  await name.press('Enter');

  await page.getByRole('button', { name: 'Just the clock' }).click();
  await expect(page.locator('#widgets .greeting')).toHaveCount(0);
  await page.getByRole('button', { name: 'Default' }).click();
  await expect(page.locator('#widgets .greeting')).toContainText('Grace');
  await page.getByRole('button', { name: 'Start using Mue' }).click();
  await expect(page.locator('#widgets')).toHaveClass(/fade-in-widgets/);

  const tour = page.locator('[data-tour]');

  await expect(tour).toContainText('Everything here is a widget');

  const { x, y, width } = (await page.locator('#widgets .clock').boundingBox())!;

  await page.mouse.move(x + width / 2, y + 4);
  await page.waitForTimeout(700);
  await expect(page.getByRole('button', { name: /^Move / })).toHaveCount(0);

  await expect(tour.getByRole('button', { name: 'Back' })).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(tour).toContainText('Right-click anywhere');

  await tour.getByRole('button', { name: 'Back' }).click();
  await expect(tour).toContainText('Everything here is a widget');

  await tour.getByRole('button', { name: 'Next' }).click();
  await expect(tour).toContainText('Right-click anywhere');
  await tour.getByRole('button', { name: 'Skip' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await expect.poll(() => stored(page, 'state:app')).toMatchObject({ showWelcome: false });

  await page.reload();
  await expect(page.locator('#widgets .greeting')).toContainText('Grace');
  await expect(page.getByLabel(NAME)).toHaveCount(0);
});

for (const hash of ['#settings', '#/settings/appearance']) {
  test(`starts on the page after the welcome when opened at ${hash}`, async ({ page }) => {
    await page.goto(`/${hash}`);
    await expect(page.getByLabel(NAME)).toBeVisible();
    await expect(page).toHaveURL(/#\/$/);
  });
}

test('shows a widget straight away when it is added after the welcome', async ({ page }) => {
  await mockNetwork(page);
  await page.goto('/');

  await expect(page.getByLabel('Your name')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#widgets')).not.toHaveClass(/fade-in-widgets/, { timeout: 8000 });

  await page.locator('[data-page]').click({ button: 'right', position: { x: 300, y: 200 } });
  await page.getByRole('menuitem', { name: /Add (a )?widget/i }).click();
  await page.getByRole('menuitem', { name: 'Date', exact: true }).click();

  await expect(page.locator('#widgets [data-widget="date"]')).toHaveCSS('opacity', '1', {
    timeout: 400,
  });
});

test('keeps what was typed when setup continues after a preview', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel(NAME).fill('Grace');
  await page.getByRole('button', { name: 'Preview' }).click();
  await expect(page.getByLabel(NAME)).toHaveCount(0);

  await page.getByRole('button', { name: 'Finish setting up' }).click();
  await expect(page.getByLabel(NAME)).toHaveValue('Grace');
  await expect(page.getByRole('button', { name: 'Finish setting up' })).toHaveCount(0);
});

test('starts again in the browser language after a preview is closed', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel(NAME).fill('Grace');
  await page.getByRole('button', { name: 'Preview' }).click();
  await expect(page.getByRole('button', { name: 'Finish setting up' })).toBeVisible();

  await page.reload();
  await expect(page.getByLabel(NAME)).toHaveValue('');
  await expect
    .poll(() => stored(page, 'state:app'))
    .toMatchObject({ showWelcome: true, defaultPacksPending: true });
  await expect
    .poll(async () => (await stored(page, 'settings:app')).language)
    .toBe(await page.evaluate(() => navigator.language));
});

test('says what to do about a file that is not a backup', async ({ page }) => {
  await page.goto('/');

  await page.locator('#welcome-import').setInputFiles({
    name: 'notes.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"a":1}'),
  });

  await expect(page.getByText("Mue can't read this file")).toBeVisible();
  await expect(page.getByLabel(NAME)).toBeVisible();
});

test('tells people coming from 7.x what changed, once', async ({ page }) => {
  await page.addInitScript((seed) => {
    if (!localStorage.getItem('state:app')) {
      Object.entries(seed).forEach(([key, value]) => localStorage.setItem(key, value));
    }
  }, ready);

  await page.goto('/');

  const tour = page.getByRole('dialog', { name: 'Welcome to Mue 8' });

  await tour.getByRole('button', { name: 'Skip' }).click();
  await expect(tour).toHaveCount(0);
  await expect.poll(() => stored(page, 'state:app')).toMatchObject({ tour: null });

  await page.reload();
  await expect(page.locator('#widgets')).toBeVisible();
  await expect(tour).toHaveCount(0);
});

test('finds a language by its name in English', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Language' }).click();
  await page.keyboard.type('zzq');
  await expect(page.getByText('Nothing called “zzq”')).toBeVisible();

  await page.getByRole('combobox').fill('german');
  await page.getByRole('option', { name: /Deutsch/ }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de-DE');
});
