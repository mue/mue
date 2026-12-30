import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { openWith, ready, stored } from '../helpers';

const picture = readFileSync('src/assets/icon.png');

const pack = {
  id: 'views',
  name: 'Views',
  type: 'photos',
  version: '1.0.0',
  sideload: true,
  photos: ['One', 'Two', 'Three', 'Four'].map((name) => ({
    photographer: 'Ada',
    location: name,
    url: { default: `https://photos.example/${name}.png` },
  })),
};

test('arrows go back to the last photo and forward again', async ({ page }) => {
  await page.route('https://photos.example/**', (route) => {
    return route.fulfill({
      body: picture,
      contentType: 'image/png',
      headers: { 'access-control-allow-origin': '*' },
    });
  });

  await openWith(page, { ...ready, offlineMode: 'false' });
  await expect.poll(() => stored(page, 'state:background:current')).toBeTruthy();

  await page.evaluate(
    (installed) => {
      localStorage.setItem('library:installed', JSON.stringify(installed));
      localStorage.setItem('settings:photoArrows', JSON.stringify({ enabled: true }));
      localStorage.setItem('state:background:current', 'null');
      localStorage.setItem('state:background:prepared', 'null');
      localStorage.setItem('state:background:history', '[]');
    },
    [pack],
  );

  await page.reload();

  const arrows = page.locator('[data-widget="photoArrows"]');
  const previous = arrows.getByRole('button', { name: 'Previous photo' });
  const next = arrows.getByRole('button', { name: 'Next photo' });
  const place = page.getByRole('complementary', { name: 'Photo information' });
  const shown = async () => (await stored(page, 'state:background:current'))?.photoInfo?.location;

  await expect.poll(shown).toBeTruthy();
  await expect(place).toBeVisible();

  const first = await shown();

  await expect(previous).toHaveAttribute('aria-disabled', 'true');
  await next.click();
  await expect.poll(shown).not.toBe(first);

  const second = await shown();

  await expect(previous).toHaveAttribute('aria-disabled', 'false');
  await previous.click();
  await expect.poll(shown).toBe(first);
  await expect(place).toContainText(first);

  await page.mouse.move(400, 300);
  await page.keyboard.press('b');
  await expect.poll(shown).toBe(second);
  await page.keyboard.press('Shift+B');
  await expect.poll(shown).toBe(first);

  const chooseFromMenu = async (name: string) => {
    await page.locator('[data-page]').click({ button: 'right', position: { x: 300, y: 200 } });
    await page.getByRole('menuitem', { name }).click();
  };

  await chooseFromMenu('Next photo');
  await expect.poll(shown).toBe(second);
  await chooseFromMenu('Previous photo');
  await expect.poll(shown).toBe(first);
});
