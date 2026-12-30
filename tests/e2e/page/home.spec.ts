import { expect, test, type Locator, type Page } from '@playwright/test';

import { openWith, ready, stored } from '../helpers';

const home = {
  ...ready,
  searchBar: 'true',
  view: 'true',
  background: 'true',
  greeting: 'true',
  greetingName: 'Ada',
  time: 'true',
  date: 'true',
  quote: 'true',
  quoteType: 'custom',
  customQuote: JSON.stringify([{ quote: 'Test Quote', author: 'Test Author' }]),
  quicklinksenabled: 'true',
  quicklinks: JSON.stringify([{ name: 'Example', url: 'https://example.com', key: '1' }]),
  message: 'true',
  messages: JSON.stringify(['Test Message']),
  order: JSON.stringify(['greeting', 'time', 'quicklinks', 'quote', 'date', 'message']),
};

test.beforeEach(async ({ page }) => {
  await openWith(page, home);
});

test('shows every enabled widget', async ({ page }) => {
  await expect(page.locator('.greeting')).toContainText('Ada');
  await expect(page.locator('.clock-container')).toBeVisible();
  await expect(page.locator('.date')).toBeVisible();
  await expect(page.locator('.quotediv')).toContainText('Test Quote');
  await expect(page.locator('.quicklinkscontainer a')).toHaveCount(1);
  await expect(page.locator('.message')).toContainText('Test Message');
});

test('keeps separate notes across reloads', async ({ page }) => {
  const notes = page.locator('#widgets').getByRole('textbox', { name: 'Notes' });

  const add = async (name: string) => {
    await page.locator('[data-page]').click({ button: 'right', position: { x: 300, y: 200 } });
    await page.getByRole('menuitem', { name: 'Add a widget' }).click();
    await page.getByRole('menuitem', { name, exact: true }).click();
  };

  await add('Notes');
  await notes.fill('First note');
  await add('Notes');
  await expect(notes).toHaveCount(2);
  await notes.last().fill('Second note');
  await page.reload();
  await expect(notes.first()).toHaveValue('First note');
  await expect(notes.last()).toHaveValue('Second note');
});

const addTodos = async (page: Page, items: string[]) => {
  await page.locator('[data-page]').click({ button: 'right', position: { x: 300, y: 200 } });
  await page.getByRole('menuitem', { name: 'Add a widget' }).click();
  await page.getByRole('menuitem', { name: 'Todo', exact: true }).click();

  const todo = page.locator('.todoContainer');
  const draft = todo.getByRole('textbox', { name: 'Add a todo' });

  for (const item of items) {
    await draft.fill(item);
    await draft.press('Enter');
  }

  const labels = () => {
    return todo
      .getByRole('checkbox')
      .evaluateAll((boxes) => boxes.map((box) => box.getAttribute('aria-label')));
  };

  return { todo, labels };
};

test('moves finished todos below the others and clears them', async ({ page }) => {
  const { todo, labels } = await addTodos(page, ['Milk', 'Bread', 'Eggs']);
  const clear = todo.getByRole('button', { name: 'Clear completed' });

  await todo.getByRole('checkbox', { name: 'Milk' }).click();
  await expect(todo).toContainText('2 left');
  await expect.poll(labels).toEqual(['Bread', 'Eggs', 'Milk']);

  await page.reload();
  await expect.poll(labels).toEqual(['Bread', 'Eggs', 'Milk']);

  await todo.getByRole('checkbox', { name: 'Milk' }).click();
  await expect.poll(labels).toEqual(['Bread', 'Eggs', 'Milk']);
  await expect(clear).toHaveCount(0);

  await todo.getByRole('checkbox', { name: 'Bread' }).click();
  await clear.click();
  await expect.poll(labels).toEqual(['Eggs', 'Milk']);
});

test('drags todos up and down only', async ({ page }) => {
  const { todo, labels } = await addTodos(page, ['Milk', 'Bread', 'Eggs']);
  const row = todo.locator('[data-row]').first();
  const handle = row.getByRole('button', { name: 'Reorder' });

  await row.hover();
  await page.waitForTimeout(400);

  const start = (await row.boundingBox())!;
  const grip = (await handle.boundingBox())!;
  const from = { x: grip.x + grip.width / 2, y: grip.y + grip.height / 2 };

  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 120, from.y + 40, { steps: 6 });
  expect((await row.boundingBox())!.x).toBeCloseTo(start.x, 0);

  await page.mouse.move(from.x + 120, from.y + 500, { steps: 6 });

  const list = (await todo.locator('[data-row]').first().locator('..').boundingBox())!;
  const dragged = (await row.boundingBox())!;

  expect(dragged.y + dragged.height).toBeLessThanOrEqual(list.y + list.height + 1);
  await page.mouse.up();
  await expect.poll(labels).toEqual(['Bread', 'Eggs', 'Milk']);
});

test('moves a todo with the keyboard, and says where it is going', async ({ page }) => {
  const { todo, labels } = await addTodos(page, ['Milk', 'Bread']);
  const said = page.getByRole('status').filter({ hasText: /position/i });

  await todo.locator('[data-row]').first().getByRole('button', { name: 'Reorder' }).focus();
  await page.keyboard.press('Space');
  await expect(said).toHaveText('Picked up from position 1 of 2');

  await expect(async () => {
    await page.keyboard.press('ArrowDown');
    await expect(said).toHaveText('Position 2 of 2', { timeout: 500 });
  }).toPass();

  await page.keyboard.press('Space');
  await expect(said).toHaveText('Dropped at position 2 of 2');
  await expect.poll(labels).toEqual(['Bread', 'Milk']);
});

test('renames a list from its title and its menu', async ({ page }) => {
  const { todo } = await addTodos(page, []);
  const field = todo.getByRole('textbox', { name: 'Rename' });

  await todo.getByRole('button', { name: 'Todo', exact: true }).click();
  await field.fill('Shopping');
  await field.press('Enter');

  const title = todo.getByRole('button', { name: 'Shopping' });

  await title.click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Rename' }).click();
  await expect(field).toBeFocused();
  await field.fill('Not this');
  await field.press('Escape');
  await expect(title).toBeVisible();
  await page.reload();
  await expect(title).toBeVisible();
});

test('maximises and restores the background', async ({ page }) => {
  await page.getByRole('button', { name: 'Maximise' }).click();
  await expect(page.locator('#widgets')).toBeHidden();
  await page.getByRole('button', { name: 'Maximise' }).click();
  await expect(page.locator('#widgets')).toBeVisible();
});

for (const [id, selector] of [
  ['greeting', '.greeting'],
  ['time', '.clock-container'],
  ['quote', '.quotediv'],
  ['date', '.date'],
  ['quicklinks', '.quicklinkscontainer'],
  ['message', '.message'],
  ['search', '#searchtext'],
] as const) {
  test(`removes ${id} from settings and puts it back`, async ({ page }) => {
    const widget = page.locator('#widgets').locator(selector);

    await page.evaluate((hash) => (location.hash = hash), `#/settings/widgets/${id}`);
    await page.getByRole('button', { name: 'Remove', exact: true }).first().click();
    await expect(widget).toHaveCount(0);
    await page.getByRole('button', { name: 'Undo' }).last().click();
    await expect(widget).toHaveCount(1);
  });
}

test('adds a second clock, drags it out of the column and undoes it', async ({ page }) => {
  await page.locator('[data-page]').click({ button: 'right', position: { x: 300, y: 200 } });
  await page.getByRole('menuitem', { name: 'Edit layout' }).click();
  await expect(page).toHaveURL(/#\/edit$/);

  const panel = page.getByRole('complementary', { name: 'Edit layout' });
  const clocks = page.locator('#widgets .clock');

  const toolbar = page.getByRole('toolbar', { name: 'Edit layout' });

  await expect(panel).toHaveCount(0);
  await expect(toolbar).toBeVisible();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await page.mouse.click(300, 200, { button: 'right' });
  await page.getByRole('menuitem', { name: 'Add a widget' }).click();
  await page.getByRole('menuitem', { name: 'Time', exact: true }).click();
  await expect(clocks).toHaveCount(2);
  await expect(panel.getByRole('button', { name: 'Position' })).toBeVisible();
  await expect(panel).toContainText('Middle column');

  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(toolbar).toHaveCount(0);

  const box = page.getByRole('button', { name: 'Time 2', exact: true });
  const start = (await box.boundingBox())!;

  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(400, 300, { steps: 5 });
  await expect(panel).toHaveCSS('opacity', '0');
  await page.mouse.up();

  await panel.getByRole('button', { name: 'Position' }).click();
  await expect(panel.getByRole('radio', { name: 'Free' })).toBeChecked();
  await panel.getByRole('button', { name: 'Undo' }).click();
  await expect(panel.getByRole('radio', { name: 'Centre', exact: true })).toBeChecked();
  await page.keyboard.press('Control+z');
  await expect(clocks).toHaveCount(1);
  await page.keyboard.press('Control+Shift+z');
  await expect(clocks).toHaveCount(2);
  await page.mouse.click(300, 200);
  await expect(page).not.toHaveURL(/#\/edit/);
});

test('moves a widget without dragging', async ({ page }) => {
  await page.goto('/#/edit/time');

  const panel = page.getByRole('complementary', { name: 'Edit layout' });
  const time = page.locator('#widgets > [data-widget="time"]');
  const greeting = page.locator('#widgets > [data-widget="greeting"]');
  const top = async (widget: typeof time) => (await widget.boundingBox())!.y;

  await panel.getByRole('button', { name: 'Position' }).click();
  await panel.getByRole('button', { name: 'Move up' }).click();
  await expect.poll(async () => (await top(time)) < (await top(greeting))).toBe(true);

  await panel.getByRole('button', { name: 'Top right' }).click();

  const refresh = (await page.locator('[data-widget="refresh"]').boundingBox())!;

  await expect.poll(() => top(time)).toBeGreaterThanOrEqual(refresh.y + refresh.height);
  await panel.getByRole('button', { name: 'Close' }).click();
  await expect(panel).toHaveCount(0);
});

test('duplicates a widget from its right-click menu and undoes it', async ({ page }) => {
  const searches = page.locator('#widgets').getByRole('textbox', { name: 'Search' });
  const quotes = page.locator('#widgets .quotediv');

  const choose = async (target: Locator, name: string) => {
    await target.click({ button: 'right' });
    await page.getByRole('menuitem', { name, exact: true }).click();
    await expect(page.getByRole('menu')).toHaveCount(0);
  };

  await choose(quotes, 'Duplicate');
  await expect(quotes).toHaveCount(2);
  await expect(quotes.last()).toContainText('Test Quote');
  await choose(quotes.last(), 'Undo');
  await expect(quotes).toHaveCount(1);

  const search = page.locator('[data-widget="search"]');

  await choose(search.locator('button').first(), 'Duplicate');
  await expect(searches).toHaveCount(2);

  const [first, second] = await Promise.all(
    [searches.first(), searches.last()].map((field) => field.boundingBox()),
  );

  expect(second!.y >= first!.y + first!.height || second!.x >= first!.x + first!.width).toBe(true);
  await choose(quotes, 'Undo');
  await expect(searches).toHaveCount(1);
});

test('moves a widget by the handle on its top edge', async ({ page }) => {
  const clock = page.locator('#widgets [data-widget="time"]');
  const handle = page.getByRole('button', { name: 'Move Time' });

  await page.waitForLoadState('networkidle');

  const start = (await clock.boundingBox())!;
  const middle = start.x + start.width / 2;

  await expect(async () => {
    await page.mouse.move(300, 200);
    await page.mouse.move(middle + 30, start.y + start.height / 2, { steps: 3 });
    await expect(handle).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 5000 });

  expect((await handle.boundingBox())!.y).toBeLessThan(start.y + start.height / 3);

  await handle.hover();
  await page.mouse.down();

  const gap = async () => {
    const [pill, box] = [(await handle.boundingBox())!, (await clock.boundingBox())!];

    return { x: Math.round(pill.x - box.x), y: Math.round(pill.y - box.y) };
  };

  const held = await gap();

  for (const [x, y] of [
    [500, 500],
    [250, 300],
  ] as const) {
    await page.mouse.move(x, y, { steps: 8 });

    const moved = await gap();

    expect(Math.abs(moved.x - held.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(moved.y - held.y)).toBeLessThanOrEqual(1);
  }

  await page.mouse.up();
  await expect.poll(async () => (await clock.boundingBox())!.x).toBeLessThan(start.x - 100);
  await expect(page).not.toHaveURL(/#\/edit/);

  await clock.click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Undo' }).click();

  await expect
    .poll(async () => {
      const { x, width } = (await clock.boundingBox())!;

      return x + width / 2;
    })
    .toBeCloseTo(middle, 0);

  await page.mouse.move(700, 700);
  await expect(handle).toHaveCount(0);
});

test('shows the move handle at rest but not while passing through', async ({ page }) => {
  const time = page.locator('#widgets [data-widget="time"]');
  const handle = page.getByRole('button', { name: /^Move / });

  await page.clock.install();
  await page.reload();
  await expect(time).toBeVisible();
  await page.clock.runFor(1000);
  await page.waitForLoadState('networkidle');
  await page.clock.pauseAt(Date.now() + 60_000);

  const clock = (await time.boundingBox())!;
  const middle = clock.y + clock.height / 2;

  for (let step = 0; step <= 45; step += 1) {
    await page.mouse.move(clock.x - 60 + (step * (clock.width + 120)) / 45, middle);
    await page.clock.runFor(16);
    await expect(handle).toHaveCount(0);
  }

  await page.mouse.move(clock.x + clock.width / 2, middle, { steps: 8 });
  await page.clock.runFor(250);
  await expect(handle).toHaveCount(0);
  await page.clock.runFor(150);
  await expect(handle).toBeVisible();
});

test('double-clicking a widget edits it, but not its text or buttons', async ({ page }) => {
  await page.locator('#widgets .clock').dblclick();
  await expect(page).toHaveURL(/#\/edit\/time$/);
  await expect(page.getByRole('complementary', { name: 'Edit layout' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page).not.toHaveURL(/#\/edit/);

  await page.locator('[data-page]').click({ button: 'right', position: { x: 300, y: 200 } });
  await page.getByRole('menuitem', { name: 'Add a widget' }).click();
  await page.getByRole('menuitem', { name: 'Notes', exact: true }).click();

  const card = page.locator('#widgets .notesContainer');
  const text = card.getByRole('textbox', { name: 'Notes' });

  await text.fill('Remember');
  await text.dblclick({ position: { x: 40, y: 12 } });
  await expect(page).not.toHaveURL(/#\/edit/);

  await card.dblclick({ position: { x: 100, y: 20 } });
  await expect(page).toHaveURL(/#\/edit\/notes$/);

  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'More settings' }).click();
  await expect(page).toHaveURL(/#\/settings\/widgets\/notes$/);
});

test('the clock keeps its width when the minute changes', async ({ page }) => {
  const clock = page.locator('#widgets .clock');
  const widthAt = async (time: string) => {
    await page.clock.setFixedTime(new Date(`2026-06-10T${time}:00`));
    await page.reload();
    await expect(clock).toContainText(time);
    await page.evaluate(() => document.fonts.ready);

    return (await clock.boundingBox())!.width;
  };

  const narrow = await widthAt('11:11');

  expect(await widthAt('10:48')).toBeCloseTo(narrow, 1);
  await expect(clock).toMatchAriaSnapshot('- text: 10:48');
});

test('the clock reads from left to right in Arabic', async ({ page }) => {
  await expect.poll(() => stored(page, 'settings:app')).toBeTruthy();

  await page.evaluate(() => {
    const app = JSON.parse(localStorage.getItem('settings:app') ?? '{}');

    localStorage.setItem('settings:app', JSON.stringify({ ...app, language: 'ar' }));
  });

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  const places = await page
    .locator('#widgets .clock [data-character]')
    .evaluateAll((characters) => {
      return characters.map((character) => character.getBoundingClientRect().left);
    });

  expect(places.length).toBeGreaterThan(3);
  expect(places).toEqual(places.toSorted((first, second) => first - second));
});

test('double-clicking the background opens the editor, and closes it only once', async ({
  page,
}) => {
  const background = { x: 300, y: 200 };

  await page.locator('[data-page]').dblclick({ position: background });
  await expect(page).toHaveURL(/#\/edit$/);
  await expect(page.locator('#widgets')).toHaveAttribute('inert', '');

  await page.waitForTimeout(1100);
  await page.mouse.dblclick(background.x, background.y);
  await page.waitForTimeout(300);
  await expect(page).not.toHaveURL(/#\/edit/);
});

test('does nothing when an empty search is submitted', async ({ page }) => {
  await page.getByRole('textbox', { name: 'Search' }).press('Enter');
  await page.waitForTimeout(300);
  await expect(page).toHaveURL(/^http:\/\/localhost/);
  await expect(page).toHaveTitle('Mue Demo');
});

test('searches for what was typed, whatever is in it', async ({ page }) => {
  await page.route('https://www.google.com/**', (route) => {
    return route.fulfill({ contentType: 'text/html', body: '<p>Results</p>' });
  });

  await page.getByRole('textbox', { name: 'Search' }).fill('cats & dogs #1');
  await page.keyboard.press('Enter');
  await page.waitForURL('https://www.google.com/**');

  expect(new URL(page.url()).searchParams.get('q')).toBe('cats & dogs #1');
});

test('searches while the rest of Mue is still loading', async ({ page }) => {
  await page.route('https://www.google.com/**', (route) => {
    return route.fulfill({ contentType: 'text/html', body: '<p>Results</p>' });
  });

  await page.route(/\/assets\/(?!index-|tour-)[^/]+\.js$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    await route.continue().catch(() => {});
  });

  await page.reload();
  await page.getByRole('textbox', { name: 'Search' }).fill('cats');
  await page.keyboard.press('Enter');
  await page.waitForURL('https://www.google.com/**');
});
