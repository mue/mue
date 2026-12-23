import { expect, test, type Page } from '@playwright/test';

import { openWith, ready } from './helpers';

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

const openDiscover = async (page: Page) => {
  await openWith(page, { ...ready, offlineMode: 'false' });

  await page.route('https://muetab.com/marketplace**', (route) =>
    route.fulfill({ contentType: 'text/html', body: marketplace }),
  );

  await page.route('https://muetab.com/marketplace/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: marketplace }),
  );

  await page.getByRole('button', { name: 'Settings' }).click();
  await page.locator('.modalTopBar').getByRole('button', { name: 'Discover' }).last().click();
};

const sidebar = (page: Page, name: string) => {
  return page.locator('.modalSidebar').getByRole('button', { name, exact: true });
};

test('switches settings sections from the sidebar and the back arrow', async ({ page }) => {
  await openWith(page, ready);
  await page.getByRole('button', { name: 'Settings' }).click();
  const content = page.locator('.modalTabContent');

  for (const name of ['Background', 'Navbar', 'Language']) {
    await sidebar(page, name).click();
    await expect(page).toHaveURL(new RegExp(`#/settings/${name.toLowerCase()}$`));
    await expect(content).toContainText(name);
  }

  await page.getByRole('button', { name: 'Navigate back' }).click();
  await expect(page).toHaveURL(/#\/settings\/navbar$/);
  await expect(content).toContainText('Navbar');
});

test('goes back through the marketplace one page at a time', async ({ page }) => {
  await openDiscover(page);
  const heading = page.frameLocator('iframe').locator('h1');

  await expect(heading).toContainText('type=all');

  await sidebar(page, 'Quote packs').click();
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

test('leaves an open marketplace item from the sidebar', async ({ page }) => {
  await openDiscover(page);

  const heading = page.frameLocator('iframe').locator('h1');

  await page.frameLocator('iframe').getByRole('link', { name: 'Open pack' }).click();
  await expect(heading).toContainText('/marketplace/packs/abc');
  await expect(page).toHaveURL(/#\/discover\/item\/abc$/);

  await sidebar(page, 'All').click();
  await expect(page).toHaveURL(/#\/discover\/all$/);
  await expect(heading).toContainText('type=all');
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
