import { expect, type Page, test } from '@playwright/test';

import { openWith, ready } from '../helpers';

const panelOf = (page: Page) => page.getByRole('complementary', { name: 'Edit layout' });

const covers = async (page: Page, id: string) => {
  const panel = (await panelOf(page).boundingBox())!;
  const widget = (await page.locator(`#widgets [data-widget="${id}"]`).boundingBox())!;

  return (
    panel.x < widget.x + widget.width &&
    widget.x < panel.x + panel.width &&
    panel.y < widget.y + widget.height &&
    widget.y < panel.y + panel.height
  );
};

test('opens on the few settings people change, with the rest one step in', async ({ page }) => {
  await openWith(page, ready, '#/edit/time');

  const panel = panelOf(page);

  await expect(panel.getByRole('combobox', { name: 'Type' })).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Top right' })).toHaveCount(0);

  const tall = (await panel.boundingBox())!.height;

  await panel.getByRole('button', { name: 'Appearance' }).click();
  await expect(panel.getByRole('combobox', { name: 'Font: Weight' })).toBeVisible();
  await expect.poll(async () => (await panel.boundingBox())!.height).toBeCloseTo(tall, 1);

  await panel.getByRole('button', { name: 'Back' }).click();
  await panel.getByRole('switch', { name: 'Seconds' }).click();
  await panel.getByRole('button', { name: 'Undo' }).click();
  await expect(panel.getByRole('switch', { name: 'Seconds' })).not.toBeChecked();

  await panel.getByRole('button', { name: 'More settings' }).click();
  await expect(page).toHaveURL(/#\/settings\/widgets\/time$/);
});

test('works from the keyboard and returns to the row that was opened', async ({ page }) => {
  await openWith(page, ready, '#/edit/time');

  const panel = panelOf(page);
  const position = panel.getByRole('button', { name: 'Position' });

  await position.focus();
  await page.keyboard.press('Enter');
  await expect(panel.getByRole('heading', { name: 'Position' })).toBeVisible();

  await panel.getByRole('button', { name: 'Top right' }).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(position).toBeFocused();
  await expect(panel).toContainText('Top right');
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
});

test('duplicates and deletes from its menu', async ({ page }) => {
  await openWith(page, ready, '#/edit/time');

  const panel = panelOf(page);
  const clocks = page.locator('#widgets .clock');

  await panel.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Duplicate' }).click();
  await expect(clocks).toHaveCount(2);
  await expect(panel.getByRole('heading', { name: 'Time 2' })).toBeVisible();

  await panel.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(clocks).toHaveCount(1);
});

test('deletes the selected widget with a key, but not while typing', async ({ page }) => {
  await openWith(page, ready, '#/edit/greeting');

  const panel = panelOf(page);
  const greeting = page.locator('#widgets .greeting');
  const clock = page.locator('#widgets .clock');

  await panel.getByRole('textbox').first().press('Backspace');
  await expect(greeting).toHaveCount(1);

  await page.getByRole('button', { name: 'Time', exact: true }).click();
  await panel.getByRole('switch', { name: 'Seconds' }).click();
  await page.keyboard.press('Backspace');
  await expect(clock).toHaveCount(0);

  await page.keyboard.press('ControlOrMeta+z');
  await expect(clock).toHaveCount(1);
  await page.keyboard.press('Delete');
  await expect(clock).toHaveCount(0);
});

for (const [width, height] of [
  [1280, 720],
  [640, 740],
  [390, 780],
] as const) {
  test(`never covers the widget at ${width}px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openWith(page, { ...ready, searchBar: 'true' }, '#/edit');

    for (const id of ['time', 'greeting', 'quote', 'search', 'refresh']) {
      await page.evaluate((hash) => (location.hash = hash), `#/edit/${id}`);
      await expect(panelOf(page)).toBeVisible();
      await panelOf(page).getByRole('button', { name: 'Position' }).click();
      await page.waitForTimeout(400);

      const box = (await panelOf(page).boundingBox())!;

      expect(await covers(page, id), id).toBe(false);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.y + box.height).toBeLessThanOrEqual(height);
    }
  });
}

test('moves out of the way when the widget grows', async ({ page }) => {
  await openWith(page, ready, '#/edit/time');

  const size = panelOf(page).getByRole('spinbutton', { name: 'Size' });

  await size.fill('300');
  await size.press('Enter');
  await expect.poll(() => covers(page, 'time')).toBe(false);
});

test("is never empty while a widget's settings load", async ({ page }) => {
  let release = () => {};

  const held = new Promise<void>((resolve) => {
    release = resolve;
  });

  await page.route(/assets\/time-options.*\.js/, async (route) => {
    await held;
    await route.continue();
  });

  await openWith(page, ready);
  await page.evaluate(() => {
    location.hash = '#/edit/time';
  });

  const panel = panelOf(page);

  await expect(panel.getByRole('status', { name: 'Loading' })).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Position' })).toBeVisible();
  release();
  await expect(panel.getByRole('combobox', { name: 'Type' })).toBeVisible();
  await expect(panel.getByRole('status', { name: 'Loading' })).toHaveCount(0);
});

test('shows the middle of the screen while dragging along the centre', async ({ page }) => {
  await openWith(page, ready, '#/edit/time');

  const box = (await page.getByRole('button', { name: 'Time', exact: true }).boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 6, y + 30, { steps: 4 });
  await expect(page.locator('.bg-brand.inset-y-0')).toHaveCSS('left', '640px');
  await page.mouse.up();
});

test('keeps choices with long words inside the panel', async ({ page }) => {
  await openWith(page, ready, '#/edit/time');

  const panel = panelOf(page);

  await panel.getByRole('button', { name: 'Appearance' }).click();
  await page.addStyleTag({ content: '[role="radiogroup"] label { letter-spacing: 5px }' });

  const last = panel.getByRole('radiogroup', { name: 'Background' }).locator('label').last();
  const { x, width } = (await last.boundingBox())!;
  const box = (await panel.boundingBox())!;

  expect(x + width).toBeLessThanOrEqual(box.x + box.width);
});
