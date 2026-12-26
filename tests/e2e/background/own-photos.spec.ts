import { readFile } from 'node:fs/promises';

import { expect, test, type Page } from '@playwright/test';

import { openWith, ready, stored } from '../helpers';

const SOURCE = '#/settings/background/source';

const own = { ...ready, backgroundType: 'custom' };

const GIF = Buffer.concat([
  Buffer.from(
    'R0lGODlhAQABAPAAAP8AAP///yH5BAEAAAAALAAAAAABAAEAAAICRAEAIfkEAQAAAAAsAAAAAAEAAQAAAgJEAQA7',
    'base64',
  ),
  Buffer.alloc(3 * 1024 * 1024),
]);

const picture = async (page: Page, width: number, height: number, holes = false) => {
  const encoded = await page.evaluate(
    async ([wide, high, clear]) => {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d')!;

      canvas.width = wide;
      canvas.height = high;

      const pixels = context.createImageData(wide, high);

      for (let index = 0; index < pixels.data.length; index += 4) {
        const shade = (index / 4 / wide) % 200;

        pixels.data[index] = shade + Math.random() * 40;
        pixels.data[index + 1] = shade / 2 + Math.random() * 40;
        pixels.data[index + 2] = 90;
        pixels.data[index + 3] = clear && index < pixels.data.length / 4 ? 0 : 255;
      }

      context.putImageData(pixels, 0, 0);
      return canvas.toDataURL(clear ? 'image/png' : 'image/jpeg', 0.95).split(',')[1]!;
    },
    [width, height, holes] as const,
  );

  return Buffer.from(encoded, 'base64');
};

const plain = (page: Page, colour: string, width = 400, height = 400) => {
  return page
    .evaluate(
      ([fill, wide, high]) => {
        const canvas = document.createElement('canvas');

        canvas.width = wide;
        canvas.height = high;

        const context = canvas.getContext('2d')!;

        context.fillStyle = fill;
        context.fillRect(0, 0, wide, high);
        return canvas.toDataURL().split(',')[1]!;
      },
      [colour, width, height] as const,
    )
    .then((encoded) => Buffer.from(encoded, 'base64'));
};

const upload = (page: Page, files: { name: string; mimeType: string; buffer: Buffer }[]) => {
  return page.locator('input[type="file"][multiple]').setInputFiles(files);
};

const images = (page: Page) => {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open('MueCustomBackgrounds');

      request.onsuccess = () => resolve(request.result);
    });

    type Stored = Blob | { buffer: ArrayBuffer; type: string };

    const all = await new Promise<{ name: string; file: Stored; dimensions: object }[]>(
      (resolve) => {
        const request = db.transaction('backgrounds').objectStore('backgrounds').getAll();

        request.onsuccess = () => resolve(request.result);
      },
    );

    db.close();

    return Promise.all(
      all.map(async ({ name, file: kept, dimensions }) => {
        const file = kept instanceof Blob ? kept : new Blob([kept.buffer], { type: kept.type });
        const bitmap = await createImageBitmap(file);
        const canvas = new OffscreenCanvas(1, 1);
        const context = canvas.getContext('2d')!;

        context.drawImage(bitmap, 0, 0);

        return {
          name,
          dimensions,
          size: file.size,
          type: file.type,
          width: bitmap.width,
          height: bitmap.height,
          alpha: context.getImageData(0, 0, 1, 1).data[3],
        };
      }),
    );
  });
};

const shown = (page: Page) => page.locator('#backgroundImage');

const colourShown = (page: Page) => {
  return page.evaluate(async () => {
    const element = document.getElementById('backgroundImage');
    const [, address] = /url\("(.+?)"\)/.exec(element?.style.backgroundImage ?? '') ?? [];

    if (!address) {
      return null;
    }

    const image = new Image();

    image.src = address;
    await image.decode();

    const context = new OffscreenCanvas(1, 1).getContext('2d')!;

    context.drawImage(image, 0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).join();
  });
};

test('keeps photos sharp, animations whole and holes see-through', async ({ page }) => {
  test.slow();
  await openWith(page, own, SOURCE);
  await expect(page.getByText('No custom images')).toBeVisible();

  const buffer = await picture(page, 5000, 3000);

  await upload(page, [{ name: 'photo.jpg', mimeType: 'image/jpeg', buffer }]);
  await expect(page.getByText(/^3840 × 2304/)).toBeVisible({ timeout: 20_000 });

  await upload(page, [{ name: 'moving.gif', mimeType: 'image/gif', buffer: GIF }]);
  await expect(page.getByRole('button', { name: 'moving.gif', exact: true })).toBeVisible();

  const holes = await picture(page, 1600, 1200, true);

  await upload(page, [{ name: 'holes.png', mimeType: 'image/png', buffer: holes }]);
  await expect(page.getByRole('button', { name: 'holes.png', exact: true })).toBeVisible({
    timeout: 20_000,
  });

  const [photo, moving, clear] = await images(page);

  expect(buffer.length).toBeGreaterThan(3 * 1024 * 1024);
  expect(photo).toMatchObject({ width: 3840, height: 2304, type: 'image/jpeg' });
  expect(photo!.size).toBeGreaterThan(1024 * 1024);
  expect(moving).toMatchObject({ size: GIF.length, type: 'image/gif' });
  expect(holes.length).toBeGreaterThan(2 * 1024 * 1024);
  expect(clear).toMatchObject({ width: 1600, height: 1200, alpha: 0 });
  expect(clear!.size).toBeLessThan(holes.length);

  await page.reload();
  await expect(shown(page)).toBeAttached();
});

test('shows photos an earlier version stored as text, and turns them into files', async ({
  page,
}) => {
  await openWith(page, own);

  const green = (await plain(page, '#00ff00')).toString('base64');

  await page.evaluate(async (encoded) => {
    const request = indexedDB.open('MueCustomBackgrounds', 1);

    request.onupgradeneeded = () => {
      request.result
        .createObjectStore('backgrounds', { keyPath: 'id', autoIncrement: true })
        .createIndex('url', 'url');
    };

    await new Promise<void>((resolve) => {
      request.onsuccess = () => {
        const change = request.result.transaction('backgrounds', 'readwrite');

        change.objectStore('backgrounds').add({
          url: `data:image/png;base64,${encoded}`,
          name: 'Old',
          folder: 'Kept',
        });

        change.oncomplete = () => {
          request.result.close();
          resolve();
        };
      };
    });
  }, green);

  await page.reload();
  await expect.poll(() => colourShown(page)).toBe('0,255,0');
  await expect.poll(async () => (await images(page))[0]?.type).toBe('image/png');
  await page.reload();
  await expect.poll(() => colourShown(page)).toBe('0,255,0');

  await page.goto(`/${SOURCE}`);
  await expect(page.getByText(/^Kept · 400 × 400/)).toBeVisible();
});

test('offers to put uploaded images in a backup, and brings them back', async ({ page }) => {
  await openWith(page, own, SOURCE);
  await expect(page.getByText('No custom images')).toBeVisible();

  await upload(page, [
    { name: 'red.png', mimeType: 'image/png', buffer: await plain(page, '#ff0000') },
  ]);

  await expect(page.getByRole('button', { name: 'red.png', exact: true })).toBeVisible();
  await page.goto('/#/settings/general');
  await page.getByRole('button', { name: 'Export' }).click();

  const dialog = page.getByRole('dialog', { name: 'Export a backup' });

  await expect(dialog.getByText(/^1 image, [\d.]+ KB$/)).toBeVisible();
  await expect(dialog.getByRole('switch')).toBeChecked();

  const download = page.waitForEvent('download');

  await dialog.getByRole('button', { name: 'Export' }).click();

  const buffer = await readFile(await (await download).path());

  await expect(dialog).toHaveCount(0);
  expect(JSON.parse(buffer.toString()).backgrounds).toHaveLength(1);

  const load = () => {
    return page
      .locator('#file-input')
      .setInputFiles({ name: 'mue.json', mimeType: 'application/json', buffer });
  };

  await load();
  await expect(page.getByText('Settings imported').first()).toBeVisible();
  await expect.poll(async () => (await images(page)).length).toBe(1);

  await page.goto(`/${SOURCE}`);
  await page.getByRole('button', { name: 'More: red.png' }).click();
  await page.getByRole('menuitem', { name: 'Remove' }).click();
  await expect.poll(async () => (await images(page)).length).toBe(0);

  await page.goto('/#/settings/general');
  await load();
  await expect.poll(async () => (await images(page)).length).toBe(1);
  await expect.poll(() => colourShown(page)).toBe('255,0,0');
  await page.locator('[data-front="true"]').getByRole('button', { name: 'Undo' }).click();
  await expect.poll(async () => (await images(page)).length).toBe(0);
});

test('follows light and dark in an open tab, with a folder for each', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openWith(page, { ...own, theme: 'auto', backgroundFrequency: 'day' }, SOURCE);
  await expect(page.getByText('No custom images')).toBeVisible();

  for (const [folder, colour] of [
    ['Day', '#ffff00'],
    ['Night', '#0000ff'],
  ] as const) {
    const buffer = await plain(page, colour);

    await upload(page, [
      { name: `${folder} 1.png`, mimeType: 'image/png', buffer },
      { name: `${folder} 2.png`, mimeType: 'image/png', buffer },
    ]);

    const dialog = page.getByRole('dialog', { name: 'Tag images' });

    await dialog.getByRole('textbox', { name: 'Folder name' }).fill(folder);
    await dialog.getByRole('button', { name: 'Continue' }).click();

    await expect(
      page.getByRole('button', { name: `${folder} 2.png`, exact: true }),
    ).toHaveAttribute('aria-current', 'true');
  }

  await page.goto('/#/settings/background');
  await page.getByRole('radio', { name: 'Light and dark' }).check({ force: true });

  for (const [slot, folder] of [
    ['Light', 'Day'],
    ['Dark', 'Night'],
  ] as const) {
    await page.getByRole('combobox', { name: slot, exact: true }).click();
    await page.getByRole('option', { name: folder }).click();
  }

  await expect.poll(() => colourShown(page)).toBe('255,255,0');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => colourShown(page)).toBe('0,0,255');
  await page.reload();
  await expect.poll(() => colourShown(page)).toBe('0,0,255');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect.poll(() => colourShown(page)).toBe('255,255,0');
});

test('fits a whole photo on the screen, over its own colours', async ({ page }) => {
  await openWith(page, own, SOURCE);
  await expect(page.getByText('No custom images')).toBeVisible();

  await upload(page, [
    { name: 'tall.png', mimeType: 'image/png', buffer: await plain(page, '#ff0000', 300, 900) },
  ]);

  await expect(shown(page)).toHaveCSS('background-size', 'cover');
  await page.goto('/#/settings/background');
  await page.getByRole('radio', { name: 'Fit', exact: true }).check({ force: true });

  await expect(shown(page)).toHaveCSS('background-size', 'contain');
  await expect(shown(page).locator('..')).toHaveCSS('background-image', /^url\("data:image\/png/);
  await expect.poll(() => stored(page, 'settings:background')).toMatchObject({ fit: 'fit' });
  await page.reload();
  await expect(shown(page)).toHaveCSS('background-size', 'contain');
});
