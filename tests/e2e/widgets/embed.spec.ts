import { expect, test } from '@playwright/test';

import { openWith, ready } from '../helpers';

test('says when a site refuses to be embedded', async ({ page }) => {
  await page.route('https://refuses.example.com/**', (route) => {
    return route.fulfill({ contentType: 'text/html', body: '<h1>The site</h1>' });
  });

  await openWith(page, { ...ready, offlineMode: 'false' }, '');

  await page.route('**/embed-check', (route) => {
    return route.fulfill({
      json: { refused: true },
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  });

  await page.locator('[data-page]').click({ button: 'right', position: { x: 300, y: 200 } });
  await page.getByRole('menuitem', { name: 'Add a widget' }).click();
  await page.getByRole('menuitem', { name: 'Embed', exact: true }).click();

  const address = page.getByRole('textbox', { name: 'Website address' });

  await address.fill('refuses.example.com');
  await address.press('Enter');
  await expect(page.getByRole('status').getByText("doesn't allow embedding")).toBeVisible();

  await page.evaluate(() => (location.hash = '#/'));

  const embed = page.locator('.custom-widget-iframe');

  await expect(embed).toContainText("refuses.example.com can't be shown here");
  await expect(embed.locator('iframe')).toHaveCount(0);

  await page.screenshot({ path: 'test-results/embed-refused.png' });
  await embed.getByRole('button', { name: 'Show anyway' }).click();
  await expect(embed.locator('iframe')).toHaveCount(1);
});
