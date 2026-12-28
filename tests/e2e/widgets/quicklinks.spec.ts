import { expect, test, type Page } from '@playwright/test';

import { openWith, ready, reloadWithWidgets } from '../helpers';

const SITE = 'https://example.com/';

const withLinks = (settings: Record<string, string> = {}, amount = 1) => ({
  ...ready,
  greeting: 'false',
  time: 'false',
  quote: 'false',
  quicklinksenabled: 'true',
  quicklinks_layoutMode: 'grid',
  quicklinks: JSON.stringify(
    Array.from({ length: amount }, (_, index) => ({
      name: `Link ${index + 1}`,
      url: SITE,
      key: String(index),
    })),
  ),
  ...settings,
});

const mockSite = (page: Page) => {
  return page.route(SITE, (route) => {
    return route.fulfill({ contentType: 'text/html', body: '<title>Followed</title>' });
  });
};

for (const zoomQuicklinks of ['100', '200']) {
  test(`opens a link from its icon but not from beside it at ${zoomQuicklinks}%`, async ({
    page,
  }) => {
    await mockSite(page);
    await openWith(page, withLinks({ zoomQuicklinks }));

    const widget = page.locator('#widgets [data-widget="quicklinks"]');
    const link = widget.getByRole('link');
    const cell = (await link.locator('..').boundingBox())!;
    const area = (await link.boundingBox())!;
    const icon = (await link.locator('> *').boundingBox())!;
    const middle = area.y + area.height / 2;

    expect(icon.x - area.x).toBeCloseTo(5, 0);
    expect(area.width - icon.width).toBeCloseTo(10, 0);
    expect(area.height - icon.height).toBeCloseTo(10, 0);
    expect(area.x + area.width / 2).toBeCloseTo(cell.x + cell.width / 2, 0);

    await page.mouse.click(area.x - 6, middle);
    await expect(page).toHaveURL(/localhost/);

    await page.mouse.click(area.x - 6, middle, { button: 'right' });
    await expect(page.getByRole('menuitem', { name: 'Duplicate' })).toBeVisible();
    await page.keyboard.press('Escape');

    await page.mouse.dblclick(area.x - 6, middle);
    await expect(page).toHaveURL(/#\/edit\/quicklinks$/);
    await page.getByRole('complementary').getByRole('button', { name: 'Close' }).click();
    await expect(page).not.toHaveURL(/#\/edit/);

    await link.click();
    await expect(page).toHaveURL(SITE);
  });
}

const shownApps = (amount: number, settings: Record<string, string> = {}) => ({
  ...ready,
  appsEnabled: 'true',
  applinks: JSON.stringify(
    Array.from({ length: amount }, (_, index) => ({
      name: `App ${index + 1}`,
      url: `${SITE}${index}`,
      key: String(index),
    })),
  ),
  ...settings,
});

test('turns apps from 7.x into a button that opens on hover', async ({ page }) => {
  await openWith(page, shownApps(5));

  const button = page.getByRole('button', { name: 'Quick links', exact: true });
  const popup = page.getByRole('dialog', { name: 'Quick links', exact: true });
  const refresh = page.locator('[data-widget="refresh"]');

  await expect(page.locator('#widgets .navbarButton')).toHaveCount(3);
  await expect(page.getByRole('button', { name: 'Apps' })).toHaveCount(0);

  const row = (await refresh.boundingBox())!;
  const box = (await button.boundingBox())!;

  expect(box.y).toBeCloseTo(row.y, 0);
  expect(row.x - box.x - box.width).toBeCloseTo(8, 0);

  await button.hover();
  await expect(popup.getByRole('link')).toHaveCount(5);
  await popup.getByRole('link').last().hover();
  await page.waitForTimeout(400);
  await expect(popup).toBeVisible();
  await page.mouse.move(400, 600);
  await expect(popup).toHaveCount(0);

  await button.hover();
  await popup.getByRole('button', { name: 'Pin' }).click();
  await page.mouse.move(400, 600);
  await page.reload();
  await expect(popup).toBeVisible();

  await page.goto('/#/edit/quicklinks-apps');
  await expect(page.getByRole('complementary', { name: 'Edit layout' })).toBeVisible();
  await expect(popup).toHaveCount(0);

  await page.goto('/#/settings/widgets/navbar');
  await expect(page).toHaveURL(/#\/settings\/widgets$/);
});

test('keeps hidden apps in quick links settings without showing them', async ({ page }) => {
  await openWith(page, { ...withLinks(), ...shownApps(3), appsEnabled: 'false' });

  const links = page.locator('#widgets .quicklinkscontainer a');

  await expect(links).toHaveCount(1);
  await expect(page.locator('.quicklinks-button')).toHaveCount(0);

  await page.goto('/#/settings/widgets/quicklinks');

  const settings = page.locator('#modal');

  await expect(settings).toContainText('Add your 3 saved links');
  await settings.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(links).toHaveCount(4);
  await expect(settings.getByText('Links from Apps')).toHaveCount(0);
});

test('works from the keyboard', async ({ page }) => {
  await openWith(page, shownApps(6));

  const button = page.getByRole('button', { name: 'Quick links', exact: true });
  const popup = page.getByRole('dialog');
  const link = (index: number) => popup.getByRole('link').nth(index - 1);

  await button.focus();
  await expect(popup).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(link(1)).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(link(2)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(link(6)).toBeFocused();
  await page.keyboard.press('Home');
  await expect(link(1)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(popup).toHaveCount(0);
  await expect(button).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(link(1)).toBeFocused();
  await page.keyboard.press('End');
  await page.keyboard.press('Tab');
  await expect(popup).toHaveCount(0);
  await expect(button).not.toBeFocused();
});

test('stays on screen at every edge and offers to add links when empty', async ({ page }) => {
  await openWith(page, shownApps(30));

  const button = page.locator('.quicklinks-button button');
  const popup = page.getByRole('dialog');

  const setWidget = (changes: { position?: object; links?: object[] }) => {
    return reloadWithWidgets(page, (items) => {
      return items.map((item) => {
        return item.id === 'quicklinks-apps'
          ? {
              ...item,
              ...(changes.position && { position: changes.position }),
              settings: { ...item.settings, ...(changes.links && { links: changes.links }) },
            }
          : item;
      });
    });
  };

  for (const anchor of ['top-left', 'left', 'right', 'bottom', 'bottom-right']) {
    await setWidget({ position: { anchor, x: 0, y: 0 } });
    await button.click();

    await expect(popup).toBeVisible();

    const box = (await popup.boundingBox())!;

    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(1280);
    expect(box.y + box.height).toBeLessThanOrEqual(720);
  }

  await setWidget({ links: [] });
  await button.click();
  await popup.getByRole('button', { name: 'Add link' }).click();
  await expect(page).toHaveURL(/#\/settings\/widgets\/quicklinks-apps$/);
});

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true });

  test('opens and closes inside a group with taps', async ({ page }) => {
    await openWith(page, shownApps(4));

    await reloadWithWidgets(page, (items) => [
      ...items.map((item) => {
        return item.id === 'quicklinks-apps'
          ? { ...item, position: null, column: 'group-1' }
          : item;
      }),
      {
        id: 'group-1',
        type: 'group',
        position: { anchor: 'left', x: 40, y: 0 },
        width: null,
        height: null,
        settings: { background: 'glass' },
      },
    ]);

    const button = page.locator('.widget-group .quicklinks-button button');
    const popup = page.getByRole('dialog');

    await button.tap();
    await expect(popup.getByRole('link')).toHaveCount(4);
    await button.tap();
    await expect(popup).toHaveCount(0);
    await button.tap();
    await expect(popup).toBeVisible();
    await page.waitForTimeout(200);
    await page.touchscreen.tap(1000, 600);
    await expect(popup).toHaveCount(0);
  });
});

for (const [path, control] of [
  ['appearance', 'Grid columns'],
  ['display', 'Open in new tab'],
  ['organisation', 'Groups'],
  ['sync', 'Automatic sync'],
] as const) {
  test(`opens the ${path} page of quick links settings`, async ({ page }) => {
    await openWith(page, withLinks(), `#/settings/widgets/quicklinks/${path}`);
    await expect(page.getByRole('dialog').getByText(control, { exact: true })).toBeVisible();
  });
}

test('grows icons near the pointer like a dock without moving them', async ({ page }) => {
  await openWith(page, withLinks({}, 5));

  const links = page.locator('.quicklinkscontainer a');
  const widths = () => {
    return page
      .locator('.quicklinkscontainer [data-dock]')
      .evaluateAll((icons) => icons.map((icon) => icon.getBoundingClientRect().width));
  };

  await expect(links).toHaveCount(5);

  const resting = await widths();
  const places = await links.evaluateAll((all) =>
    all.map((link) => link.getBoundingClientRect().x),
  );

  await links.nth(2).hover({ position: { x: 20, y: 12 } });
  await expect.poll(async () => (await widths())[2]! / resting[2]!).toBeGreaterThan(1.27);

  const near = await widths();

  expect(near[1]).toBeGreaterThan(resting[1]!);
  expect(near[1]).toBeLessThan(near[2]!);
  expect(near[0]).toBeLessThan(near[1]!);
  expect(await links.evaluateAll((all) => all.map((a) => a.getBoundingClientRect().x))).toEqual(
    places,
  );

  const pill = page.getByRole('button', { name: 'Move Quick links' });

  await links.first().hover();
  await expect(pill).toBeVisible();
  await expect.poll(async () => (await widths())[0]! / resting[0]!).toBeGreaterThan(1.27);

  const icon = (await page.locator('[data-dock]').first().boundingBox())!;
  const handle = (await pill.boundingBox())!;

  expect(handle.y + handle.height).toBeLessThanOrEqual(icon.y);

  await page.mouse.move(5, 300);
  await expect.poll(widths).toEqual(resting);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await links.nth(2).hover();
  await page.waitForTimeout(300);
  expect(await widths()).toEqual(resting);
});
