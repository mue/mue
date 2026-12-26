import { expect, test, type Page } from '@playwright/test';

import { openWith, ready } from '../helpers';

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

test('leaves the column again once a shorter quote gives the widgets room', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await openWith(page, ready);

  const widgets = page.locator('#widgets');
  const quote = widgets.locator('[data-widget="quote"]');
  const top = async () => (await quote.boundingBox())?.y ?? 0;

  await expect(quote).toBeVisible();
  await expect(widgets).not.toHaveCSS('overflow-y', 'auto');

  const before = await top();

  await quote.evaluate((element) => element.style.setProperty('min-height', '500px'));
  await expect(widgets).toHaveCSS('overflow-y', 'auto');

  await quote.evaluate((element) => element.style.removeProperty('min-height'));
  await expect(widgets).not.toHaveCSS('overflow-y', 'auto');
  await expect.poll(async () => Math.abs((await top()) - before)).toBeLessThan(2);
});

test('leaves the column when a quote gets shorter just as it starts', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await openWith(page, ready);

  const widgets = page.locator('#widgets');
  const quote = widgets.locator('[data-widget="quote"]');

  await expect(quote).toBeVisible();

  await quote.evaluate((element) => {
    const container = document.getElementById('widgets')!;

    return new Promise<void>((resolve) => {
      const observer = new MutationObserver(() => {
        if (getComputedStyle(container).overflowY === 'auto') {
          observer.disconnect();
          element.style.removeProperty('min-height');
          resolve();
        }
      });

      observer.observe(container, { attributes: true, attributeFilter: ['class'] });
      element.style.setProperty('min-height', '500px');
    });
  });

  await expect(widgets).not.toHaveCSS('overflow-y', 'auto');
});

test('keeps the tabs of a page out of what scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await openWith(page, ready, '#/settings/widgets');

  const tabs = page.getByRole('tablist');

  await expect(tabs).toBeVisible();
  await expect(page.locator('.modalTabContent').getByRole('tablist')).toHaveCount(0);

  await page.getByRole('tab', { name: 'Add a widget' }).click();
  await expect(page.getByRole('tabpanel', { name: 'Add a widget' })).toBeVisible();
});

test('shows every part of Discover on a phone without scrolling sideways', async ({ page }) => {
  await page.route('https://muetab.com/marketplace**', (route) => {
    return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' });
  });

  await page.setViewportSize({ width: 390, height: 700 });
  await openWith(page, ready);
  await page.evaluate(() => (location.hash = '#/discover/all'));

  const tabs = page.getByRole('navigation', { name: 'Discover' }).getByRole('button');

  await expect(tabs).toHaveCount(7);

  for (const tab of await tabs.all()) {
    await expect(tab).toBeInViewport({ ratio: 1 });
  }
});
