import { expect, test, type Page } from '@playwright/test';

import { openWith, ready } from '../helpers';

const add = async (page: Page, name: string) => {
  await page.locator('[data-page]').click({ button: 'right', position: { x: 640, y: 40 } });
  await page.getByRole('menuitem', { name: 'Add a widget' }).click();
  await page.getByRole('menuitem', { name, exact: true }).click();
};

test('counts down to a date and says when it is today', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 23, 20, 15));
  await openWith(page, ready);
  await add(page, 'Countdown');
  await expect(page).toHaveURL(/#\/edit\/countdown$/);

  const card = page.locator('#widgets .countdown');

  await expect(card).toContainText('New Year');
  await expect(card.getByRole('definition').first()).toHaveText('8');

  await page.getByRole('radio', { name: 'Text' }).check();
  await expect(card).toContainText('9 days');
  await expect(card).toContainText('until New Year');

  await page.clock.setFixedTime(new Date(2027, 0, 1, 9));
  await page.reload();
  await expect(card).toContainText('Today!');
});

test('shows cities around the world and renames them', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-23T20:15:00Z'));
  await openWith(page, { ...ready, timezone: 'Europe/London' });
  await add(page, 'World clock');

  const card = page.locator('#widgets .world-clock');

  await expect(card.getByRole('listitem').filter({ hasText: 'London' })).toContainText('20:15');
  await expect(card.getByRole('listitem').filter({ hasText: 'Tokyo' })).toContainText('05:15');
  await expect(card).toContainText('Tomorrow, 9h ahead');
  await expect(card).toContainText('Today, 5h behind');

  await card.getByText('World clock').click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
  await page.getByRole('complementary').getByRole('button', { name: 'Cities' }).click();
  await page.getByRole('textbox', { name: 'Name for Tokyo' }).fill('Mum');
  await expect(card).toContainText('Mum');

  await page.getByRole('button', { name: 'Add a city' }).click();
  await page.getByPlaceholder('Search').last().fill('sydney');
  await page.getByRole('option', { name: /Sydney/ }).click();
  await expect(card).toContainText('Sydney');
});

test('keeps the same space either side of a title being renamed', async ({ page }) => {
  await openWith(page, ready);
  await add(page, 'World clock');
  await page.keyboard.press('Escape');

  const card = page.locator('#widgets .world-clock');

  await card.getByRole('button', { name: 'World clock' }).click();

  const outer = (await card.boundingBox())!;
  const field = (await card.getByRole('textbox', { name: 'Rename' }).boundingBox())!;

  const start = field.x - outer.x;
  const end = outer.x + outer.width - field.x - field.width;

  expect(Math.abs(start - end)).toBeLessThanOrEqual(1);
});

test('shows headlines, remembers them and adds a feed', async ({ page }) => {
  let requests = 0;

  await openWith(page, { ...ready, offlineMode: 'false' });

  await page.route('**/news-feed', (route) => {
    const address = route.request().postData() ?? '';
    const headers = { 'Access-Control-Allow-Origin': '*' };

    requests += 1;

    if (address.includes('nothing')) {
      return route.fulfill({ status: 422, json: { error: 'not_a_feed' }, headers });
    }

    const name = address.includes('bbci') ? 'BBC' : 'Local';

    const story = {
      title: `${name} headline`,
      link: `https://news.test/${name}`,
      time: Date.now(),
      image: null,
    };

    return route.fulfill({
      json: { url: address, title: `${name} News`, stories: [story] },
      headers,
    });
  });

  await add(page, 'News');

  const card = page.locator('#widgets .news');
  const headline = card.getByRole('link', { name: /BBC headline/ });

  await expect(headline).toHaveAttribute('href', 'https://news.test/BBC');
  await page.reload();
  await expect(headline).toBeVisible();
  expect(requests).toBe(1);

  await page.evaluate(() => (location.hash = '#/settings/widgets/news'));

  const address = page.getByRole('textbox', { name: 'Add another source' });

  await address.fill('nothing.example.com');
  await address.press('Enter');
  await expect(page.getByRole('alert')).toContainText('no news feed');

  await address.fill('local.example.com');
  await address.press('Enter');

  const added = page.getByRole('textbox', { name: 'Name for local.example.com' });

  await expect(added).toHaveValue('Local News');
  await added.fill('My town');
  await expect(card).toContainText('My town');
  await expect(card).toContainText('Local headline');
});

test('shows every widget to add at once, and arrow keys follow the grid', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openWith(page, ready);
  await page.locator('[data-page]').click({ button: 'right', position: { x: 500, y: 60 } });

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');

  const item = (name: string) => page.getByRole('menuitem', { name, exact: true });

  await expect(item('Time')).toBeFocused();
  await expect(item('More widgets…')).toBeInViewport({ ratio: 1 });

  await page.keyboard.press('ArrowRight');
  await expect(item('World clock')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(item('Weather')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(item('Pomodoro')).toBeFocused();

  await page.keyboard.press('ArrowLeft');
  await expect(item('Pomodoro')).toHaveCount(0);
  await expect(item('Add a widget')).toBeFocused();
});
