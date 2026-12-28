import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import crypto from '@mue/widget-kit/examples/custom/crypto-price.json' with { type: 'json' };
import answer from '@mue/widget-kit/examples/responses/crypto-price.json' with { type: 'json' };
import { chromium, expect, test, type BrowserContext } from '@playwright/test';

const extension = resolve('build/chrome-mv3');

test.skip(!existsSync(join(extension, 'manifest.json')), 'run bun run build first');

let context: BrowserContext;
let profile: string;
let url: string;

test.beforeEach(async () => {
  profile = mkdtempSync(join(tmpdir(), 'mue-e2e-'));

  context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
  });

  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));

  url = `chrome-extension://${worker.url().split('/')[2]}/newtab.html`;
});

test.afterEach(async () => {
  await context.close();
  rmSync(profile, { recursive: true, force: true });
});

test('keeps settings in extension storage and syncs them when asked', async () => {
  const page = await context.newPage();

  await page.goto(url);
  await expect(page.getByLabel('Your name')).toBeVisible();
  await page.getByLabel('Your name').fill('Ext');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();

  const sync = page.getByRole('switch', { name: /^Sync settings/ });

  await expect(sync).toBeChecked();
  await sync.click();
  await expect(sync).not.toBeChecked();
  await page.getByRole('button', { name: 'Start using Mue' }).click();
  await page.getByRole('button', { name: 'Skip' }).click();

  await expect
    .poll(() => page.evaluate(() => chrome.storage.local.get(['settings:greeting', 'state:app'])))
    .toMatchObject({ 'settings:greeting': { name: 'Ext' }, 'state:app': { showWelcome: false } });

  await page.evaluate(() => localStorage.clear.call(sessionStorage));
  await page.reload();
  await expect(page.locator('.greeting')).toContainText('Ext');

  await page.goto(`${url}#/settings/advanced`);
  await sync.click();

  await expect
    .poll(() =>
      page.evaluate(
        async () => (await chrome.storage.sync.get('sync:greeting.name'))['sync:greeting.name'],
      ),
    )
    .toBe('Ext');

  await page.evaluate(() => chrome.storage.sync.set({ 'sync:greeting.name': 'From elsewhere' }));
  await page.goto(url);
  await expect(page.locator('.greeting')).toContainText('From elsewhere');
});

test('says why Chrome has no choice of search engine', async () => {
  const page = await context.newPage();

  await context.serviceWorkers()[0]!.evaluate(() => {
    return chrome.storage.local.set({
      'state:app': { showWelcome: false },
      'settings:search': { enabled: true },
    });
  });

  await page.goto(`${url}#/settings/widgets/search`);

  const notice = page.getByRole('note');

  await expect(notice).toContainText("your browser's settings");
  await expect(notice.getByRole('link', { name: 'Why?' })).toHaveAttribute(
    'href',
    /developer\.chrome\.com/,
  );

  await expect(page.getByRole('combobox', { name: 'Search engine' })).toHaveCount(0);
});

test('keeps long notes when syncing, and says what is too big to sync', async () => {
  const long = 'A <long> "note" with 日本語. '.repeat(400);
  const page = await context.newPage();

  await context.route('**/api.muetab.com/**', (route) => {
    return route.fulfill({ status: 404, json: {} });
  });

  await page.goto(url);
  await expect(page.getByLabel('Your name')).toBeVisible();

  await expect(async () => {
    await page.evaluate(async () => {
      await chrome.storage.local.set({
        'state:app': { showWelcome: false },
        'settings:app': { sync: true },
        'settings:notes': { enabled: true },
      });
    });

    await page.reload();
    await expect(page.locator('#widgets .notesContainer')).toBeVisible();
    await expect(page.getByLabel('Your name')).toHaveCount(0);
  }).toPass();

  const syncedNotes = () => {
    return page.evaluate(async () => {
      const items = await chrome.storage.sync.get(null);
      const { from, parts, text } = (items['doc:notes'] ?? { parts: 0 }) as {
        from: string;
        parts: number;
        text: string;
      };

      const rest = Array.from({ length: Math.max(0, parts - 1) }, (_, index) => {
        return items[`doc:notes#${from}#${index + 1}`] as string;
      });

      return parts ? (JSON.parse([text, ...rest].join('')) as { text: string }[]) : [];
    });
  };

  const field = page.locator('#widgets .notesContainer textarea');

  for (const text of ['Note one', long, 'Note three']) {
    if (text !== 'Note one') {
      await page
        .locator('#widgets .notesContainer')
        .getByRole('button', { name: 'New note' })
        .click();
    }

    await field.fill(text);
  }

  await expect
    .poll(async () => (await syncedNotes()).map(({ text }) => text).toSorted())
    .toEqual([long, 'Note one', 'Note three']);

  await page.close();

  const next = await context.newPage();

  await next.goto(url);
  await expect(next.locator('#widgets .notesContainer textarea')).toHaveValue('Note three');

  const { 'settings:notes': notes } = await next.evaluate(() => {
    return chrome.storage.local.get('settings:notes');
  });

  expect((notes as { others: { text: string }[] }).others.map(({ text }) => text)).toEqual([
    'Note one',
    long,
  ]);

  await next.locator('#widgets .notesContainer textarea').fill('x'.repeat(110_000));
  await next.goto(`${url}#/settings/general`);
  await expect(next.getByText('Too big to sync: Notes')).toBeVisible();
});

test('lets custom widgets read their sites without another permission', async () => {
  const page = await context.newPage();

  await context.route('**/api.muetab.com/**', (route) => {
    return route.fulfill({ status: 404, json: {} });
  });

  await page.goto(url);

  const { permissions, host_permissions } = await page.evaluate(() => chrome.runtime.getManifest());

  expect(host_permissions).toBeUndefined();
  expect(permissions).toEqual(['storage', 'search']);

  await context.route('https://api.coingecko.com/**', (route) => {
    return route.fulfill({
      json: answer.data.coin,
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  });

  await expect(async () => {
    await page.evaluate(async (pack) => {
      const { 'settings:widgets': widgets } = await chrome.storage.local.get('settings:widgets');

      const widget = {
        id: 'custom-1',
        type: 'custom',
        position: { anchor: 'left', x: 16, y: 0 },
        width: null,
        height: null,
        settings: { recipe: 'crypto', options: {} },
      };

      const { items = [], ...rest } = (widgets ?? {}) as { items?: { id: string }[] };

      await chrome.storage.local.set({
        'settings:widgets': {
          ...rest,
          items: [...items.filter(({ id }) => id !== widget.id), widget],
        },
        'library:installed': [{ ...pack, id: 'crypto' }],
        'state:app': { showWelcome: false },
      });
    }, crypto);

    await page.reload();
    await expect(page.locator('#widgets .custom')).toContainText('Bitcoin', { timeout: 3000 });
  }).toPass();
});

test('opens a preview for muetab.com and nothing for anyone else', async () => {
  const code = '1gxvtDGzcQzoMxNiAXBJgsYukpELPqCcivlHNhKQUC5SEMlDJAAA';
  const id = url.split('/')[2]!;
  const page = await context.newPage();

  await context.route(/^https:\/\/(demo\.)?muetab\.com\//, (route) => {
    return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Site</title>' });
  });

  const send = (message: object) => {
    return page.evaluate(
      async ([to, body]) => (await chrome.runtime.sendMessage(to, body)) as unknown,
      [id, message] as const,
    );
  };

  await page.goto('https://muetab.com/share');
  expect(await send({ type: 'mue:share', code: '1abc' })).toEqual({ ok: false });

  const opened = context.waitForEvent('page');

  expect(await send({ type: 'mue:share', code })).toEqual({ ok: true });
  expect((await opened).url()).toContain(`newtab.html#/setup/${code}`);

  await page.goto('https://demo.muetab.com/');

  const reachable = await page.evaluate(() => {
    return typeof chrome !== 'undefined' && Boolean(chrome.runtime?.sendMessage);
  });

  expect(reachable).toBe(false);
});

test('upgrades 7.x once when several tabs open together, and keeps the old settings', async () => {
  await context.route('**/api.muetab.com/**', (route) => route.fulfill({ status: 404, json: {} }));

  const seeding = await context.newPage();

  await seeding.goto(url);
  await expect(seeding.getByLabel('Your name')).toBeVisible();
  await seeding.goto(url.replace('newtab.html', 'manifest.json'));

  await seeding.evaluate(async () => {
    await chrome.storage.local.clear();

    const old = {
      greetingName: 'Ada',
      notes: 'Remember',
      backgroundType: 'custom',
      customBackground:
        '["data:image/gif;base64,R0lGODlhAQABAAAAACw=","https://example.com/1.png"]',
      showWelcome: 'false',
    };

    for (const [key, value] of Object.entries(old)) {
      localStorage.setItem(key, value);
    }
  });

  const tabs = await Promise.all(
    Array.from({ length: 4 }, async () => {
      const tab = await context.newPage();

      await tab.goto(url);
      return tab;
    }),
  );

  for (const tab of tabs) {
    await expect(tab.locator('.greeting')).toContainText('Ada');
  }

  const photos = await tabs[0]!.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open('MueCustomBackgrounds');

      request.onsuccess = () => resolve(request.result);
    });

    return new Promise<number>((resolve) => {
      const request = db.transaction('backgrounds').objectStore('backgrounds').count();

      request.onsuccess = () => resolve(request.result);
    });
  });

  expect(photos).toBe(2);

  expect(
    await tabs[0]!.evaluate(async () => {
      const { 'settings:notes': notes } = await chrome.storage.local.get('settings:notes');

      return { kept: localStorage.getItem('notes'), notes: (notes as { text: string }).text };
    }),
  ).toEqual({ kept: 'Remember', notes: 'Remember' });
});
