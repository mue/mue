import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, test } from '@playwright/test';
import { Builder, By, until, type WebDriver } from 'selenium-webdriver';
import firefox from 'selenium-webdriver/firefox.js';

import mue from '../../../package.json' with { type: 'json' };

const extension = resolve(`build/firefox-${mue.version}.zip`);

test.skip(!existsSync(extension), 'run bun run build first');
test.setTimeout(120_000);

let driver: WebDriver;

const inPage = async <Result>(action: (value: never) => Promise<Result>, value: unknown = null) => {
  const answer = await driver.executeAsyncScript<{ error?: string; result: Result }>(
    `const done = arguments[arguments.length - 1];
    (${action})(arguments[0]).then((result) => done({ result }), (error) => done({ error: String(error) }));`,
    value,
  );

  if (answer.error) {
    throw new Error(answer.error);
  }

  return answer.result;
};

const textOf = (selector: string) => {
  return driver.executeScript<string>(
    'return document.querySelector(arguments[0])?.textContent ?? ""',
    selector,
  );
};

const stored = (key: string, area: 'local' | 'sync' = 'local') => {
  return inPage(
    async ([from, name]: ['local' | 'sync', string]) =>
      (await chrome.storage[from].get(name))[name],
    [area, key],
  );
};

const extensionTabs = async () => {
  const tabs: string[] = [];

  for (const tab of await driver.getAllWindowHandles()) {
    await driver.switchTo().window(tab);

    if ((await driver.getCurrentUrl()).startsWith('moz-extension:')) {
      tabs.push(tab);
    }
  }

  return tabs;
};

test.beforeEach(async () => {
  process.env.SE_AVOID_STATS = 'true';

  const options = new firefox.Options().addArguments('-headless');
  const service = new firefox.ServiceBuilder().addArguments('--allow-system-access');

  options.setBrowserVersion('stable');

  driver = await new Builder()
    .forBrowser('firefox')
    .setFirefoxOptions(options)
    .setFirefoxService(service)
    .build();

  await (driver as firefox.Driver).installAddon(extension, true);
  await expect.poll(extensionTabs, { timeout: 15_000 }).toHaveLength(1);
});

test.afterEach(async () => {
  await driver?.quit();
});

test('opens Mue after installing, and keeps and syncs what people change', async () => {
  const name = await driver.wait(until.elementLocated(By.css('[role="dialog"] input')), 15_000);

  await name.sendKeys('Ada');
  await expect.poll(() => stored('settings:greeting')).toMatchObject({ name: 'Ada' });

  await inPage(async () => {
    const { 'settings:app': app } = await chrome.storage.local.get('settings:app');

    await chrome.storage.local.set({
      'state:app': { showWelcome: false },
      'settings:app': { ...(app as object), sync: true },
    });
  });

  await driver.navigate().refresh();
  await expect.poll(() => textOf('#widgets .greeting')).toContain('Ada');
  await expect.poll(() => stored('sync:greeting.name', 'sync')).toBe('Ada');
  expect(await textOf('.criticalError')).toBe('');
});

test('is the page every new tab shows', async () => {
  await inPage(async () => {
    await chrome.storage.local.set({ 'state:app': { showWelcome: false } });
    await chrome.tabs.create({});
  });

  await expect.poll(extensionTabs, { timeout: 15_000 }).toHaveLength(2);
  await expect.poll(() => textOf('#widgets .clock')).toMatch(/\d/);
});

test('keeps the menu of the editor open', async () => {
  await driver.wait(until.elementLocated(By.css('[role="dialog"]')), 15_000);

  await expect(async () => {
    await inPage(async () => {
      await chrome.storage.local.set({ 'state:app': { showWelcome: false } });
    });

    await driver.navigate().refresh();
    await driver.wait(until.elementLocated(By.css('#widgets .clock')), 5_000);
    await driver.sleep(1_500);
    expect(await textOf('[role="dialog"]')).toBe('');
  }).toPass({ timeout: 30_000 });

  await driver.executeScript("location.hash = '#/edit/time'");

  const more = await driver.wait(
    until.elementLocated(By.css('[data-editor-panel] button[aria-label="More"]')),
    15_000,
  );

  await driver.sleep(1_000);
  await driver.actions().move({ origin: more }).press().pause(200).release().pause(500).perform();
  expect(await textOf('[role="menu"]')).toContain('Duplicate');
});

test('upgrades from 7.x and keeps the old settings', async () => {
  await inPage(async () => {
    window.location.href = '/manifest.json';
  });

  await expect.poll(() => driver.getCurrentUrl()).toContain('manifest.json');

  await inPage(async () => {
    await chrome.storage.local.clear();
    localStorage.clear();

    const old = { greetingName: 'Grace', notes: 'Remember', showWelcome: 'false' };

    Object.entries(old).forEach(([key, value]) => localStorage.setItem(key, value));
    window.location.href = '/newtab.html';
  });

  await expect.poll(() => textOf('#widgets .greeting'), { timeout: 15_000 }).toContain('Grace');
  await expect.poll(() => stored('settings:notes')).toMatchObject({ text: 'Remember' });
  expect(await inPage(async () => localStorage.getItem('notes'))).toBe('Remember');
});
