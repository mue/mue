import { expect, test, type Page } from '@playwright/test';

import shelf from '../fixtures/shelf.json' with { type: 'json' };
import { openWith, ready, stored } from '../helpers';

const online = { ...ready, offlineMode: 'false' };

const packs = ['One', 'Two', 'Three'].map((name) => ({
  id: name.toLowerCase(),
  name,
  type: 'quotes',
  author: 'Ada',
  version: '1.0.0',
  sideload: true,
  quotes: [{ quote: 'Hello', author: 'Ada' }],
}));

async function openLibrary(page: Page, language: string) {
  await openWith(page, { ...ready, language });
  await expect.poll(() => stored(page, 'state:app')).toBeTruthy();

  await page.evaluate((installed) => {
    localStorage.setItem('library:installed', JSON.stringify(installed));
    location.hash = '#/library/added';
  }, packs);

  await page.reload();
}

async function openShelf(page: Page) {
  await page.route('https://marketplace-data.muetab.com/**', (route) => {
    return route.request().url().endsWith('/shelf/widgets.json')
      ? route.fulfill({ json: shelf })
      : route.fulfill({ status: 404, body: '' });
  });

  await openWith(page, online, '#/settings/widgets/add');
}

test('lays out tabs, cards and menus from right to left', async ({ page }) => {
  await openLibrary(page, 'ar');

  const toggle = page.locator('#modal [role="switch"]').first();

  await expect(toggle).toBeVisible();

  const track = (await toggle.boundingBox())!;
  const thumb = (await toggle.locator('span').boundingBox())!;

  expect(thumb.x).toBeGreaterThanOrEqual(track.x);
  expect(thumb.x + thumb.width).toBeLessThanOrEqual(track.x + track.width);

  await page.evaluate(() => (location.hash = '#/settings/widgets'));

  const tabs = page.locator('#modal [role="tablist"]');

  await expect(tabs).toHaveCSS('direction', 'rtl');

  const list = (await tabs.boundingBox())!;
  const tab = (await tabs.getByRole('tab').first().boundingBox())!;

  expect(list.x + list.width - (tab.x + tab.width)).toBeLessThan(40);
});

test('keeps the keyboard’s place between pages, and gives it back on closing', async ({ page }) => {
  await openWith(page, ready);

  const settings = page.locator('[data-widget="settingsButton"] button');

  await settings.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#modal')).toBeFocused();

  await page.getByRole('button', { name: 'General', exact: true }).click();

  const shortcuts = page.getByRole('button', { name: 'Keyboard shortcuts', exact: true });

  await shortcuts.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Keyboard shortcuts', level: 1 })).toBeFocused();

  await page.getByRole('button', { name: 'Back', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(shortcuts).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(page.locator('#modal')).toHaveCount(0);
  await expect(settings).toBeFocused();
});

test('moves on to the next pack when one is removed', async ({ page }) => {
  await openLibrary(page, 'en_GB');

  const more = page.getByRole('button', { name: /^More: / });

  await expect(more).toHaveCount(3);
  await more.first().focus();
  await page.keyboard.press('Enter');
  await page.getByRole('menuitem', { name: 'Remove' }).press('Enter');
  await expect(more).toHaveCount(2);
  await expect(page.locator('#modal li button:focus')).toHaveCount(1);
});

test('names a dialog after what it is about, and returns to the card', async ({ page }) => {
  await openShelf(page);

  const add = page.getByRole('button', { name: 'Add Fact', exact: true });
  const dialog = page.getByRole('dialog', { name: 'Add “Fact”?' });

  await add.focus();
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('heading', { name: 'Add “Fact”?' })).toHaveCount(1);
  await expect(page.locator('#widgets')).toHaveAttribute('aria-hidden', 'true');

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(add).toBeFocused();
  await expect(page.locator('#modal')).toBeVisible();
});

test('reaches the settings of any widget in the editor without a mouse', async ({ page }) => {
  await openWith(page, ready, '#/edit');

  const greeting = page.getByRole('button', { name: 'Greeting', exact: true });
  const panel = page.locator('[data-editor-panel]');

  await expect(greeting).toBeVisible();
  await page.keyboard.press('Tab');

  while (!(await greeting.evaluate((box) => box === document.activeElement))) {
    await page.keyboard.press('Tab');
  }

  await expect(panel.getByRole('heading', { name: 'Greeting' })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(panel.locator('[data-panel-body]')).toBeFocused();

  await page.keyboard.press('Shift+Tab');
  await expect(greeting).toBeFocused();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('shows the open Discover tab, however far along it is', async ({ page }) => {
    await page.route('https://marketplace-data.muetab.com/**', (route) => {
      return route.fulfill({ json: [] });
    });

    await openWith(page, online, '#/discover/themes');
    await expect(page.locator('#modal nav [aria-current]').last()).toBeVisible();

    await expect(
      page.getByRole('navigation', { name: 'Discover' }).getByRole('button', { name: 'Themes' }),
    ).toBeInViewport({ ratio: 1 });
  });

  test('keeps the list of widgets to add on the screen', async ({ page }) => {
    await openWith(page, ready);
    await expect(page.locator('.clock')).toBeVisible();
    await page.mouse.click(120, 700, { button: 'right' });
    await page.getByRole('menuitem', { name: 'Add a widget' }).click();

    const item = page.getByRole('menuitem', { name: 'World clock' });

    await expect(item).toBeInViewport({ ratio: 1 });
  });
});

test.describe('on a tablet', () => {
  test.use({ viewport: { width: 768, height: 1024 } });

  test('shows the whole name of every widget to add', async ({ page }) => {
    await openWith(page, ready, '#/settings/widgets/add');

    const names = page.locator('#modal li h3');

    await expect(names.first()).toBeVisible();

    const cut = await names.evaluateAll((headings) => {
      return headings
        .filter((heading) => heading.scrollWidth > heading.clientWidth)
        .map((heading) => heading.textContent);
    });

    expect(cut).toEqual([]);
  });
});

test.describe('zoomed to 200%', () => {
  test.use({ viewport: { width: 640, height: 360 } });

  test('keeps the greeting clear of the search bar, and dialogs on the screen', async ({
    page,
  }) => {
    const quote = 'Give up on being perfect and start working on becoming yourself.';

    await openWith(page, {
      ...ready,
      quoteType: 'custom',
      customQuote: JSON.stringify([{ quote, author: 'Anna Quindlen' }]),
    });

    const search = page.locator('[data-widget="search"]');
    const greeting = page.locator('[data-widget="greeting"]');

    await expect(greeting).toBeVisible();

    await expect
      .poll(async () => {
        const above = (await search.boundingBox())!;

        return (await greeting.boundingBox())!.y - (above.y + above.height);
      })
      .toBeGreaterThanOrEqual(0);

    await page.locator('body').press('?');

    const change = page.getByRole('button', { name: 'Change keyboard shortcuts' });

    await change.scrollIntoViewIfNeeded();
    await expect(change).toBeInViewport({ ratio: 1 });
  });
});
