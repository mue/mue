import { expect, test, type Page } from '@playwright/test';

import { openWith, ready } from './helpers';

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
