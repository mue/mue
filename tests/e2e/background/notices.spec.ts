import { expect, type Locator, test } from '@playwright/test';

import { openWith, ready, stored } from '../helpers';

const overlaps = async (one: Locator, other: Locator) => {
  const [a, b] = await Promise.all([one.boundingBox(), other.boundingBox()]);

  return (
    a!.x < b!.x + b!.width &&
    b!.x < a!.x + a!.width &&
    a!.y < b!.y + b!.height &&
    b!.y < a!.y + a!.height
  );
};

test('one pinned message about missing packs keeps out of the way', async ({ page }) => {
  test.slow();

  await openWith(page, { ...ready, offlineMode: 'false' });
  await expect.poll(() => stored(page, 'state:app')).toBeTruthy();

  await page.evaluate((state) => localStorage.setItem('state:app', JSON.stringify(state)), {
    ...(await stored(page, 'state:app')),
    defaultPacksPending: false,
  });

  await page.reload();

  const message = page.getByRole('listitem').filter({ hasText: 'No photo or quote packs' });
  const info = page.getByRole('complementary', { name: 'Photo information' });

  await expect(message.getByRole('button', { name: 'Discover more' })).toBeVisible();
  await expect(info).toBeVisible();
  await expect.poll(() => overlaps(message, info)).toBe(false);

  await page.setViewportSize({ width: 800, height: 720 });
  await expect.poll(() => overlaps(message, info)).toBe(false);

  await page.evaluate(() => (location.hash = '#/settings'));
  await expect(message).toHaveCount(0, { timeout: 20_000 });

  await page.evaluate(() => (location.hash = '#/'));
  await expect(message).toBeVisible();

  await message.getByRole('button', { name: 'Close' }).click();
  await expect(message).toHaveCount(0);
});
