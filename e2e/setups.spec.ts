import { expect, test, type Page } from '@playwright/test';

import { openWith, ready, stored } from './helpers';

const CLASSIC = '1gxvtDGzcQzoMxNiAXBJgsYukpELPqCcivlHNhKQUC5SEMlDJAAA';
const STUDY =
  '1gxsdXFKaUqmQnF-UBw5SLAbA8hlyaKO2msBmgEpQjKxIID-5ViQC1aO18kx1DQ2UkCMInJ-Rsy_evA0Mt9haAA';

const mine = {
  ...ready,
  greetingName: 'Ada',
  notes: 'secret note',
  notesEnabled: 'true',
  quicklinksenabled: 'true',
  quicklinks: '[{"name":"Hospital","url":"https://hospital.test","key":"1"}]',
};

const rightClickPage = (page: Page) => {
  return page.locator('[data-page]').click({ button: 'right', position: { x: 640, y: 40 } });
};

test('shares a setup, adds only what is ticked and opens it again', async ({ page }) => {
  await page.addInitScript(() => {
    let copied = '';

    Object.defineProperty(navigator, 'clipboard', {
      value: {
        readText: async () => copied,
        writeText: async (text: string) => {
          copied = text;
        },
      },
    });
  });

  await openWith(page, mine);
  await rightClickPage(page);
  await page.getByRole('menuitem', { name: 'Share my setup' }).click();

  const link = page.getByRole('textbox', { name: 'Link' });
  const links = page.getByRole('checkbox', { name: /Quick links/ });

  await expect(links).not.toBeChecked();
  await expect(page.getByRole('checkbox', { name: /Notes|Greeting/ })).toHaveCount(0);

  const without = await link.inputValue();

  await links.check();
  await expect(link).not.toHaveValue(without);
  await page.getByRole('button', { name: 'Copy link' }).click();
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();

  const copied = await page.evaluate(() => navigator.clipboard.readText());

  expect(copied).toBe(await link.inputValue());
  await page.keyboard.press('Escape');

  await page.evaluate((code) => (location.hash = `#/setup/${code}`), copied.split('#')[1]!);

  const dialog = page.getByRole('dialog');

  await expect(dialog).toContainText('Use this setup?');
  await expect(dialog).toContainText('Hospital');
  await expect(dialog).not.toContainText(/Ada|secret/);
});

test('uses a setup from a link and goes back without losing what was written', async ({ page }) => {
  await openWith(page, mine, `#/share/${CLASSIC}`);
  await expect(page.getByRole('dialog')).toContainText('Use “Classic”?');
  await expect(page.locator('#widgets .quicklinkscontainer')).toBeVisible();

  await page.getByRole('button', { name: 'Use this setup' }).click();
  await expect(page.locator('#widgets .quicklinkscontainer')).toHaveCount(0);
  await expect(page.locator('.greeting')).toContainText('Ada');
  await expect(page.locator('#widgets .clock')).toContainText(/AM|PM/);

  await page.evaluate(() => (location.hash = '#/library/added'));
  await page.locator('#modal').getByRole('button', { name: 'Go back' }).click();
  await page.evaluate(() => (location.hash = '#/'));

  await expect(page.locator('#widgets .quicklinkscontainer')).toBeVisible();
  await expect(page.locator('#widgets .clock')).not.toContainText(/AM|PM/);
  await expect.poll(async () => (await stored(page, 'settings:notes')).text).toBe('secret note');
});

test('adds shared widgets from a pasted link and undoes it', async ({ page }) => {
  await openWith(page, mine, '#/library/added');
  await page.getByRole('button', { name: 'Paste a link' }).click();

  const link = page.getByRole('textbox', { name: 'Link' });

  for (const [text, message] of [
    ['https://example.com', 'no setup in this link'],
    ['https://share.muetab.com/#9abc', 'newer version'],
    ['https://share.muetab.com/#1abc', 'damaged'],
    ['hello there!', 'isn’t a Mue share link'],
    ['x'.repeat(20_000), 'too long'],
  ] as const) {
    await link.fill(text);
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('alert')).toContainText(message);
  }

  await link.fill(`Look at this: https://share.muetab.com/#${STUDY}`);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('dialog')).toContainText('Study corner');
  await page.getByRole('button', { name: 'Add to my page' }).click();

  const group = page.locator('#widgets .widget-group');

  await expect(group).toContainText('Exams');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(group).toHaveCount(0);
});
