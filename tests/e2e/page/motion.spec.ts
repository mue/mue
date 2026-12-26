import { expect, test, type Locator, type Page } from '@playwright/test';

import { openWith, ready } from '../helpers';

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

test('the page waits for the old one to fade, and ends up on the last tab chosen', async ({
  page,
}) => {
  await openWith(page, ready, '#/settings/general');

  const tab = (name: string) => page.locator('.modalSidebar').getByRole('button', { name });
  const content = page.locator('.modalTabContent');

  await expect(page.getByRole('heading', { name: 'General', level: 1 })).toBeVisible();

  await tab('Appearance').click();
  await tab('Background').click();
  await tab('General').click();

  await expect(page.getByRole('heading', { name: 'General', level: 1 })).toBeVisible();
  await expect(content).toHaveCSS('opacity', '1');
  await expect(content.getByText('Tab name')).toBeVisible();

  await tab('Appearance').click();
  await expect(page.getByRole('heading', { name: 'Appearance', level: 1 })).toBeVisible();
  await expect(content).toHaveCSS('opacity', '1');
});

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`going back returns to the same place on the page, with motion: ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await openWith(page, ready, '#/settings/background');

    const content = page.locator('.modalTabContent');
    const scrolled = () => content.evaluate((element) => Math.round(element.scrollTop));

    await content.getByRole('button', { name: 'Photo information' }).scrollIntoViewIfNeeded();

    const before = await scrolled();

    expect(before).toBeGreaterThan(0);

    await content.getByRole('button', { name: 'Photo information' }).click();
    await expect(page.getByRole('heading', { name: 'Photo information', level: 1 })).toBeVisible();
    await expect.poll(scrolled).toBe(0);

    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Background', level: 1 })).toBeVisible();
    await expect.poll(scrolled).toBe(before);

    await page.locator('.modalSidebar').getByRole('button', { name: 'General' }).click();
    await expect.poll(scrolled).toBe(0);
  });
}

test('a tab chosen just as another one opens is the one that ends up open', async ({ page }) => {
  await page.addInitScript(() => {
    const later = window.setTimeout.bind(window);

    const choose = () => {
      const next = document.querySelector<HTMLElement>('[data-choose-next]');

      next?.removeAttribute('data-choose-next');
      next?.click();
    };

    const andChoose = (run: TimerHandler, delay?: number) => {
      return later(() => {
        if (typeof run === 'function') {
          run();
        }

        choose();
      }, delay);
    };

    Object.assign(window, { setTimeout: andChoose });
  });

  await openWith(page, ready, '#/settings/background');

  const tab = (name: string) => page.locator('.modalSidebar').getByRole('button', { name });

  await expect(page.getByRole('heading', { name: 'Background', level: 1 })).toBeVisible();
  await page.waitForTimeout(1000);

  await tab('General').evaluate((general) => {
    const appearance = general.previousElementSibling as HTMLElement;

    appearance.click();
    queueMicrotask(() => general.setAttribute('data-choose-next', ''));
  });

  await expect(tab('General')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { name: 'General', level: 1 })).toBeVisible();
});
