import { expect, type Locator, type Page, test } from '@playwright/test';

import { openWith, ready, reloadWithWidgets, settled, stored } from '../helpers';

const maximise = (page: Page) => page.getByRole('button', { name: 'Maximise', exact: true });
const clock = (page: Page) => page.locator('#widgets .clock');

const placeOf = async (page: Page, id: string) => {
  const { x, y, width, height } = (await page.locator(`[data-widget="${id}"]`).boundingBox())!;

  return { x: Math.round(x), y: Math.round(y), right: x + width, bottom: y + height };
};

test('shows maximise, refresh and settings in their 7.x order in the corner', async ({ page }) => {
  await openWith(page, ready);

  const cog = await placeOf(page, 'settingsButton');
  const refresh = await placeOf(page, 'refresh');
  const other = await placeOf(page, 'maximise');

  expect(refresh.y).toBe(16);
  expect(other.y).toBe(16);
  expect(cog.right).toBeCloseTo(1264, 0);
  expect(cog.x - refresh.right).toBeCloseTo(8, 0);
  expect(refresh.x - other.right).toBeCloseTo(8, 0);
});

test('comes back from maximised with the button or Escape', async ({ page }) => {
  await openWith(page, ready);

  const credit = page.locator('.photoInformationHolder');

  await expect(credit).toBeVisible();
  await maximise(page).click();
  await expect(clock(page)).toBeHidden({ timeout: 1500 });
  await expect(credit).toBeHidden();
  await expect(maximise(page)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reload page' })).toBeHidden();
  await maximise(page).click();
  await expect(clock(page)).toBeVisible();
  await expect(credit).toBeVisible();

  await maximise(page).click();
  await expect(clock(page)).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(clock(page)).toBeVisible();
});

test('fades widgets out and back in, but not the maximise button', async ({ page }) => {
  await openWith(page, ready);
  await settled(page.locator('#widgets'));

  await page.evaluate(() => {
    const seen: string[] = [];

    Object.assign(window, { seen });

    document.addEventListener('animationstart', ({ animationName, target }) => {
      const id = (target as Element).closest('[data-widget]')?.getAttribute('data-widget');

      seen.push(`${id} ${animationName}`);
    });
  });

  const seen = () => page.evaluate(() => (window as unknown as { seen: string[] }).seen);

  await maximise(page).click();
  await expect.poll(seen).toContain('time fadeOut');
  await expect(clock(page)).toBeHidden();

  await maximise(page).click();
  await expect.poll(seen).toContain('time fadeIn');
  await expect(clock(page)).toBeVisible();

  expect((await seen()).filter((entry) => entry.startsWith('maximise '))).toEqual([]);
});

test('comes back when the maximise button is removed', async ({ page }) => {
  await openWith(page, ready);

  await maximise(page).click();
  await maximise(page).click({ button: 'right' });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(clock(page)).toBeHidden();

  await maximise(page).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(maximise(page)).toHaveCount(0);
  await expect(clock(page)).toBeVisible();

  await clock(page).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Undo' }).click();
  await expect(maximise(page)).toBeVisible();
  await expect(clock(page)).toBeVisible();
});

test('keeps the maximise button usable inside a group', async ({ page }) => {
  await openWith(page, { ...ready, refresh: 'true' });

  await reloadWithWidgets(page, (items) => [
    ...items.map((item) => {
      return item.id === 'maximise' ? { ...item, position: null, column: 'group-1' } : item;
    }),
    {
      id: 'group-1',
      type: 'group',
      position: { anchor: 'left', x: 40, y: 0 },
      width: null,
      height: null,
      settings: { background: 'glass', description: 'Buttons' },
    },
  ]);

  const description = page.getByText('Buttons', { exact: true });

  await expect(description).toBeVisible();
  await maximise(page).click();
  await expect(description).toBeHidden();
  await maximise(page).click();
  await expect(description).toBeVisible();
});

test('only shows on hover when asked, and always for the keyboard and editor', async ({ page }) => {
  await openWith(page, { ...ready, navbarHover: 'true' });

  const button = page.getByRole('button', { name: 'Reload page' });
  const fade = button.locator('..');

  await page.mouse.move(400, 500);
  await expect(fade).toHaveCSS('opacity', '0');
  await page.mouse.move(1180, 40);
  await expect(fade).toHaveCSS('opacity', '1');
  await page.mouse.move(400, 500);
  await expect(fade).toHaveCSS('opacity', '0');

  await maximise(page).focus();
  await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  await expect(fade).toHaveCSS('opacity', '1');

  await page.goto('/#/edit');
  await page.mouse.move(400, 500);
  await expect(fade).toHaveCSS('opacity', '1');
});

test('lets two refresh buttons do different things', async ({ page }) => {
  await openWith(page, {
    ...ready,
    refreshOption: 'quote',
    quoteType: 'custom',
    customQuote: JSON.stringify([
      { quote: 'First', author: '' },
      { quote: 'Second', author: '' },
    ]),
  });

  const quote = page.locator('#widgets .quote');
  const newQuote = page.getByRole('button', { name: 'New quote', exact: true });

  await newQuote.click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Duplicate' }).click();
  await expect(newQuote).toHaveCount(2);

  await newQuote.last().click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
  await page.getByRole('complementary').getByRole('combobox', { name: 'Refresh' }).click();
  await page.getByRole('option', { name: 'Page' }).click();
  await page.getByRole('complementary').getByRole('button', { name: 'Close' }).click();
  await expect(newQuote).toHaveCount(1);

  const reload = page.getByRole('button', { name: 'Reload page' });

  await expect(newQuote.locator('.lucide-quote')).toBeVisible();
  await expect(newQuote.locator('.lucide-refresh-cw')).toHaveCount(0);
  await expect(reload.locator('.lucide-refresh-cw')).toBeVisible();
  await expect(reload.locator('.lucide-quote')).toHaveCount(0);

  await page.goto('/#/settings/widgets');

  const row = (name: string) => page.locator('#modal li').filter({ hasText: name });

  await expect(row('New quote').locator('.lucide-quote')).toBeVisible();
  await expect(row('Refresh').locator('.lucide-quote')).toHaveCount(0);
  await page.goto('/#/');
  await expect(page.locator('#modal')).toHaveCount(0);

  const before = await quote.textContent();

  await newQuote.click();
  await expect.poll(() => quote.textContent()).not.toBe(before);

  await Promise.all([page.waitForEvent('load'), reload.click()]);
});

test('puts the 7.x navbar settings on both widgets', async ({ page }) => {
  await openWith(page, { ...ready, view: 'false', refreshOption: 'background', zoomNavbar: '150' });

  await expect(maximise(page)).toHaveCount(0);

  const button = page.getByRole('button', { name: 'New background' });
  const box = (await button.boundingBox())!;
  const cog = await placeOf(page, 'settingsButton');

  expect(cog.right).toBeCloseTo(1264, 0);
  expect(cog.x - (box.x + box.width)).toBeCloseTo(8, 0);
  expect(box.width).toBeCloseTo(52.8, 0);
  expect(await stored(page, 'settings:navbar')).toBeNull();
});

for (const width of [360, 640, 900]) {
  test(`keeps everything apart at ${width}px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await openWith(page, { ...ready, searchBar: 'true' });
    await expect(clock(page)).toBeVisible();
    await expect(page.locator('#searchtext')).toBeVisible();

    const boxes = await page
      .locator('#widgets > [data-widget], [data-control]')
      .evaluateAll((elements) =>
        elements
          .filter((element) => element.clientWidth > 0)
          .map((element) => {
            const { left, top, right, bottom } = element.getBoundingClientRect();
            const name = element.getAttribute('data-widget') ?? 'photo';

            return { name, left, top, right, bottom };
          }),
      );

    const clashes = boxes.flatMap((a, index) =>
      boxes
        .slice(index + 1)
        .filter((b) => {
          return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        })
        .map((b) => `${a.name} and ${b.name}`),
    );

    expect(boxes.length).toBeGreaterThanOrEqual(7);
    expect(boxes.every(({ left, right }) => left >= 0 && right <= width)).toBe(true);
    expect(clashes).toEqual([]);
  });
}

const settingsButton = (page: Page) =>
  page.locator('#widgets [data-widget="settingsButton"] button');

test('opens settings from its own button by click and keyboard', async ({ page }) => {
  await openWith(page, ready);

  await settingsButton(page).click();
  await expect(page).toHaveURL(/#\/settings/);
  await expect(page.locator('#modal')).toBeVisible();
  await page.goto('/#/');
  await expect(page.locator('#modal')).toHaveCount(0);

  await settingsButton(page).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#modal')).toBeVisible();
});

test('puts settings, refresh and maximise in the corner of a new install', async ({ page }) => {
  await openWith(page, {}, '?nointro=true');
  await expect(settingsButton(page)).toBeVisible();

  const [cog, refresh, other] = await Promise.all(
    ['settingsButton', 'refresh', 'maximise'].map((id) => placeOf(page, id)),
  );

  expect(cog!.right).toBeCloseTo(1264, 0);
  expect(cog!.x - refresh!.right).toBeCloseTo(8, 0);
  expect(refresh!.x - other!.right).toBeCloseTo(8, 0);
});

test('adds settings once for an existing page and leaves it removed', async ({ page }) => {
  await openWith(page, { ...ready, refresh: 'true' });

  const cog = await placeOf(page, 'settingsButton');

  expect(cog.right).toBeCloseTo(1264, 0);
  await expect(settingsButton(page)).toHaveCount(1);
  await page.waitForLoadState('networkidle');
  await page.reload();
  await expect(settingsButton(page)).toHaveCount(1);

  await settingsButton(page).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(settingsButton(page)).toHaveCount(0);

  await page.waitForLoadState('networkidle');
  await page.reload();
  await expect(clock(page)).toBeVisible();
  await expect(settingsButton(page)).toHaveCount(0);
});

test('moves the new settings button off a widget that is already there', async ({ page }) => {
  await openWith(page, { ...ready, order: '["time"]' });

  await page.evaluate(() => localStorage.removeItem('settings:settingsButton'));

  await reloadWithWidgets(page, (items) => {
    return items
      .filter(({ id }) => id !== 'settingsButton')
      .map((item) => {
        return item.id === 'time'
          ? { ...item, position: { anchor: 'top-right', x: 118, y: 16 } }
          : item;
      });
  });

  await expect
    .poll(async () => {
      const cog = await placeOf(page, 'settingsButton');
      const time = await placeOf(page, 'time');

      return cog.right <= time.x || cog.x >= time.right || cog.y >= time.bottom;
    })
    .toBe(true);
});

type Box = { x: number; y: number; width: number; height: number };

const boxOf = async (locator: Locator) => (await locator.boundingBox())!;

const apart = (a: Box, b: Box) => {
  return (
    a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y
  );
};

const withApps = {
  ...ready,
  appsEnabled: 'true',
  applinks: '[{"name":"Mail","url":"https://mail.test","key":"1"}]',
};

const place = async (page: Page, id: string, position: object) => {
  await reloadWithWidgets(page, (items) => {
    return items.map((item) => (item.id === id ? { ...item, position } : item));
  });

  await page.waitForTimeout(500);
};

const EDGES = [
  { anchor: 'top-right', x: 320, y: 16 },
  { anchor: 'left', x: 300, y: 0 },
  { anchor: 'bottom-right', x: 320, y: 16 },
];

for (const id of ['refresh', 'maximise', 'settingsButton', 'quicklinks-apps']) {
  test(`shows the move pill clear of ${id} and its popup`, async ({ page }) => {
    await openWith(page, withApps);

    const button = page.locator(`[data-widget="${id}"] button`);
    const pill = page.getByRole('button', { name: /^Move / });
    const popup = page.getByRole('dialog');

    for (const position of EDGES) {
      await place(page, id, position);
      await button.hover();

      if (id === 'quicklinks-apps') {
        await expect(popup).toBeVisible();
        await button.hover({ position: { x: 14, y: 14 } });
      }

      await expect(pill).toBeVisible();
      await page.waitForTimeout(300);

      const shownAt = await boxOf(pill);

      expect(apart(shownAt, await boxOf(button))).toBe(true);

      if (id === 'quicklinks-apps') {
        expect(apart(shownAt, await boxOf(popup.locator('.glass').first()))).toBe(true);
      }

      await page.mouse.move(700, 660);
      await expect(pill).toHaveCount(0);
    }

    await place(page, id, EDGES[1]!);
    await button.hover();
    await button.hover({ position: { x: 14, y: 14 } });
    await pill.hover();
    await expect(popup).toHaveCount(0);
    await page.waitForTimeout(300);

    const before = { pill: await boxOf(pill), button: await boxOf(button) };

    await page.mouse.down();
    await page.mouse.move(700, 300, { steps: 6 });

    await expect(async () => {
      const during = { pill: await boxOf(pill), button: await boxOf(button) };

      expect(during.button.x).not.toBeCloseTo(before.button.x, 0);
      expect(during.pill.x - during.button.x).toBeCloseTo(before.pill.x - before.button.x, 0);
      expect(during.pill.y - during.button.y).toBeCloseTo(before.pill.y - before.button.y, 0);
    }).toPass({ timeout: 5000 });

    await page.mouse.up();
    await expect(page).not.toHaveURL(/#\/edit/);
  });
}

test('hides a converted quick links button along with the others', async ({ page }) => {
  await openWith(page, { ...withApps, navbarHover: 'true' });

  const fade = page.locator('.quicklinks-button');
  const button = fade.getByRole('button');

  await page.mouse.move(400, 500);
  await expect(fade).toHaveCSS('opacity', '0');
  await button.hover();
  await expect(fade).toHaveCSS('opacity', '1');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.mouse.move(400, 500);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(fade).toHaveCSS('opacity', '0');

  await page.goto('/#/settings/widgets/quicklinks-apps');
  await expect(page.getByRole('switch', { name: 'Only display on hover' })).toBeChecked();
});

test('keeps notes and todos from 7.x behind buttons until they are opened', async ({ page }) => {
  await openWith(page, {
    ...ready,
    notes: 'Private note',
    notesEnabled: 'true',
    todo: '[{"value":"Milk","done":false}]',
    todoEnabled: 'true',
  });

  const trigger = page.getByRole('button', { name: 'Notes', exact: true });
  const popup = page.getByRole('dialog', { name: 'Notes', exact: true });
  const text = popup.getByRole('textbox', { name: 'Notes' });

  await expect(trigger).toBeVisible();
  await expect(page.locator('.notesContainer')).toHaveCount(0);

  await trigger.click();
  await expect(text).toBeFocused();
  await text.fill('Changed');
  await page.mouse.move(400, 600);
  await page.waitForTimeout(400);
  await expect(text).toHaveValue('Changed');

  await page.keyboard.press('Escape');
  await expect(popup).toHaveCount(0);

  await page.keyboard.press('t');
  await expect(page.getByRole('textbox', { name: 'Add a todo' })).toBeFocused();
  await page.keyboard.type('Bread');
  await page.keyboard.press('Enter');
  await expect(page.locator('.todoContainer')).toContainText('2 left');

  await page.waitForTimeout(400);
  await page.mouse.click(400, 600);
  await expect(page.locator('.todoContainer')).toHaveCount(0);

  await trigger.click();
  await popup.getByRole('button', { name: 'Pin' }).click();
  await page.reload();
  await expect(text).toHaveValue('Changed');

  await page.goto('/#/settings/widgets/notes');
  await page.locator('#modal').getByText('On the page').click();
  await expect(page.locator('#widgets .notesContainer')).toHaveCount(1);
});
