import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { openWith, ready, stored } from '../helpers';

const picture = readFileSync('src/assets/icon.png');

const pack = {
  id: 'wise',
  name: 'Wise words',
  type: 'quotes',
  quotes: ['Ada Lovelace', 'Alan Turing', 'Grace Hopper'].map((author) => ({
    quote: `By ${author}`,
    author,
  })),
};

test('a new tab has its author and their picture ready', async ({ page }) => {
  const pictures: string[] = [];

  await openWith(page, {
    ...ready,
    offlineMode: 'false',
    quote: 'true',
    installed: JSON.stringify([pack]),
  });

  await page.route(/wikidata\.org|commons\.wikimedia\.org|portraits\.example/, async (route) => {
    const url = new URL(route.request().url());
    const { searchParams } = url;

    if (url.hostname === 'portraits.example') {
      pictures.push(url.href);

      return route.fulfill({
        body: picture,
        contentType: 'image/png',
        headers: { 'cache-control': 'max-age=3600' },
      });
    }

    if (searchParams.get('action') === 'wbsearchentities') {
      return route.fulfill({ json: { search: [{ id: `Q${searchParams.get('search')}` }] } });
    }

    if (searchParams.get('action') === 'query') {
      const file = searchParams.get('titles')!.replace('File:', '');
      const thumburl = `https://portraits.example/${encodeURIComponent(file)}`;

      return route.fulfill({ json: { query: { pages: { 1: { imageinfo: [{ thumburl }] } } } } });
    }

    const id = searchParams.get('ids')!;

    return route.fulfill({
      json: {
        entities: {
          [id]: {
            claims: {
              P31: [{ mainsnak: { datavalue: { value: { id: 'Q5' } } } }],
              P18: [{ mainsnak: { datavalue: { value: `${id}.png` } } }],
            },
            descriptions: { en: { value: `known as ${id.slice(1)}` } },
          },
        },
      },
    });
  });

  await page.reload();

  const next = async () => (await stored(page, 'state:quote:prepared'))?.author as string;

  await expect.poll(next).toBeTruthy();

  const author = await next();

  await expect.poll(() => pictures.join()).toContain(encodeURIComponent(author));

  await page.route(/wikidata\.org|commons\.wikimedia\.org/, (route) => route.abort());
  await page.reload();

  const info = page.locator('[data-widget="quoteInfo"]');

  await expect(info).toContainText(author);
  await expect(info).toContainText(`Known as ${author}`);
  await expect(info.locator('img')).toHaveAttribute('src', new RegExp(encodeURIComponent(author)));
});
