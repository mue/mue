import { expect, test, type Page } from '@playwright/test';

import { openWith, ready } from '../helpers';

const collection = (id: string, title: string) => ({
  id,
  title,
  count: 12,
  cover: null,
  colour: '#2f4f4f',
  author: 'Ada',
});

const unsplash = {
  id: 'c0094361594f',
  name: 'unsplash_photos',
  display_name: 'Unsplash Photos',
  type: 'photos',
  author: 'The Mue Authors',
  api_enabled: true,
  api_provider: 'unsplash',
  api_endpoint: 'https://api.muetab.com/v2/images/unsplash',
  settings_schema: [{ key: 'collections', type: 'text', label: 'Collection IDs' }],
};

const customQuote = {
  ...ready,
  quote: 'true',
  quoteType: 'custom',
  customQuote: JSON.stringify([{ quote: 'Look twice', author: 'Ada' }]),
};

async function openUnsplash(page: Page) {
  await openWith(page, { ...ready, offlineMode: 'false', installed: JSON.stringify([unsplash]) });

  await page.route('**/images/unsplash**', (route) => {
    return route.fulfill({
      json: { file: 'https://images.unsplash.com/a', photographer: 'Ada', location: {} },
    });
  });

  await page.route('**/images/unsplash/topics', (route) => {
    return route.fulfill({ json: [{ slug: 'street-photography', title: 'Street Photography' }] });
  });

  await page.route('**/images/unsplash/collections**', (route) => {
    return route.fulfill({ json: [collection('abc', 'Misty forests')] });
  });

  await page.route('**/images/unsplash/collections/*', (route) => {
    const id = new URL(route.request().url()).pathname.split('/').at(-1)!;

    return route.fulfill({
      json: collection(id, id === 'abc' ? 'Misty forests' : 'From a link'),
    });
  });

  await page.evaluate((id) => {
    location.hash = `#/settings/background/source/${id}`;
  }, unsplash.id);
}

test('double-clicking a quote edits it, like any other widget', async ({ page }) => {
  await openWith(page, customQuote);
  await page.locator('#widgets').getByText('Look twice').dblclick();
  await expect(page).toHaveURL(/#\/edit\/quote/);
});

test('Tab stays in settings after changing shortcuts from their list', async ({ page }) => {
  await openWith(page, customQuote);

  await page.locator('#widgets').getByText('Look twice').focus();
  await page.keyboard.press('?');
  await page.getByRole('button', { name: 'Change keyboard shortcuts' }).focus();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('heading', { name: 'Keyboard shortcuts', level: 1 })).toBeVisible();
  await page.waitForTimeout(500);

  for (let press = 0; press < 6; press++) {
    await page.keyboard.press('Tab');

    expect(
      await page.evaluate(() => Boolean(document.activeElement?.closest('[role=dialog]'))),
    ).toBe(true);
  }
});

test('writes a quote of your own from the first page of its settings', async ({ page }) => {
  await openWith(page, { ...ready, quote: 'true' }, '#/settings/widgets/quote');

  await page.getByRole('radio', { name: 'My own quotes' }).check({ force: true });
  await page.getByRole('button', { name: 'My own quotes', exact: true }).click();
  await page.getByRole('textbox', { name: 'Quote', exact: true }).fill('One stop at a time');
  await page.getByRole('button', { name: 'Back', exact: true }).click();

  await expect(page.getByText('1 quote', { exact: true })).toBeVisible();
  await expect(page.locator('#widgets').getByText('One stop at a time')).toBeAttached();
});

test('says where a widget went after adding it, and opens its options', async ({ page }) => {
  await openWith(page, customQuote);

  await page.locator('[data-page]').click({ button: 'right', position: { x: 300, y: 200 } });
  await page.getByRole('menuitem', { name: 'Add a widget' }).click();
  await page.getByRole('menuitem', { name: 'Date', exact: true }).click();

  const date = page.locator('#widgets [data-widget="date"]');

  await expect(date).toHaveCSS('outline-style', 'solid');
  await expect(page.getByText('Date added')).toBeVisible();

  await expect(date).toHaveCSS('outline-style', 'none');
  await expect.poll(() => date.evaluate((element) => element.getAnimations().length)).toBe(0);

  await page.getByRole('button', { name: 'Open options' }).click();
  await expect(page).toHaveURL(/#\/edit\/date/);
});

test('says which engine search uses, with a link to the reason', async ({ page }) => {
  await openWith(page, { ...ready, searchBar: 'true' }, '#/settings/widgets/search');

  const notice = page.getByRole('note');

  await expect(notice).toContainText("your browser's settings");
  await expect(notice.getByRole('link', { name: 'Why?' })).toHaveAttribute(
    'href',
    /developer\.chrome\.com/,
  );
});

test('makes every widget bigger at once', async ({ page }) => {
  await openWith(page, customQuote, '#/settings/appearance');

  const clock = page.locator('#widgets .clock');
  const sizeOf = () => clock.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
  const before = await sizeOf();

  const size = page.getByRole('slider', { name: 'Size of all widgets' });

  await size.focus();

  for (let press = 0; press < 10; press++) {
    await page.keyboard.press('ArrowRight');
  }

  await expect.poll(sizeOf).toBeCloseTo(before * 1.5, 0);
});

test('chooses Unsplash topics and collections by name or link', async ({ page }) => {
  await openUnsplash(page);

  const content = page.locator('.modalTabContent');
  const search = content.getByRole('textbox', { name: 'Search collections, or paste a link' });

  await content.getByRole('button', { name: 'Topics' }).click();
  await page.getByRole('option', { name: 'Street Photography' }).click();
  await page.keyboard.press('Escape');

  await expect(content.getByRole('button', { name: 'Remove Street Photography' })).toBeVisible();

  await search.fill('misty forest');
  await content.getByRole('button', { name: /Misty forests/, pressed: false }).click();
  await expect(content.getByRole('button', { name: 'Remove Misty forests' })).toBeVisible();

  await search.fill('https://unsplash.com/collections/xyz/from-a-link');

  const asked = page.waitForRequest((request) => {
    const params = new URL(request.url()).searchParams;

    return params.get('topics') === 'street-photography' && params.get('collections') === 'abc,xyz';
  });

  await content.getByRole('button', { name: /From a link/, pressed: false }).click();
  await asked;
});
