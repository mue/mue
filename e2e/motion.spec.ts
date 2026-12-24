import { expect, test, type Locator, type Page } from '@playwright/test';

import { openWith, ready } from './helpers';

const centre = async (locator: Locator) => {
  const { x, y, width, height } = (await locator.boundingBox())!;

  return [Math.round(x + width / 2), Math.round(y + height / 2)];
};

const moving = (page: Page) => {
  return page.evaluate(() => {
    return document.getAnimations().filter(({ effect }) => {
      return (effect as KeyframeEffect).target?.hasAttribute('data-glide');
    }).length;
  });
};

async function openPosition(page: Page) {
  await page.evaluate(() => (location.hash = '#/edit/search'));
  await page.getByRole('button', { name: 'Position' }).click();
}

test('the chosen corner slides to the next one, and one highlight follows the pointer', async ({
  page,
}) => {
  await openWith(page, ready);
  await openPosition(page);

  const corner = (name: string) => page.getByRole('button', { name, exact: true });
  const picker = corner('Bottom right').locator('..');
  const trail = picker.locator('> [data-glide]');

  await expect(async () => {
    await corner('Top right').hover();
    await expect(trail).toHaveCSS('opacity', '1', { timeout: 1000 });
  }).toPass();

  await corner('Bottom right').hover();
  await expect.poll(() => centre(trail)).toEqual(await centre(corner('Bottom right')));

  await corner('Bottom right').click();
  expect(await moving(page)).toBeGreaterThan(0);

  const chosen = corner('Bottom right').locator('[data-glide]');

  await expect.poll(() => moving(page)).toBe(0);

  await expect
    .poll(async () => `${await centre(chosen)}` === `${await centre(corner('Bottom right'))}`)
    .toBe(true);

  await page.mouse.move(5, 300);
  await expect(trail).toHaveCSS('opacity', '0');
});

for (const [name, settings, reducedMotion] of [
  ['the system asks for less motion', ready, 'reduce'],
  ['animations are off in Mue', { ...ready, animations: 'false' }, 'no-preference'],
] as const) {
  test(`nothing slides when ${name}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await openWith(page, settings, '#/settings/appearance');

    await page.getByRole('radio', { name: 'Light', exact: true }).check({ force: true });
    expect(await moving(page)).toBe(0);
  });
}
