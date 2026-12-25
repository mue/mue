import { expect, test, type Page } from '@playwright/test';

import { openWith, ready } from './helpers';

const CROWDED = ['weather', 'countdown', 'todo', 'pomodoro', 'notes'];

const crowd = async (page: Page) => {
  await openWith(page, ready);

  await page.evaluate((types) => {
    for (const type of types) {
      const key = `settings:${type}`;
      const saved = JSON.parse(localStorage.getItem(key) ?? '{}');

      localStorage.setItem(key, JSON.stringify({ ...saved, enabled: true }));
    }
  }, CROWDED);

  await page.reload();
  await expect(page.locator('#widgets .pomodoro')).toBeVisible();
};

const covered = (page: Page) => {
  return page.evaluate(() => {
    const rects = [...document.querySelectorAll('#widgets [data-widget]')]
      .filter((widget) => !widget.querySelector('[data-widget]') && widget.clientHeight)
      .filter((widget) => getComputedStyle(widget).position !== 'fixed')
      .map((widget) => widget.getBoundingClientRect());

    return rects.some((a, index) => {
      return rects.slice(index + 1).some((b) => {
        return (
          a.left < b.right - 1 &&
          b.left < a.right - 1 &&
          a.top < b.bottom - 1 &&
          b.top < a.bottom - 1
        );
      });
    });
  });
};

test('puts widgets in one scrolling column when a phone has no room for them', async ({ page }) => {
  await crowd(page);

  const place = () => {
    return page.evaluate(() => {
      return JSON.parse(localStorage.getItem('settings:widgets') ?? 'null');
    });
  };

  const before = await place();

  await page.setViewportSize({ width: 390, height: 700 });

  await expect(page.locator('#widgets')).toHaveCSS('overflow-y', 'auto');
  expect(await covered(page)).toBe(false);

  await expect(async () => {
    await page.locator('#widgets .pomodoro').scrollIntoViewIfNeeded();
    await expect(page.locator('#widgets .pomodoro')).toBeInViewport({ ratio: 1, timeout: 500 });
  }).toPass();

  await expect(page.locator('#widgets [data-widget="settingsButton"]')).toBeInViewport();

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator('#widgets')).not.toHaveCSS('overflow-y', 'auto');
  expect(await place()).toEqual(before);
});

test('keeps widgets apart in a small window', async ({ page }) => {
  await crowd(page);
  await page.setViewportSize({ width: 800, height: 600 });
  await expect.poll(() => covered(page)).toBe(false);
});
