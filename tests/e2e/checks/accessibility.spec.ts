import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { mockNetwork, openWith, ready, settled, stored } from '../helpers';

const STANDARDS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const OVER_A_PHOTO = ['color-contrast'];
const THEMES = ['light', 'dark'];
const CLASSIC = '1gxvtDGzcQzoMxNiAXBJgsYukpELPqCcivlHNhKQUC5SEMlDJAAA';

const WIDGETS = [
  'countdown',
  'date',
  'greeting',
  'maximise',
  'message',
  'news',
  'notes',
  'photoArrows',
  'pomodoro',
  'quicklinks',
  'quote',
  'quoteInfo',
  'refresh',
  'search',
  'settingsButton',
  'time',
  'todo',
  'weather',
];

const COPIES = ['group', 'embed'];

const PAGES = [
  '/settings/widgets',
  '/settings/widgets/add',
  ...[...WIDGETS, ...COPIES].map((widget) => `/settings/widgets/${widget}`),
  '/settings/widgets/greeting/events',
  '/settings/widgets/news/sources',
  '/settings/widgets/quicklinks/links',
  '/settings/widgets/quote/hidden',
  '/settings/widgets/quote/source',
  '/settings/widgets/time/cities',
  '/settings/background',
  '/settings/background/hidden',
  '/settings/background/photo',
  '/settings/background/source',
  '/settings/appearance',
  '/settings/general',
  '/settings/general/custom-css',
  '/settings/general/keybinds',
  '/settings/general/language',
  '/settings/stats',
  '/settings/about',
  '/settings/about/changelog',
  '/library/added',
];

const quotes = {
  id: 'quotes',
  name: 'Quotes',
  type: 'quotes',
  author: 'Ada',
  version: '1.0.0',
  sideload: true,
  quotes: [{ quote: 'Hello', author: 'Ada' }],
};

const written = {
  'settings:quicklinks': {
    links: [
      { name: 'Example', url: 'https://example.com', key: '1' },
      { name: 'Another', url: 'https://example.org', key: '2', groupId: 'a' },
    ],
    groups: [{ id: 'a', name: 'Work' }],
    grouped: true,
  },
  'settings:todo': {
    items: [
      { id: 'a', value: 'Write tests', done: false },
      { id: 'b', value: 'Read them', done: true },
    ],
  },
  'settings:notes': { id: 'a', text: 'A note', others: [{ id: 'b', text: 'Two', pinned: true }] },
  'settings:quote': { custom: [{ quote: 'Be kind', author: 'Ada' }], exclude: ['Goodbye'] },
  'settings:message': { messages: ['Well done'] },
  'settings:background': { exclude: ['https://img.test/a.jpg'] },
  'library:installed': [quotes],
};

async function openWithEveryWidget(page: Page, settings = {}, hash = '') {
  await openWith(page, { ...ready, ...settings });
  await expect.poll(() => stored(page, 'settings:widgets')).toBeTruthy();

  await page.evaluate(
    ([content, widgets, copies, path]) => {
      const change = (key: string, value: object) => {
        const current = JSON.parse(localStorage.getItem(key) ?? '{}');
        const next = Array.isArray(value) ? value : { ...current, ...value };

        localStorage.setItem(key, JSON.stringify(next));
      };

      Object.entries(content).forEach(([key, value]) => change(key, value));
      widgets.forEach((type) => change(`settings:${type}`, { enabled: true }));

      const { items } = JSON.parse(localStorage.getItem('settings:widgets')!);

      const added = copies.map((type) => ({
        id: type,
        type,
        position: { anchor: 'bottom-right', x: 16, y: 16 },
        width: null,
        height: null,
        settings: {},
      }));

      change('settings:widgets', { items: [...items, ...added] });
      location.hash = path;
    },
    [written, WIDGETS, COPIES, hash] as const,
  );

  await page.reload();
}

async function expectAccessible(page: Page, area = 'body', skip: string[] = []) {
  await settled(page.locator(area).first());

  const { violations } = await new AxeBuilder({ page })
    .include(area)
    .withTags(STANDARDS)
    .disableRules(skip)
    .analyze();

  const problems = violations.flatMap(({ id, help, nodes }) => {
    return nodes.map(({ target, html }) => `${id}: ${help} at ${target.join(' ')} ${html}`);
  });

  expect(problems).toEqual([]);
}

test('checks every widget there is', async ({ page }) => {
  await openWith(page, ready);

  const types = async () => {
    const widgets = await stored(page, 'settings:widgets');

    return widgets?.items.map(({ type }: { type: string }) => type).sort();
  };

  await expect.poll(types).toEqual([...WIDGETS].sort());
});

for (const theme of THEMES) {
  test.describe(`in the ${theme} theme`, () => {
    for (const path of PAGES) {
      test(`${path} is accessible`, async ({ page }) => {
        await openWithEveryWidget(page, { theme }, `#${path}`);
        await expect(page.locator('#modal').getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page).toHaveURL(new RegExp(`#${path}$`));
        await expectAccessible(page, '#modal');
      });
    }

    for (const background of ['true', 'false']) {
      const kind = background === 'true' ? 'with' : 'without';

      test(`the page is accessible ${kind} a background`, async ({ page }) => {
        await openWithEveryWidget(page, { theme, background });

        for (const type of WIDGETS) {
          await expect(page.locator(`#widgets [data-widget="${type}"]`)).toBeAttached();
        }

        await expectAccessible(page, 'body', background === 'true' ? OVER_A_PHOTO : []);
      });
    }

    test('the layout editor is accessible', async ({ page }) => {
      await openWithEveryWidget(page, { theme }, '#/edit/time');
      await expect(page.getByRole('complementary', { name: 'Edit layout' })).toBeVisible();
      await expectAccessible(page, 'body', OVER_A_PHOTO);
    });

    test('the menus of the page are accessible', async ({ page }) => {
      await openWith(page, { ...ready, theme });
      await page.locator('[data-page]').click({ button: 'right', position: { x: 640, y: 40 } });

      await expectAccessible(page, '[role="menu"]');
      await page.getByRole('menuitem', { name: 'Add a widget' }).click();
      await expect(page.getByRole('menuitem', { name: 'World clock' })).toBeVisible();
      await expectAccessible(page, '[role="menu"]');
    });

    test('the dialogs are accessible', async ({ page }) => {
      await openWith(page, { ...ready, theme });
      await expect(page.locator('#widgets .clock')).toBeVisible();
      await page.locator('body').press('?');
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectAccessible(page, '[role="dialog"]');
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);

      await page.locator('[data-page]').click({ button: 'right', position: { x: 640, y: 40 } });

      await page.getByRole('menuitem', { name: 'Share my setup' }).click();
      await expect(page.getByRole('textbox', { name: 'Link' })).toBeVisible();
      await expectAccessible(page, '[role="dialog"]');
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);

      await page.evaluate((code) => (location.hash = `#/setup/${code}`), CLASSIC);
      await expect(page.getByRole('dialog')).toContainText('Use this setup');
      await expectAccessible(page, '[role="dialog"]');
    });
  });
}

test('the welcome and the tour are accessible', async ({ page }) => {
  await mockNetwork(page);
  await page.goto('/');
  await page.getByLabel('Your name').fill('Grace');
  await expectAccessible(page, '[role="dialog"]');
  await page.getByLabel('Your name').press('Enter');
  await expect(page.getByRole('button', { name: 'Just the clock' })).toBeVisible();
  await expectAccessible(page, '[role="dialog"]');
  await page.getByRole('button', { name: 'Start using Mue' }).click();
  await expect(page.locator('[data-tour]')).toBeVisible();
  await expectAccessible(page, '[role="dialog"]');
});

test('settings are accessible from right to left', async ({ page }) => {
  await openWithEveryWidget(page, { language: 'ar' }, '#/settings/widgets/quicklinks/links');
  await expect(page.locator('#modal').getByRole('heading', { level: 1 })).toBeVisible();
  await expectAccessible(page, '#modal');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('settings and the page are accessible', async ({ page }) => {
    await openWithEveryWidget(page, {}, '#/settings/general');
    await expect(page.locator('#modal').getByRole('heading', { level: 1 })).toBeVisible();
    await expectAccessible(page, '#modal');
    await page.keyboard.press('Escape');
    await expect(page.locator('#modal')).toHaveCount(0);
    await expectAccessible(page, 'body', OVER_A_PHOTO);
  });
});

test('reads out the analogue clock and the name of an icon', async ({ page }) => {
  await openWith(page, {
    ...ready,
    time: 'true',
    timeType: 'analogue',
    quicklinksenabled: 'true',
    quicklinks: JSON.stringify([{ name: 'Example', url: 'https://example.com', key: '1' }]),
  });

  await expect(page.getByRole('img', { name: /^\d{1,2}:\d{2}/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Example', exact: true })).toBeVisible();
});
