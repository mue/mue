import { expect, test } from '@playwright/test';

import { openWith, ready, stored } from '../helpers';

const LINKS = '#/settings/widgets/quicklinks/links';

const withLinks = {
  ...ready,
  quicklinksenabled: 'true',
  quicklinks: JSON.stringify(
    ['Mail', 'News', 'Music'].map((name) => ({
      name,
      key: name,
      url: `https://${name.toLowerCase()}.test/`,
    })),
  ),
};

test('makes, renames, reorders and deletes groups of links', async ({ page }) => {
  await openWith(page, withLinks, LINKS);

  const settings = page.locator('#modal');
  const headings = page.locator('#widgets [data-part="group"]');
  const dialog = page.getByRole('dialog').last();
  const row = (text: string) => settings.getByRole('listitem').filter({ hasText: text });

  await settings.getByRole('button', { name: 'New group' }).click();
  await dialog.getByRole('textbox', { name: 'Group name' }).fill('Work');
  await page.keyboard.press('Enter');
  await expect(row('Work')).toContainText('0 links');
  await expect.poll(() => stored(page, 'settings:quicklinks')).toMatchObject({ grouped: true });
  await expect(headings).toHaveCount(0);

  await row('Mail').getByRole('button', { name: 'Edit' }).click();
  await dialog.getByRole('combobox', { name: 'Group' }).click();
  await page.getByRole('option', { name: 'Work' }).click();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(headings).toHaveCount(1);
  await expect(headings).toContainText('Work');
  await expect(row('mail.test')).toContainText('Work · https://mail.test/');

  await row('Music').getByRole('button', { name: 'Edit' }).click();
  await dialog.getByRole('combobox', { name: 'Group' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('option', { name: 'None' })).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.getByRole('option', { name: 'New group' })).toBeFocused();
  await page.keyboard.press('Enter');
  await dialog.getByRole('textbox', { name: 'Group name' }).fill('Fun');
  await page.keyboard.press('Enter');
  await expect(headings).toHaveText([/Work/, /Fun/]);

  await row('1 link').filter({ hasText: 'Fun' }).focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(200);
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(300);
  await page.keyboard.press('Space');
  await expect(headings).toHaveText([/Fun/, /Work/]);

  await row('1 link').filter({ hasText: 'Work' }).getByRole('button', { name: 'Edit' }).click();
  await dialog.getByRole('textbox', { name: 'Group name' }).fill('Office');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(headings).toHaveText([/Fun/, /Office/]);

  await row('1 link').filter({ hasText: 'Office' }).getByRole('button', { name: 'Remove' }).click();
  await expect(headings).toHaveText([/Fun/]);
  await expect(page.locator('#widgets [data-widget="quicklinks"] a')).toHaveCount(3);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(headings).toHaveText([/Fun/, /Office/]);
});

test('searches in a new tab when asked to', async ({ page, context }) => {
  await context.route('https://www.google.com/**', (route) => {
    return route.fulfill({ contentType: 'text/html', body: 'Found' });
  });

  await openWith(page, { ...ready, searchBar: 'true' }, '#/settings/widgets/search');
  await page.getByText('Open in new tab', { exact: true }).click();
  await page.keyboard.press('Escape');

  const opened = context.waitForEvent('page');

  await page.locator('#searchtext').fill('cats & dogs');
  await page.locator('#searchtext').press('Enter');
  await expect(await opened).toHaveURL('https://www.google.com/search?q=cats%20%26%20dogs');
  await expect(page).toHaveURL(/localhost/);
});

test('searches with the engine someone chooses, and says when an address is wrong', async ({
  page,
}) => {
  await page.route('https://find.example/**', (route) => {
    return route.fulfill({ contentType: 'text/html', body: 'Found' });
  });

  await openWith(page, { ...ready, searchBar: 'true' }, '#/settings/widgets/search');
  await page.getByRole('combobox', { name: 'Search engine' }).click();
  await page.getByRole('option', { name: 'Custom' }).click();

  const address = page.getByRole('textbox', { name: 'Search address' });

  await address.fill('find.example');
  await expect(page.getByRole('alert')).toContainText('Enter a full address');
  await address.fill('https://find.example/%s/all');
  await expect(page.getByRole('alert')).toHaveCount(0);

  await page.locator('#modal').getByRole('button', { name: 'Close', exact: true }).click();
  await page.locator('#searchtext').fill('cats & dogs');
  await page.locator('#searchtext').press('Enter');
  await expect(page).toHaveURL('https://find.example/cats%20%26%20dogs/all');
});

test('changes the icon of the tab without a refresh', async ({ page }) => {
  await openWith(page, ready, '#/settings/general');

  const icon = page.locator('link[rel~="icon"]');
  const icons = page.getByRole('radiogroup', { name: 'Tab icon' });
  const row = page.locator('[data-row]').filter({ hasText: 'Picture or emoji' });
  const before = (await icon.getAttribute('href'))!;

  await icons.getByRole('radio', { name: 'Christmas' }).check();
  await expect(icon).toHaveAttribute('href', /christmas/);
  await icons.getByRole('radio', { name: 'Mue' }).check();
  await expect(icon).toHaveAttribute('href', new RegExp(`${before.split('/').at(-1)}$`));

  await icons.getByRole('radio', { name: 'Custom' }).check();
  await row.getByRole('textbox', { name: 'Emoji' }).fill('🦊');
  await expect(icon).toHaveAttribute('href', /^data:image\/svg\+xml,.*%F0%9F%A6%8A/);
  await row.getByRole('button', { name: 'Reset Picture or emoji' }).click();
  await expect(icon).toHaveAttribute('href', new RegExp(`${before.split('/').at(-1)}$`));

  await row.locator('input[type="file"]').setInputFiles('src/assets/icon.png');
  await expect(icon).toHaveAttribute('href', /^data:image\/png/);

  const saved = async () => (await stored(page, 'settings:app')).tabIcon;

  await expect.poll(saved).toBe(await icon.getAttribute('href'));

  const tabIcon = await saved();

  expect(tabIcon.length).toBeLessThan(8000);
  await page.reload();
  await expect(icon).toHaveAttribute('href', tabIcon);

  await icons.getByRole('radio', { name: 'Winter' }).check();
  await expect(icon).toHaveAttribute('href', /winter/);
  await icons.getByRole('radio', { name: 'Custom' }).check();
  await expect(icon).toHaveAttribute('href', tabIcon);
});

test('asks for the weather in the language of Mue', async ({ page }) => {
  const asked: string[] = [];

  await openWith(page, {
    ...ready,
    language: 'de_DE',
    offlineMode: 'false',
    weatherEnabled: 'true',
    location: 'London',
  });

  await page.route('**/v2/weather?**', (route) => {
    asked.push(route.request().url());
    return route.fulfill({ status: 500, body: '' });
  });

  await page.reload();
  await expect.poll(() => asked[0]).toMatch(/city=London&language=de$/);
});
