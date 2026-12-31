import { expect, test, type Page } from '@playwright/test';

import { openWith, ready, settled, stored } from '../helpers';

const colourOf = (page: Page, name: string) => {
  return page.evaluate((variable) => {
    return getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  }, name);
};

async function choose(page: Page, label: string, colour: string) {
  await page.getByRole('button', { name: new RegExp(`^${label}: `) }).click();

  const field = page.getByRole('dialog', { name: label }).getByRole('textbox');

  await field.fill(colour);
  await field.press('Enter');
  await page.keyboard.press('Escape');
}

test('an accent replaces orange everywhere, and stays after a refresh', async ({ page }) => {
  await openWith(page, ready, '#/settings/appearance');
  const orange = await colourOf(page, '--brand');

  await choose(page, 'Accent colour', '#5a4fcf');
  await expect.poll(() => colourOf(page, '--brand')).not.toBe(orange);
  const accent = await colourOf(page, '--brand');

  await page.reload();
  await expect.poll(() => colourOf(page, '--brand')).toBe(accent);

  await page.getByRole('button', { name: /Reset.*Accent colour|Accent colour.*Reset/ }).click();
  await expect.poll(() => colourOf(page, '--brand')).toBe(orange);
});

test('the page text colour reaches widgets that have none of their own', async ({ page }) => {
  await openWith(page, ready, '#/settings/appearance');
  await choose(page, 'Text colour', '#20352a');

  for (const name of ['.greeting', '.quote']) {
    await expect(page.locator(name).first()).toHaveCSS('color', 'rgb(32, 53, 42)');
  }
});

test('shares only the look, and leaves the layout of whoever opens it', async ({
  page,
  context,
}) => {
  const links = [{ name: 'Letter', url: 'https://example.com', key: '1', iconType: 'letter' }];
  const withLinks = { quicklinksenabled: 'true', quicklinks: JSON.stringify(links) };

  await openWith(page, { ...ready, ...withLinks }, '#/settings/appearance');
  await choose(page, 'Accent colour', '#5a4fcf');
  await page.getByRole('button', { name: 'Close', exact: true }).click();

  await page.locator('[data-page]').click({ button: 'right', position: { x: 640, y: 40 } });
  await page.getByRole('menuitem', { name: 'Share my setup' }).click();

  const quickLinks = page.getByRole('checkbox', { name: /Quick links/ });

  await quickLinks.check();
  await settled(page.getByRole('dialog'));

  const size = await page.getByRole('dialog').boundingBox();

  await page.getByRole('checkbox', { name: /Only the look/ }).check();
  await expect(quickLinks).toBeDisabled();
  await expect(quickLinks).not.toBeChecked();
  expect(await page.getByRole('dialog').boundingBox()).toEqual(size);

  const link = await page.getByRole('textbox', { name: 'Link' }).inputValue();

  const other = await context.newPage();
  const mine = { ...ready, notesEnabled: 'true', notes: 'mine' };

  await openWith(other, mine, `#/setup/${link.split(/[#?]/)[1]!}`);

  const orange = await colourOf(other, '--brand');

  await expect.poll(() => stored(other, 'settings:widgets')).toBeTruthy();

  const layout = await stored(other, 'settings:widgets');

  await other.getByRole('button', { name: 'Use this setup' }).click();

  await expect.poll(() => colourOf(other, '--brand')).not.toBe(orange);
  expect((await stored(other, 'settings:widgets'))?.items).toEqual(layout?.items);
});

test('a widget can have a background of its own', async ({ page }) => {
  await openWith(page, ready, '#/settings/appearance');
  await page.getByRole('radio', { name: 'Solid', exact: true }).first().click();

  await page.evaluate(() => (location.hash = '#/settings/widgets/time'));
  await page
    .getByRole('radiogroup', { name: 'Background', exact: true })
    .getByRole('radio', { name: 'Glass' })
    .click();

  await expect
    .poll(async () => (await stored(page, 'settings:time'))?.surface)
    .toMatchObject({ custom: true, background: 'glass' });
});

const night = { name: 'Night', background: '#1a1b26', text: '#c0caf5', accent: '#7aa2f7' };

async function openThemes(page: Page) {
  await page.route('https://muetab.com/marketplace/themes**', (route) => {
    const apply = (theme: object) => {
      const message = JSON.stringify({ type: 'marketplace:theme:apply', payload: { theme } });

      return `parent.postMessage(${message}, "*")`;
    };

    return route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html>
        <button onclick='${apply(night)}'>Night</button>
        <button onclick='${apply({ ...night, background: 'red' })}'>Broken</button>`,
    });
  });

  await page.evaluate(() => (location.hash = '#/discover/themes'));

  return page.frameLocator('iframe');
}

test('a theme from Discover colours settings and cards', async ({ page }) => {
  await openWith(page, { ...ready, theme: 'light', offlineMode: 'false' }, '#/settings/appearance');
  await expect(page.getByRole('radio', { name: 'Custom' })).toBeVisible();

  const light = await colourOf(page, '--card');
  const frame = await openThemes(page);

  await frame.getByRole('button', { name: 'Broken' }).click();
  await expect.poll(() => colourOf(page, '--card')).toBe(light);

  await frame.getByRole('button', { name: 'Night' }).click();
  await expect.poll(() => colourOf(page, '--card')).toBe('rgb(26 27 38)');
  await expect(page.locator('body')).toHaveClass(/dark/);

  await page.reload();
  await expect.poll(() => colourOf(page, '--glass-tint')).toBe('rgb(43 51 76)');

  await page.evaluate(() => (location.hash = '#/settings/appearance'));
  await expect(page.getByText('Night', { exact: true })).toBeVisible();
  await page.getByRole('switch', { name: 'Apply to widgets' }).click();
  await expect
    .poll(() => {
      return page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--glass-tint'));
    })
    .toMatch(/^#0{3,6}$/);

  await expect.poll(() => colourOf(page, '--card')).toBe('rgb(26 27 38)');

  await page.getByRole('radio', { name: 'Light' }).check({ force: true });
  await expect.poll(() => colourOf(page, '--card')).toBe(light);
});

test('gives back colours someone chose, after trying a theme', async ({ page }) => {
  await openWith(page, { ...ready, offlineMode: 'false' }, '#/settings/appearance');
  await page.getByRole('radio', { name: 'Custom' }).check({ force: true });
  await choose(page, 'Background', '#203040');
  await expect.poll(() => colourOf(page, '--card')).toBe('rgb(32 48 64)');

  const frame = await openThemes(page);

  await frame.getByRole('button', { name: 'Night' }).click();
  await expect.poll(() => colourOf(page, '--card')).toBe('rgb(26 27 38)');

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => colourOf(page, '--card')).toBe('rgb(32 48 64)');
});

test('a page without a background follows the theme, whatever the device prefers', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openWith(page, { ...ready, background: 'false' }, '#/settings/appearance');

  const body = page.locator('body');
  const greeting = page.locator('#widgets .greeting');

  await expect(body).toHaveCSS('background-color', 'rgb(10, 10, 10)');
  await expect(greeting).toHaveCSS('color', 'rgb(245, 243, 241)');

  await page.getByRole('radio', { name: 'Light' }).check({ force: true });
  await expect(body).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(greeting).toHaveCSS('color', 'rgb(20, 17, 15)');
});

test('the automatic theme follows the device while a tab is open', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openWith(page, { ...ready, theme: 'auto' });

  await expect(page.locator('body')).toHaveClass(/light/);
  await expect(page.locator('body')).toHaveCSS('color-scheme', 'light');

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('body')).toHaveClass(/dark/);
  await expect(page.locator('body')).toHaveCSS('color-scheme', 'dark');
});

test('writes each font in itself without asking another site', async ({ page }) => {
  const requests: string[] = [];

  page.on('request', (request) => {
    if (/googleapis|gstatic|bunny/.test(request.url())) {
      requests.push(request.url());
    }
  });

  await openWith(page, { ...ready, offlineMode: 'false' }, '#/settings/appearance');
  await page.getByRole('button', { name: /^Widgets: Typeface/ }).click();

  const option = page.getByRole('option', { name: 'Lobster', exact: true });

  await option.scrollIntoViewIfNeeded();
  await expect(option.locator('span').first()).toHaveCSS('font-family', /^"?Preview Lobster"?,/);

  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.fonts].some(
          ({ family, status }) => family.includes('Preview Lobster') && status === 'loaded',
        ),
      ),
    )
    .toBe(true);

  expect(requests).toEqual([]);
});

test('gives settings and widgets each their own font, down to the last word', async ({ page }) => {
  await openWith(page, { ...ready, todoEnabled: 'true' }, '#/settings/appearance');

  const choose = async (name: string, font: string) => {
    await page.getByRole('button', { name: new RegExp(`^${name}: Typeface`) }).click();
    await page.getByRole('option', { name: `${font} On this device` }).click();
  };

  const settings = page.locator('#modal');
  const title = settings.getByRole('heading', { level: 1 });
  const row = settings.getByText('Font source', { exact: true });
  const greeting = page.locator('#widgets .greeting');
  const search = page.locator('#searchtext');

  await choose('Settings', 'Serif');
  await expect(title).toHaveCSS('font-family', /^serif/);
  await expect(row).toHaveCSS('font-family', /^serif/);
  await expect(greeting).toHaveCSS('font-family', /^"?Lexend Deca Display/);
  await expect(search).toHaveCSS('font-family', /^"?Lexend Deca/);

  await choose('Widgets', 'Monospace');
  await expect(greeting).toHaveCSS('font-family', /^monospace/);
  await expect(search).toHaveCSS('font-family', /^monospace/);
  await expect(title).toHaveCSS('font-family', /^serif/);
});

test('tells Discover which font settings use', async ({ page }) => {
  await page.route('https://muetab.com/marketplace?*', (route) => {
    return route.fulfill({
      contentType: 'text/html',
      body: `<output></output><script>
        addEventListener('message', ({ data }) => {
          if (data.type === 'marketplace:config') {
            document.querySelector('output').textContent = JSON.stringify(data.payload.font);
          }
        });
        parent.postMessage({ type: 'marketplace:ready', payload: null }, '*');
      </script>`,
    });
  });

  await openWith(page, { ...ready, offlineMode: 'false', settingsFont: 'monospace' }, '#/discover');

  await expect(page.frameLocator('iframe').first().locator('output')).toHaveText(
    '{"family":"monospace","source":"google"}',
  );
});
