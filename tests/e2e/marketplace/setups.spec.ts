import { expect, test, type Page } from '@playwright/test';

import { openWith, ready, settled, stored } from '../helpers';

const CLASSIC = '1gxvtDGzcQzoMxNiAXBJgsYukpELPqCcivlHNhKQUC5SEMlDJAAA';
const STUDY =
  '1gxsdXFKaUqmQnF-UBw5SLAbA8hlyaKO2msBmgEpQjKxIID-5ViQC1aO18kx1DQ2UkCMInJ-Rsy_evA0Mt9haAA';

const mine = {
  ...ready,
  greetingName: 'Ada',
  notes: 'secret note',
  notesEnabled: 'true',
  quicklinksenabled: 'true',
  quicklinks: '[{"name":"Hospital","url":"https://hospital.example.org","key":"1"}]',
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
  await expect(dialog).toContainText('hospital.example.org');
  await expect(dialog).not.toContainText(/Ada|secret/);
});

test('uses a setup from a link and goes back without losing what was written', async ({ page }) => {
  await openWith(page, mine, `#/share/${CLASSIC}`);
  await expect(page.getByRole('dialog', { name: 'Classic' })).toBeVisible();
  await expect(page.locator('#widgets .quicklinkscontainer')).toBeVisible();

  await page.getByRole('button', { name: 'Use this setup' }).click();
  await expect(page.locator('#widgets .quicklinkscontainer')).toHaveCount(0);
  await expect(page.locator('#widgets .greeting')).toContainText('Ada');
  await expect(page.locator('#widgets .clock')).toContainText(/AM|PM/);

  await page.evaluate(() => (location.hash = '#/library/added'));
  await page.locator('#modal').getByRole('button', { name: 'Stop using' }).click();
  await page.evaluate(() => (location.hash = '#/'));

  await expect(page.locator('#widgets .quicklinkscontainer')).toBeVisible();
  await expect(page.locator('#widgets .clock')).not.toContainText(/AM|PM/);
  await expect.poll(async () => (await stored(page, 'settings:notes')).text).toBe('secret note');
});

test('adds shared widgets from a pasted link and undoes it', async ({ page }) => {
  await openWith(page, mine, '#/library/added');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Add from a link' }).click();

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

const HOSTILE = {
  'a quote without text': '1A0Y5NgNBFRamEThCCDUC0LMvUpsX3tCtAFYFtUAEAA',
  'a link with only an icon': '1A0Y5NgNBFRamEViTEdZYQKQjaAuiqgpY-tcCEQA',
  'far too many rounds': '1A0Y5NgNBFRamEQX5ucAsVQQqr_HGAdgdQBawvEEBtUC_AAA',
};

for (const [name, code] of Object.entries(HOSTILE)) {
  test(`survives a link with ${name}`, async ({ page }) => {
    await openWith(page, mine, `#/setup/${code}`);
    await page.getByRole('button', { name: 'Use this setup' }).click();
    await expect(page.getByText(/Now using/)).toBeVisible();
    await page.reload();

    await page.evaluate(() => (location.hash = '#/library/added'));
    await page.locator('#modal').getByRole('button', { name: 'Stop using' }).click();
    await page.evaluate(() => (location.hash = '#/'));
    await expect(page.locator('#widgets .quicklinkscontainer')).toBeVisible();
  });
}

test('never lets a link cover the page or load a local address', async ({ page }) => {
  const local: string[] = [];

  page.on('request', (request) => {
    if (request.url().includes('127.0.0.1')) {
      local.push(request.url());
    }
  });

  await openWith(
    page,
    mine,
    '#/setup/1gxvtnJiTqwBsBIEMw2oHqA4j1lSiEwIk9ehaGgDzPphEDh2M4gOhwwCc-hGlCFJOhvCQkwSilQJspBgamesZAKGhlYmJkZl-Mrh9jKXPWgsMdwA',
  );

  const dialog = page.getByRole('dialog');

  await expect(dialog).toContainText('Something was left out');
  await dialog.getByRole('button', { name: 'Use this setup' }).click();
  await expect(page.locator('#widgets iframe')).toHaveCount(0);

  const settings = page.locator('[data-widget="settingsButton"] button');

  await expect(settings).toBeInViewport();
  await settings.click();
  await expect(page.locator('#modal')).toBeVisible();
  expect(local).toEqual([]);
});

test('shows where links lead and keeps the close button beside a long name', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });

  await openWith(
    page,
    mine,
    '#/setup/1gxvtkp-XWJqSmFuQVpyckQmsNYEdjZJiYM8uu6Qosyqz5PCSEmC_I7G0oCQpFSiSmlRcnlqUnZRYCipZMJ0FKRZA9R6xLiE1MRCOLozMhkUNuIzApwBWaOBWgTVzYSoryM8F2lVEwDaU3I5FAXomhCuJrQUA',
  );

  const dialog = page.getByRole('dialog');
  const box = (await dialog.boundingBox())!;
  const close = (await dialog.getByRole('button', { name: 'Close' }).boundingBox())!;

  expect(close.x + close.width).toBeLessThanOrEqual(box.x + box.width);
});

test('shows the rest of the page when one widget is broken', async ({ page }) => {
  await openWith(page, mine);
  await expect(page.locator('#widgets .clock')).toBeVisible();

  await page.evaluate(() => {
    const quote = JSON.parse(localStorage.getItem('settings:quote') ?? '{}') as object;

    localStorage.setItem(
      'settings:quote',
      JSON.stringify({ ...quote, type: 'custom', custom: [null] }),
    );
  });

  await page.reload();
  await expect(page.locator('#widgets .clock')).toBeVisible();
  await expect(page.locator('.criticalError')).toHaveCount(0);
});

test('offers a way out of a setup after a crash', async ({ page }) => {
  await openWith(page, mine, `#/setup/${CLASSIC}`);
  await page.getByRole('button', { name: 'Use this setup' }).click();
  await expect(page.locator('#widgets .clock')).toContainText(/AM|PM/);

  await page.addInitScript(() => {
    if (sessionStorage.getItem('crash')) {
      const listen = window.addEventListener.bind(window) as (...parts: unknown[]) => void;

      window.addEventListener = (type: string, ...rest: unknown[]) => {
        if (type === 'keydown') {
          throw new Error('Crashed on purpose');
        }

        listen(type, ...rest);
      };
    }
  });

  await page.evaluate(() => sessionStorage.setItem('crash', 'true'));
  await page.reload();

  const reloaded = page.waitForEvent('load');

  await page.getByRole('button', { name: 'Go back to before this setup' }).click();
  await reloaded;
  await expect.poll(async () => (await stored(page, 'library:presetBackup')) === null).toBe(true);
  await page.evaluate(() => sessionStorage.removeItem('crash'));
  await page.reload();
  await expect(page.locator('#widgets .quicklinkscontainer')).toBeVisible();
});

test('draws the page being shared as it is on this screen', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await openWith(page, { ...ready, quote: 'false', message: 'true', messages: '[""]' });

  const clock = page.locator('#widgets .clock');

  await settled(page.locator('#widgets'));

  const real = (await clock.boundingBox())!;

  await rightClickPage(page);
  await page.getByRole('menuitem', { name: 'Share my setup' }).click();

  const picture = page.getByRole('dialog').getByRole('img').first();

  await settled(page.getByRole('dialog'));

  const frame = (await picture.boundingBox())!;
  const drawn = (await picture.locator('.clock').boundingBox())!;
  const scale = frame.width / 1600;

  expect(frame.height / frame.width).toBeCloseTo(900 / 1600, 2);
  expect(Math.abs(drawn.x - frame.x - real.x * scale)).toBeLessThan(3);
  expect(Math.abs(drawn.y - frame.y - real.y * scale)).toBeLessThan(3);
  await expect(picture.locator('.message')).toHaveCount(0);
});
