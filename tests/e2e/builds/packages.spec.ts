import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { expect, test } from '@playwright/test';

import mue from '../../../package.json' with { type: 'json' };

const LARGEST_START_KB = 330;

const PERMISSIONS = {
  chrome: { permissions: ['search', 'storage'], optional: ['bookmarks', 'topSites'] },
  firefox: { permissions: ['search', 'storage'], optional: ['bookmarks', 'topSites'] },
  safari: { permissions: ['search', 'storage'], optional: [] },
};

const read = (...path: string[]) => readFileSync(join('build', ...path), 'utf8');

for (const [browser, { permissions, optional }] of Object.entries(PERMISSIONS)) {
  const folder = `${browser}-mv3`;

  test.describe(browser, () => {
    test.skip(!existsSync(join('build', folder, 'manifest.json')), 'run bun run build first');

    test('asks for no new permissions, which would turn Mue off until people agree', () => {
      const manifest = JSON.parse(read(folder, 'manifest.json'));

      expect(manifest.version).toBe(mue.version);
      expect(manifest.permissions.toSorted()).toEqual(permissions);
      expect((manifest.optional_permissions ?? []).toSorted()).toEqual(optional);
      expect(manifest.host_permissions ?? []).toEqual([]);
      expect(manifest.content_scripts ?? []).toEqual([]);
      expect(manifest.chrome_url_overrides).toEqual({ newtab: 'newtab.html' });
    });

    test('has every file the manifest names', () => {
      const manifest = JSON.parse(read(folder, 'manifest.json'));

      const files = [
        ...Object.values<string>(manifest.icons),
        ...(manifest.background.scripts ?? [manifest.background.service_worker]),
        `_locales/${manifest.default_locale}/messages.json`,
        'newtab.html',
      ];

      expect(files.filter((file) => !existsSync(join('build', folder, file)))).toEqual([]);
    });
  });
}

test('only the Chrome build has no other search engines', () => {
  test.skip(!existsSync('build/firefox-mv3/newtab.html'), 'run bun run build first');

  const hasEngines = (folder: string) => {
    return readdirSync(join('build', folder, 'chunks'))
      .filter((file) => file.endsWith('.js'))
      .some((file) => /search\.brave\.com|kagi\.com\/search/.test(read(folder, 'chunks', file)));
  };

  expect(hasEngines('chrome-mv3')).toBe(false);
  expect(hasEngines('firefox-mv3')).toBe(true);
  expect(hasEngines('safari-mv3')).toBe(true);
});

test('every new tab starts with a small script', () => {
  test.skip(!existsSync('build/chrome-mv3/newtab.html'), 'run bun run build first');

  const scripts = new Set<string>();

  const follow = (file: string) => {
    if (scripts.has(file)) {
      return;
    }

    scripts.add(file);

    for (const [, next] of read('chrome-mv3/chunks', file).matchAll(
      /(?:from|import)\s*["']\.\/([^"']+\.js)["']/g,
    )) {
      follow(next!);
    }
  };

  follow(/chunks\/(newtab-[^"]+\.js)/.exec(read('chrome-mv3/newtab.html'))![1]!);

  const size = [...scripts].reduce((total, file) => {
    return total + gzipSync(read('chrome-mv3/chunks', file)).length;
  }, 0);

  expect(size / 1024).toBeLessThan(LARGEST_START_KB);
});
