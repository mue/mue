import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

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

  const local = () => {
    return page.evaluate(() =>
      chrome.storage.local.get(['setting:greetingName', 'setting:showWelcome']),
    );
  };

  await expect
    .poll(local)
    .toEqual({ 'setting:greetingName': 'Ext', 'setting:showWelcome': 'false' });

  await page.evaluate(() => localStorage.clear.call(sessionStorage));
  await page.reload();
  await expect(page.locator('.greeting')).toContainText('Ext');

  await page.goto(`${url}#/settings/advanced`);
  await page.getByRole('switch', { name: 'syncSettings' }).click();

  await expect
    .poll(() =>
      page.evaluate(
        async () => (await chrome.storage.sync.get('sync:greetingName'))['sync:greetingName'],
      ),
    )
    .toBe('Ext');

  await page.evaluate(() => chrome.storage.sync.set({ 'sync:greetingName': 'From elsewhere' }));
  await page.goto(url);
  await expect(page.locator('.greeting')).toContainText('From elsewhere');
});
