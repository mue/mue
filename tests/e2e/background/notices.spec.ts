import { expect, test, type Locator } from '@playwright/test';

import { openWith, ready, stored } from '../helpers';

const edgesOf = async (locator: Locator) => {
  const box = (await locator.boundingBox())!;

  return { top: box.y, bottom: box.y + box.height };
};

test('the messages about packs stay above the photo information', async ({ page }) => {
  await openWith(page, { ...ready, offlineMode: 'false' });
  await expect.poll(() => stored(page, 'state:app')).toBeTruthy();

  await page.evaluate((state) => localStorage.setItem('state:app', JSON.stringify(state)), {
    ...(await stored(page, 'state:app')),
    defaultPacksPending: false,
  });

  await page.reload();

  const photos = page.getByRole('button', { name: 'Browse photo packs' });
  const quotes = page.getByRole('button', { name: 'Browse quote packs' });
  const info = page.getByRole('complementary', { name: 'Photo information' });

  const covered = async () => {
    const { top } = await edgesOf(info);
    const bottoms = await Promise.all([photos, quotes].map(async (one) => edgesOf(one)));

    return bottoms.some(({ bottom }) => bottom > top);
  };

  await expect(photos).toBeVisible();
  await expect(info).toBeVisible();
  await expect.poll(covered).toBe(false);

  await info.hover();
  await expect.poll(covered).toBe(false);
});
