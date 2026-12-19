import { defineConfig } from 'wxt';
import fs from 'node:fs';
import path from 'node:path';
import { aliases } from './scripts/aliases.mjs';

const permissions: Record<string, string[]> = {
  chrome: ['search', 'bookmarks'],
  firefox: ['bookmarks'],
  safari: ['search'],
};

export default defineConfig({
  srcDir: 'src',
  publicDir: 'public',
  outDir: 'build',
  modules: ['@wxt-dev/module-react'],
  manifestVersion: 3,
  manifest: ({ browser }) => ({
    default_locale: 'en',
    name: '__MSG_name__',
    description: '__MSG_description__',
    homepage_url: 'https://muetab.com',
    permissions: permissions[browser] ?? permissions.chrome,
    action: browser === 'safari' ? undefined : { default_icon: 'icons/128x128.png' },
    icons: {
      16: 'icons/16x16.png',
      48: 'icons/48x48.png',
      128: 'icons/128x128.png',
    },
    ...(browser === 'firefox' && {
      chrome_settings_overrides: { homepage: 'newtab.html' },
      browser_specific_settings: { gecko: { id: '{ac143a20-4b61-4c81-abdd-4bff77032972}' } },
    }),
  }),
  zip: {
    artifactTemplate: '{{browser}}-{{packageVersion}}.zip',
  },
  hooks: {
    // Keep Safari on a non-persistent background script, as the hand-written manifest had.
    'build:manifestGenerated': (wxt, manifest) => {
      if (wxt.config.browser === 'safari' && manifest.background) {
        manifest.background = { scripts: ['background.js'], persistent: false };
      }
    },
    // The app references some assets by literal path (src/assets/...) and the
    // manifest needs icons/ at the root, so ship them the way the old build did.
    'build:publicAssets': (_, assets) => {
      const add = (dir: string, dest: string) => {
        for (const file of fs.readdirSync(dir, { recursive: true }) as string[]) {
          const absoluteSrc = path.resolve(dir, file);
          if (fs.statSync(absoluteSrc).isFile()) {
            assets.push({ absoluteSrc, relativeDest: path.posix.join(dest, file.replaceAll('\\', '/')) });
          }
        }
      };
      add('src/assets', 'src/assets');
      add('src/assets/icons', 'icons');
    },
  },
  vite: () => ({
    resolve: { alias: aliases },
    css: { preprocessorOptions: { scss: { api: 'modern-compiler' } } },
  }),
});
