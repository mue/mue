import { expect, type Page, test } from '@playwright/test';

import { openWith, ready, stored } from '../helpers';

const own = (quotes: object[]) => ({
  ...ready,
  offlineMode: 'false',
  quote: 'true',
  quoteType: 'custom',
  customQuote: JSON.stringify(quotes),
});

const PAGE = '#/settings/widgets/quote/source';

const quotes = (page: Page) => page.getByRole('textbox', { name: 'Quote', exact: true });
const authors = (page: Page) => page.getByRole('textbox', { name: 'Author', exact: true });
const saved = async (page: Page) => (await stored(page, 'settings:quote')).custom;

const person = (id: string, description: string, kind = 'Q5') => ({
  entities: {
    [id]: {
      claims: { P31: [{ mainsnak: { datavalue: { value: { id: kind } } } }] },
      descriptions: { en: { value: description } },
    },
  },
});

async function answerLookups(page: Page) {
  const asked: string[] = [];

  await page.route('https://www.wikidata.org/**', (route) => {
    const params = new URL(route.request().url()).searchParams;
    const search = params.get('search') ?? params.get('gsrsearch') ?? params.get('ids') ?? '';

    asked.push(search);

    const answers: Record<string, object> = {
      'Ada Hill': { search: [{ id: 'Q1' }] },
      Mum: { search: [{ id: 'Q8' }] },
      Q1: person('Q1', 'poet'),
      Q2: person('Q2', 'footballer'),
      Q8: person('Q8', 'capital city', 'Q9'),
      Q9: { entities: { Q9: { labels: { en: { value: 'megacity' } } } } },
      'Ada Hill haswbstatement:P31=Q5': {
        query: {
          pages: {
            1: {
              title: 'Q1',
              index: 1,
              entityterms: { label: ['Ada Hill'], description: ['poet'] },
            },
            2: {
              title: 'Q2',
              index: 2,
              entityterms: { label: ['Ada Hill'], description: ['footballer'] },
            },
          },
        },
      },
    };

    return route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: answers[search] ?? {},
    });
  });

  return asked;
}

test('adds quotes from the keyboard, and always has an empty row for the next', async ({
  page,
}) => {
  await openWith(page, { ...own([]), offlineMode: 'true' }, PAGE);

  await quotes(page).fill('Be kind');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Ada');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Be brave');

  await expect(quotes(page)).toHaveCount(3);

  await expect
    .poll(() => saved(page))
    .toEqual([
      { quote: 'Be kind', author: 'Ada' },
      { quote: 'Be brave', author: '' },
    ]);
});

test('takes a pasted list apart, or keeps it as one quote', async ({ page }) => {
  await openWith(page, { ...own([]), offlineMode: 'true' }, PAGE);

  await quotes(page).fill('Be kind - Ada\nBe brave');
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('ControlOrMeta+X');
  await expect(quotes(page)).toHaveValue('');
  await page.keyboard.press('ControlOrMeta+V');

  await expect(quotes(page)).toHaveCount(3);
  await expect(authors(page).first()).toHaveValue('Ada');

  await page.getByRole('button', { name: 'Keep as one' }).click();
  await expect(quotes(page)).toHaveCount(2);
  await expect(quotes(page).first()).toHaveValue('Be kind - Ada\nBe brave');
});

test('removes a quote and puts it back', async ({ page }) => {
  const two = [
    { quote: 'Be kind', author: '' },
    { quote: 'Be brave', author: '' },
  ];

  await openWith(page, { ...own(two), offlineMode: 'true' }, PAGE);

  await page.getByRole('button', { name: 'Remove', exact: true }).first().click();
  await expect(quotes(page).first()).toHaveValue('Be brave');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(quotes(page).first()).toHaveValue('Be kind');
  await expect.poll(() => saved(page)).toEqual(two);
});

test('says who an author is, and lets people choose someone else or nobody', async ({ page }) => {
  await openWith(page, own([]), PAGE);

  const asked = await answerLookups(page);
  const row = page.getByRole('listitem').filter({ has: quotes(page) });

  await quotes(page).fill('Be kind');
  await authors(page).first().fill('Ada Hill');
  await expect(row.first()).toContainText('Poet');

  await page.getByRole('button', { name: 'Who is Ada Hill?' }).click();
  await expect(page.getByRole('menuitemradio', { name: /Poet/ })).toBeChecked();
  await page.getByRole('menuitemradio', { name: /Footballer/ }).click();
  await expect(row.first()).toContainText('Footballer');
  await expect
    .poll(() => saved(page))
    .toEqual([{ quote: 'Be kind', author: 'Ada Hill', person: 'Q2' }]);

  await page.getByRole('button', { name: 'Who is Ada Hill?' }).click();
  await page.getByRole('menuitemradio', { name: /Other/ }).click();
  await expect(row.first()).not.toContainText('Footballer');

  await authors(page).first().fill('Mum');
  await expect.poll(() => asked).toContain('Q9');
  await expect(row.first()).not.toContainText('city');
});

test('shows a whole quote however narrow the window gets', async ({ page }) => {
  const long = 'A quote that is long enough to need several lines on a phone. '.repeat(3).trim();

  await openWith(page, { ...own([{ quote: long, author: '' }]), offlineMode: 'true' }, PAGE);
  await expect(quotes(page).first()).toBeVisible();
  await page.setViewportSize({ width: 420, height: 800 });

  await expect
    .poll(() =>
      quotes(page)
        .first()
        .evaluate((cell) => cell.scrollHeight - cell.clientHeight),
    )
    .toBeLessThanOrEqual(1);
});

test('names the font a widget has, also when it comes from Appearance', async ({ page }) => {
  await openWith(page, { ...ready, widgetFont: 'monospace' }, '#/settings/widgets/greeting');

  const font = page.getByRole('button', { name: /Typeface/ });

  await expect(font).toContainText('Monospace');
  await font.click();
  await page.getByRole('option', { name: 'Serif On this device' }).click();
  await expect(font).toContainText('Serif');
});

test('brings back the quote each source had', async ({ page }) => {
  await openWith(
    page,
    own([{ quote: 'Mine alone', author: 'Ada Hill' }]),
    '#/settings/widgets/quote',
  );
  await answerLookups(page);

  const quote = page.locator('.quote').first();
  const packs = page.getByRole('radio', { name: 'Quote packs' });
  const mine = page.getByRole('radio', { name: 'My own quotes' });

  await expect(quote).toHaveText('"Mine alone"');
  await packs.check({ force: true });
  await expect(quote).not.toHaveText('"Mine alone"');

  const fromPacks = await quote.textContent();

  await mine.check({ force: true });
  await expect(quote).toHaveText('"Mine alone"');
  await packs.check({ force: true });
  await expect(quote).toHaveText(fromPacks!);
});
