import { expect, test, type Page } from '@playwright/test';

import shelf from '../fixtures/shelf.json' with { type: 'json' };
import { openWith, ready, stored } from '../helpers';

const DATA = 'https://marketplace-data.muetab.com/**';

async function open(page: Page, hash: string) {
  const asked: string[] = [];

  page.on('request', (request) => asked.push(new URL(request.url()).hostname));

  await page.route(DATA, (route) => {
    const { pathname } = new URL(route.request().url());

    if (pathname === '/shelf/widgets.json') {
      return route.fulfill({ json: shelf });
    }

    return pathname === '/widget_samples/fact.json'
      ? route.fulfill({ json: shelf[1]!.sample })
      : route.fulfill({ status: 404, body: '' });
  });

  await openWith(page, { ...ready, offlineMode: 'false' }, hash);
  return asked;
}

const recipes = async (page: Page) => {
  const { items } = await stored(page, 'settings:widgets');

  return items
    .filter(({ type }: { type: string }) => type === 'custom')
    .map(({ settings }: { settings: { recipe: string } }) => settings.recipe);
};

test('a plain new tab asks for nothing to choose from', async ({ page }) => {
  const asked = await open(page, '');

  await expect(page.locator('.clock')).toBeVisible();
  await page.waitForTimeout(500);
  expect(asked).not.toContain('marketplace-data.muetab.com');
});

test('adds a marketplace widget where Mue’s own are, without a question when it asks nobody', async ({
  page,
}) => {
  const asked = await open(page, '#/settings/widgets/add');
  const card = page.getByRole('listitem').filter({ hasText: 'Glasses of water' });

  await expect(card.getByText('3 / 8')).toBeAttached();
  await card.getByRole('button').click();

  await expect(card.getByText('Added')).toBeVisible();
  await expect.poll(() => recipes(page)).toEqual(['aaaaaaaaaaaa']);
  await expect(page).toHaveURL(/#\/settings\/widgets\/add$/);

  await expect(page.getByText('Cats sleep a lot.')).toBeAttached();
  expect(asked).not.toContain('facts.example.com');
  expect(asked).not.toContain('links.example.com');
  expect(asked).not.toContain('icons.duckduckgo.com');
});

test('names the sites first when a widget has any, and stays in the list', async ({ page }) => {
  const asked = await open(page, '#/settings/widgets/add');
  const card = page
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name: 'Fact', exact: true }) });

  await card.getByRole('button').click();

  const dialog = page.getByRole('dialog').last();

  await expect(dialog).toContainText('facts.example.com');
  await expect(dialog).toContainText('Cats sleep a lot.');
  expect(asked).not.toContain('facts.example.com');
  expect(await recipes(page)).toEqual([]);

  await dialog.getByRole('button', { name: 'Add to my page' }).click();
  await expect(card.getByText('Added')).toBeVisible();
  await expect.poll(() => recipes(page)).toEqual(['bbbbbbbbbbbb']);
});

test('finds widgets by name, whoever made them', async ({ page }) => {
  await open(page, '#/settings/widgets/add');
  await expect(page.getByText('Glasses of water').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Time', exact: true })).toBeVisible();

  await page.getByRole('textbox', { name: 'Search widgets' }).fill('ada');
  await expect(page.getByRole('heading', { name: 'Time', exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Work links' })).toBeVisible();
});

test('offers packs when there are none left', async ({ page }) => {
  await openWith(page, { ...ready, quoteType: 'quote_pack' }, '#/settings/widgets/quote/source');
  const remove = page.getByRole('button', { name: 'Remove', exact: true });

  while ((await remove.count()) > 0) {
    await remove.first().click();
  }

  await expect(page.getByText('No quote packs')).toBeVisible();
});

test('checks for updates once settings open, and waits with one that adds a site', async ({
  page,
}) => {
  const fact = shelf[1]!.item;
  let checks = 0;

  await openWith(page, { ...ready, offlineMode: 'false' });
  await expect.poll(() => stored(page, 'state:app')).toBeTruthy();

  await page.route(DATA, (route) => {
    checks += 1;
    return route.fulfill({ json: { [fact.id]: '2026-12-20' } });
  });

  await page.route(`**/marketplace/item/${fact.id}`, (route) => {
    const recipe = { ...fact.recipe, data: { answer: { url: 'https://other.example.com/' } } };

    return route.fulfill({ json: { data: { ...fact, recipe, updated_at: '2026-12-20' } } });
  });

  await page.evaluate((item) => {
    localStorage.setItem('library:installed', JSON.stringify([item]));
  }, fact);

  await page.reload();
  await expect(page.locator('.clock')).toBeVisible();
  expect(checks).toBe(0);

  await page.evaluate(() => (location.hash = '#/library/added'));
  await expect(page.getByText('1 update to look at')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(1);
  expect(checks).toBe(1);

  await page.getByRole('button', { name: 'Review' }).click();
  await expect(page.getByRole('dialog').last()).toContainText('other.example.com');
});

test('leads from the looks to the setups in Discover', async ({ page }) => {
  await open(page, '#/settings/widgets');
  await page.getByRole('button', { name: 'Browse setups' }).click();
  await expect(page).toHaveURL(/#\/discover\/preset_settings$/);
});

test('keeps Mue’s own widgets when the list makes no sense', async ({ page }) => {
  await open(page, '#/settings/widgets');
  await page.route('**/shelf/widgets.json', (route) => route.fulfill({ json: { oops: true } }));

  await page.getByRole('tab', { name: 'Add a widget' }).click();
  await expect(page.getByRole('heading', { name: 'Time', exact: true })).toBeVisible();
  await expect(page.getByText('From the marketplace')).toHaveCount(0);
});

test('more photo packs can be searched, and lead to Discover', async ({ page }) => {
  const pack = (id: string, display_name: string) => ({
    id,
    name: id,
    display_name,
    type: 'photos',
  });
  const popular = Array.from({ length: 10 }, (_, index) => pack(`p${index}`, `Popular ${index}`));

  await openWith(page, { ...ready, offlineMode: 'false' }, '#/settings/background');

  await page.route('**/marketplace/trending?*', (route) => {
    return route.fulfill({ json: { data: popular } });
  });

  await page.route('**/marketplace/items/photo_packs', (route) => {
    return route.fulfill({ json: { data: [...popular, pack('rare', 'Rare birds')] } });
  });

  await page.evaluate(() => (location.hash = '#/settings/background/source'));

  await expect(page.getByText('Popular 7')).toBeVisible();
  await expect(page.getByText('Popular 8')).toHaveCount(0);

  const search = page.getByRole('textbox', { name: 'Search packs' });

  await search.fill('rare');
  await expect(page.getByText('Rare birds')).toBeVisible();
  await expect(page.getByText('Popular 7')).toHaveCount(0);

  await search.fill('zzz');
  await expect(page.getByText('Nothing called “zzz”')).toBeVisible();

  await page.locator('.modalTabContent').getByRole('button', { name: 'Discover' }).click();
  await expect(page).toHaveURL(/#\/discover\/photo_packs/);
});

test('a card in Discover adds its pack, and hears what is in the Library', async ({ page }) => {
  const istanbul = { id: 'istanbul', name: 'istanbul', display_name: 'Istanbul', type: 'photos' };
  const photos = [{ photographer: 'Someone', location: 'Istanbul', url: { default: '/x.jpg' } }];

  await page.route('https://muetab.com/marketplace?*', (route) => {
    return route.fulfill({
      contentType: 'text/html',
      body: `<button>Add</button><p></p><script>
        const tell = (type, payload) => parent.postMessage({ type, payload }, '*');
        const item = { id: 'istanbul', name: 'istanbul', display_name: 'Istanbul' };

        addEventListener('message', ({ data }) => {
          if (data.type === 'marketplace:library') {
            document.querySelector('p').textContent = data.payload.installed.join();
          }
        });

        document.querySelector('button').onclick = () => tell('marketplace:item:install', { item });
        tell('marketplace:ready', null);
      </script>`,
    });
  });

  await openWith(page, { ...ready, offlineMode: 'false' });

  await page.route('**/marketplace/item/istanbul', (route) => {
    return route.fulfill({ json: { data: { ...istanbul, photos } } });
  });

  await page.evaluate(() => (location.hash = '#/discover/photo_packs'));

  const frame = page.frameLocator('iframe');

  await frame.getByRole('button', { name: 'Add' }).click();
  await expect(frame.locator('p')).toContainText('istanbul');
});

test('Discover is told the language of Mue and its words', async ({ page }) => {
  await page.route('https://muetab.com/marketplace?*', (route) => {
    return route.fulfill({
      contentType: 'text/html',
      body: `<p></p><script>
        addEventListener('message', ({ data }) => {
          if (data.type === 'marketplace:words') {
            const { language, words } = data.payload;

            document.querySelector('p').textContent = language + ' ' + words.categories.quote_packs;
          }
        });

        parent.postMessage({ type: 'marketplace:ready', payload: null }, '*');
      </script>`,
    });
  });

  await openWith(page, { ...ready, language: 'tr_TR', offlineMode: 'false' }, '#/discover/all');
  await expect(page.frameLocator('iframe').locator('p')).toHaveText('tr-TR Alıntı Paketleri');
});

for (const [headed, title] of [
  [true, 'Photo packs'],
  [false, 'Istanbul'],
] as const) {
  const shows = headed ? 'its section' : 'its name';

  test(`the bar above a Discover item shows ${shows}`, async ({ page }) => {
    const breadcrumbs = [{ label: 'Marketplace' }, { label: 'Photo Packs' }, { label: 'Istanbul' }];
    const message = {
      type: 'marketplace:breadcrumbs',
      payload: { breadcrumbs, headed: headed || undefined },
    };

    await page.route('https://muetab.com/marketplace/**', (route) => {
      return route.fulfill({
        contentType: 'text/html',
        body: `<script>parent.postMessage(${JSON.stringify(message)}, '*')</script>`,
      });
    });

    await openWith(page, { ...ready, offlineMode: 'false' }, '#/discover/item/istanbul');

    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await expect(page.locator('iframe')).toHaveAttribute('src', /features=widgets,themes,heading/);
  });
}
