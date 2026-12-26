import { expect, test, type Page } from '@playwright/test';

import { openWith, ready } from '../helpers';

const gallery = (page: Page) => page.locator('#modal');
const card = (page: Page, name: string) => {
  return gallery(page)
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name, exact: true }) });
};

const chips = (page: Page) => gallery(page).getByRole('list').first().getByRole('button');

test('adds a widget from its picture and goes to it only when asked', async ({ page }) => {
  const requests: string[] = [];

  await openWith(page, { ...ready, offlineMode: 'false' });
  page.on('request', (request) => requests.push(request.url()));
  await page.goto('/#/settings/widgets');

  await gallery(page).getByRole('tab', { name: 'Add a widget' }).click();
  await gallery(page).getByRole('radio', { name: 'Links' }).check({ force: true });
  await expect(card(page, 'Notes')).toHaveCount(0);
  await gallery(page).getByRole('radio', { name: 'All' }).check({ force: true });

  const notes = card(page, 'Notes');

  await expect(notes.locator('.notesContainer textarea')).toHaveValue(/Ring the dentist/);

  await notes.getByRole('button', { name: 'Add Notes' }).click();
  await expect(notes).toContainText('Added');
  await expect(gallery(page)).toBeVisible();
  await expect(page.locator('#widgets [data-widget="notes"]')).toHaveCount(1);
  await expect(page.locator('#widgets .notesContainer textarea')).toHaveValue('');

  await card(page, 'News').scrollIntoViewIfNeeded();
  await expect(card(page, 'News').getByText('Local news').first()).toBeAttached();
  await expect(card(page, 'Weather').locator('.weather')).toBeAttached();
  expect(
    requests.filter((url) => {
      return !url.includes('localhost') && /news-feed|weather/.test(url);
    }),
  ).toEqual([]);

  await notes.getByRole('button', { name: 'Go to it' }).click();
  await expect(page).toHaveURL(/#\/edit\/notes$/);

  await page.goto('/#/settings/widgets');
  await gallery(page).getByRole('tab', { name: 'On your page' }).click();
  await expect(chips(page).filter({ hasText: 'Notes' })).toHaveCount(1);
  await expect(gallery(page).getByRole('button', { name: 'Reset layout' })).toBeVisible();
});

test('shows the real widgets in the preview, which only opens their settings', async ({ page }) => {
  await openWith(page, { ...ready, greetingName: 'Ada' }, '#/settings/widgets');

  const preview = page.getByRole('figure', { name: 'Preview' }).locator('.page-copy');

  await expect(preview.locator('.greeting')).toContainText('Ada');
  await expect(preview.locator('.clock')).toHaveText(/\d/);
});

test('adds a widget when its card is clicked anywhere, once', async ({ page }) => {
  await openWith(page, ready, '#/settings/widgets/add');

  const card = page
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name: 'Pomodoro', exact: true }) });

  await card.click({ position: { x: 40, y: 40 } });
  await expect(card.getByText('Added')).toBeVisible();
  await card.click({ position: { x: 40, y: 40 } });
  await expect(page.locator('#widgets [data-widget-type="pomodoro"]')).toHaveCount(1);

  await card.getByRole('button', { name: /^Add/ }).click();
  await expect(page.locator('#widgets [data-widget-type="pomodoro"]')).toHaveCount(2);

  await card.getByRole('button', { name: 'Go to it' }).click();
  await expect(page).toHaveURL(/#\/edit\/pomodoro/);
});

test('writes the names of looks in small fonts that leave the fonts of the page alone', async ({
  page,
}) => {
  const requests: string[] = [];

  await openWith(page, { ...ready, offlineMode: 'false' });

  await page.route('**/fonts.googleapis.com/**', (route) => {
    requests.push(route.request().url());

    return route.fulfill({
      contentType: 'text/css',
      headers: { 'access-control-allow-origin': '*' },
      body: "@font-face { font-family: 'Anton'; src: local('Arial'); }",
    });
  });

  await page.goto('/#/settings/widgets');

  const name = gallery(page).getByText('Big numbers', { exact: true });

  await expect(name).toHaveCSS('font-family', /^"?Look Anton"?,/);

  await expect
    .poll(() => page.evaluate(() => [...document.fonts].map(({ family }) => family)))
    .toContainEqual(expect.stringContaining('Look Anton'));

  const forNames = requests.filter((url) => url.includes('text='));

  expect(forNames).toHaveLength(1);

  await expect
    .poll(() => requests.some((url) => !url.includes('text=') && url.includes('Anton')))
    .toBe(true);
});

test('asks for no fonts in offline mode, even for the looks', async ({ page }) => {
  const requests: string[] = [];

  page.on('request', (request) => {
    if (new URL(request.url()).hostname === 'fonts.googleapis.com') {
      requests.push(request.url());
    }
  });

  await openWith(page, { ...ready, offlineMode: 'true' }, '#/settings/widgets');
  await expect(gallery(page).getByText('Big numbers', { exact: true })).toBeVisible();
  await page.waitForTimeout(500);
  expect(requests).toEqual([]);
});

test('fades the pictures of looks in once their widgets are there', async ({ page }) => {
  await openWith(page, ready);

  await page.evaluate(() => {
    document.addEventListener('animationstart', ({ animationName, target }) => {
      const layer = target as HTMLElement;

      if (animationName === 'fadeIn' && layer.querySelector(':scope > .page-copy [data-piece]')) {
        document.body.dataset.faded = String(Number(document.body.dataset.faded ?? 0) + 1);
      }
    });

    location.hash = '#/settings/widgets';
  });

  await expect(page.locator('body')).toHaveAttribute('data-faded', /[1-9]/);
});
