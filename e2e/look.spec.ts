import { expect, test, type Page } from '@playwright/test';

import { openWith, ready, stored } from './helpers';

const colourOf = (page: Page, name: string) => {
  return page.evaluate((variable) => {
    return getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  }, name);
};

async function choose(page: Page, label: string, colour: string) {
  await page.getByRole('button', { name: new RegExp(`^${label}: `) }).click();

  const field = page.getByRole('dialog', { name: label }).getByRole('textbox');

  await field.fill(colour);
  await field.press('Enter');
  await page.keyboard.press('Escape');
}

test('an accent replaces orange everywhere, and stays after a refresh', async ({ page }) => {
  await openWith(page, ready, '#/settings/appearance');
  const orange = await colourOf(page, '--brand');

  await choose(page, 'Accent colour', '#5a4fcf');
  await expect.poll(() => colourOf(page, '--brand')).not.toBe(orange);
  const accent = await colourOf(page, '--brand');

  await page.reload();
  await expect.poll(() => colourOf(page, '--brand')).toBe(accent);

  await page.getByRole('button', { name: /Reset.*Accent colour|Accent colour.*Reset/ }).click();
  await expect.poll(() => colourOf(page, '--brand')).toBe(orange);
});

test('the page text colour reaches widgets that have none of their own', async ({ page }) => {
  await openWith(page, ready, '#/settings/appearance');
  await choose(page, 'Text colour', '#20352a');

  for (const name of ['.greeting', '.quote']) {
    await expect(page.locator(name).first()).toHaveCSS('color', 'rgb(32, 53, 42)');
  }
});

test('shares only the look, and leaves the layout of whoever opens it', async ({
  page,
  context,
}) => {
  await openWith(page, ready, '#/settings/appearance');
  await choose(page, 'Accent colour', '#5a4fcf');
  await page.getByRole('button', { name: 'Close', exact: true }).click();

  await page.locator('[data-page]').click({ button: 'right', position: { x: 640, y: 40 } });
  await page.getByRole('menuitem', { name: 'Share my setup' }).click();
  await page.getByRole('checkbox', { name: /Only the look/ }).check();

  const link = await page.getByRole('textbox', { name: 'Link' }).inputValue();

  const other = await context.newPage();
  const mine = { ...ready, notesEnabled: 'true', notes: 'mine' };

  await openWith(other, mine, `#/setup/${link.split('#')[1]!}`);

  const orange = await colourOf(other, '--brand');
  const layout = await stored(other, 'settings:widgets');

  await expect(other.getByRole('dialog')).toContainText('Accent colour');
  await other.getByRole('button', { name: 'Use this setup' }).click();

  await expect.poll(() => colourOf(other, '--brand')).not.toBe(orange);
  expect((await stored(other, 'settings:widgets'))?.items).toEqual(layout?.items);
});

test('a widget’s own background starts as the page’s', async ({ page }) => {
  await openWith(page, ready, '#/settings/appearance');
  await page.getByRole('radio', { name: 'Solid', exact: true }).first().click();

  await page.evaluate(() => (location.hash = '#/settings/widgets/time'));
  await page.getByRole('switch', { name: 'Its own background' }).click();

  await expect
    .poll(async () => (await stored(page, 'settings:time'))?.surface)
    .toMatchObject({ custom: true, background: 'solid' });
});
