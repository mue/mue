import { expect, test, type Locator, type Page } from '@playwright/test';

import { openWith, ready } from '../helpers';

const marketplace = `<!doctype html><title>Marketplace</title>
<body style="margin:0;height:3000px">
<h1></h1><a href="/marketplace/packs/abc">Open pack</a>
<footer style="position:absolute;top:2900px">End</footer>
<script>
  const show = () => {
    document.querySelector('h1').textContent = location.pathname + location.search;
  };
  const announce = () => {
    show();
    parent.postMessage({ type: 'marketplace:navigation', payload: { path: location.pathname } }, '*');
  };
  addEventListener('popstate', announce);
  document.querySelector('a').addEventListener('click', (event) => {
    event.preventDefault();
    const path = event.target.getAttribute('href');
    history.pushState(null, '', path);
    announce();
  });
  show();
</script>`;

const openSettings = async (page: Page) => {
  await page.locator('[data-page]').click({ button: 'right', position: { x: 300, y: 200 } });
  await page.getByRole('menuitem', { name: 'Settings' }).click();
};

const openDiscover = async (page: Page) => {
  await openWith(page, { ...ready, offlineMode: 'false' });

  await page.route('https://muetab.com/marketplace**', (route) =>
    route.fulfill({ contentType: 'text/html', body: marketplace }),
  );

  await page.route('https://muetab.com/marketplace/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: marketplace }),
  );

  await openSettings(page);
  await sidebar(page, 'Discover').click();
};

const sidebar = (page: Page, name: string) => {
  return page.locator('.modalSidebar').getByRole('button', { name, exact: true });
};

const category = (page: Page, name: string) => {
  return page.locator('.modalTabContent').getByRole('button', { name, exact: true });
};

test('switches settings sections from the sidebar and leaves a page with the back arrow', async ({
  page,
}) => {
  await openWith(page, ready);
  await openSettings(page);

  for (const name of ['Background', 'Appearance', 'Widgets']) {
    await sidebar(page, name).click();
    await expect(page).toHaveURL(new RegExp(`#/settings/${name.toLowerCase()}$`));
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  }

  await page.locator('.modalTabContent').getByRole('button', { name: 'Refresh' }).first().click();
  await expect(page.getByRole('heading', { name: 'Refresh', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page).toHaveURL(/#\/settings\/widgets$/);
});

test('opens settings again as they finish closing', async ({ page }) => {
  await openWith(page, ready, '#/settings/background');

  const dialog = page.getByRole('dialog', { name: 'Settings' });

  await expect(page.getByRole('heading', { name: 'Background', exact: true })).toBeVisible();

  await page.evaluate(() => {
    window.addEventListener(
      'animationend',
      ({ target }) => {
        if (target instanceof Element && target.matches('#modal[data-state="closed"]')) {
          location.hash = '#/settings/general';
        }
      },
      { capture: true },
    );
  });

  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'General', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/#\/settings\/general$/);
});

test('goes back through the marketplace one page at a time', async ({ page }) => {
  await openDiscover(page);
  const heading = page.frameLocator('iframe').locator('h1');

  await expect(heading).toContainText('type=all');

  await category(page, 'Quote packs').click();
  await expect(heading).toContainText('type=quote_packs');

  await page.frameLocator('iframe').getByRole('link', { name: 'Open pack' }).click();
  await expect(heading).toContainText('/marketplace/packs/abc');
  await expect(page).toHaveURL(/#\/discover\/quote_packs\/abc$/);

  await page.evaluate(() => window.history.back());
  await expect(page).toHaveURL(/#\/discover\/quote_packs$/);
  await expect(heading).toContainText('type=quote_packs');

  await page.evaluate(() => window.history.back());
  await expect(page).toHaveURL(/#\/discover\/all$/);
  await expect(heading).toContainText('type=all');
});

test('leaves an open marketplace item with the back arrow, without the categories', async ({
  page,
}) => {
  await openDiscover(page);

  const heading = page.frameLocator('iframe').locator('h1');

  await page.frameLocator('iframe').getByRole('link', { name: 'Open pack' }).click();
  await expect(heading).toContainText('/marketplace/packs/abc');
  await expect(page).toHaveURL(/#\/discover\/item\/abc$/);

  await expect(category(page, 'All')).toBeHidden();

  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page).toHaveURL(/#\/discover\/all$/);
  await expect(heading).toContainText('type=all');
  await expect(category(page, 'All')).toBeVisible();
});

test('scrolls the marketplace to the end inside its own frame', async ({ page }) => {
  await openDiscover(page);
  await expect(page.frameLocator('iframe').locator('h1')).toContainText('type=all');
  await page.locator('iframe').hover();
  await page.mouse.wheel(0, 5000);
  await expect(page.frameLocator('iframe').getByText('End')).toBeInViewport();

  expect(
    await page
      .locator('.modalTabContent')
      .evaluate((content) => content.scrollHeight - content.clientHeight),
  ).toBe(0);
});

test("opens a pack's settings from its page and from the library", async ({ page }) => {
  const pack = {
    id: 'abc',
    name: 'Live photos',
    type: 'photos',
    photos: [],
    settings_schema: [{ key: 'token', type: 'text', label: 'Access token' }],
  };

  await openWith(page, { ...ready, offlineMode: 'false', installed: JSON.stringify([pack]) });

  let loads = 0;

  await page.route('https://muetab.com/marketplace/**', (route) => {
    loads += 1;

    return route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><button hidden>Settings</button>
        <script>
          const button = document.querySelector('button');
          const send = (type) => parent.postMessage({ type, payload: { id: 'abc' } }, '*');
          addEventListener('message', ({ data }) => {
            if (data.type === 'marketplace:item:installed') {
              button.hidden = !data.payload.settings;
            }
          });
          button.addEventListener('click', () => send('marketplace:item:settings'));
          send('marketplace:item:check-installed');
        </script>`,
    });
  });

  await page.evaluate(() => (location.hash = '#/discover/item/abc'));
  await page.frameLocator('iframe').getByRole('button', { name: 'Settings' }).click();

  await expect(page).toHaveURL(/#\/discover\/item\/abc\/settings$/);
  await expect(page.getByRole('heading', { name: 'Live photos' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Access token' }).fill('mine');

  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page).toHaveURL(/#\/discover\/item\/abc$/);
  await expect(page.frameLocator('iframe').getByRole('button', { name: 'Settings' })).toBeVisible();
  expect(loads).toBe(1);

  await page.evaluate(() => (location.hash = '#/library/added'));
  await page.getByRole('button', { name: /^More: / }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await expect(page).toHaveURL(/#\/library\/added\/abc$/);
  await expect(page.getByRole('textbox', { name: 'Access token' })).toHaveValue('mine');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page).toHaveURL(/#\/library\/added$/);

  await page.evaluate(() => (location.hash = '#/library/added/gone'));
  await expect(page.getByText("This pack isn't in your library")).toBeVisible();
});

test('removes every pack from the library and puts them back', async ({ page }) => {
  const pack = (id: string) => ({ id, name: id, type: 'photos', photos: [] });

  await openWith(
    page,
    { ...ready, installed: JSON.stringify([pack('Harbours'), pack('Fjords')]) },
    '#/library/added',
  );

  await page.getByRole('switch', { name: 'Fjords' }).click();
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Remove all' }).click();
  await expect(page.getByText('No packs yet')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('switch', { name: 'Harbours' })).toBeChecked();
  await expect(page.getByRole('switch', { name: 'Fjords' })).not.toBeChecked();
});

for (const width of [1440, 1280, 900, 390]) {
  test(`keeps settings, Library and Discover lined up at ${width}px wide`, async ({ page }) => {
    const pack = (name: string, type: string) => ({ id: name, name, type, author: 'Someone' });

    await page.setViewportSize({ width, height: 800 });

    await openWith(page, {
      ...ready,
      offlineMode: 'false',
      installed: JSON.stringify([
        { ...pack('harbour', 'photos'), photos: [] },
        { ...pack('stoics', 'quotes'), quotes: [] },
      ]),
    });

    await page.route('https://muetab.com/marketplace**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><body style="margin:0"><h2 style="margin:0;padding:24px 16px">Packs</h2>',
      }),
    );

    const content = page.locator('.modalTabContent');
    const heading = page.locator('.modalTopBar h1');

    const leftOf = async (locator: Locator) => (await locator.boundingBox())!.x;

    const visit = async (path: string, title: string) => {
      await page.evaluate((next) => (location.hash = next), path);
      await expect(heading).toHaveText(title);
      await page.waitForTimeout(500);

      return {
        bar: await page.locator('.modalTopBar').boundingBox(),
        title: await leftOf(heading),
      };
    };

    const settings = await visit('/settings/widgets', 'Widgets');

    expect(await leftOf(content.getByRole('heading').first())).toBe(settings.title);

    const library = await visit('/library', 'Library');
    const libraryTab = await page.getByRole('tab').first().boundingBox();

    expect(library).toEqual(settings);
    expect(await leftOf(content.getByRole('list').first())).toBe(settings.title);

    const discover = await visit('/discover/all', 'Discover');
    const discoverTab = (await content.getByRole('button').first().boundingBox())!;
    const packs = page.frameLocator('iframe').getByRole('heading');

    expect(discover).toEqual(settings);
    expect(libraryTab).toMatchObject({ x: discoverTab.x, y: discoverTab.y });
    expect((await leftOf(packs)) + 16).toBe(settings.title);
  });
}

test('keeps the Library tabs in view while its packs scroll', async ({ page }) => {
  const packs = Array.from({ length: 30 }, (_, index) => ({
    id: `pack-${index}`,
    name: `Pack ${index}`,
    type: index % 2 ? 'photos' : 'quotes',
    author: 'Someone',
    photos: [],
    quotes: [],
  }));

  await openWith(page, { ...ready, installed: JSON.stringify(packs) }, '#/library');

  const tabs = page.getByRole('tablist');

  await expect(tabs).toBeVisible();
  await page.waitForTimeout(500);

  const before = await tabs.boundingBox();

  await page.locator('.modalTabContent').evaluate((element) => element.scrollTo(0, 600));
  expect(await tabs.boundingBox()).toEqual(before);
});
