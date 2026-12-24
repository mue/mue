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
  await expect(page.getByLabel('So, what should we call you?')).toBeVisible();
  await page.getByLabel('So, what should we call you?').fill('Ext');
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect
    .poll(() => page.evaluate(() => chrome.storage.local.get(['settings:greeting', 'state:app'])))
    .toMatchObject({ 'settings:greeting': { name: 'Ext' }, 'state:app': { showWelcome: false } });

  await page.evaluate(() => localStorage.clear.call(sessionStorage));
  await page.reload();
  await expect(page.locator('.greeting')).toContainText('Ext');

  await page.goto(`${url}#/settings/advanced`);
  await page.getByRole('switch', { name: /^Sync settings/ }).click();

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

    const { items = [], ...rest } = (widgets ?? {}) as { items?: object[] };

    await chrome.storage.local.set({
      'settings:widgets': { ...rest, items: [...items, widget] },
      'library:installed': [{ ...pack, id: 'crypto' }],
      'state:app': { showWelcome: false },
    });
  }, crypto);

  await page.reload();
  await expect(page.locator('#widgets .custom')).toContainText('Bitcoin');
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
