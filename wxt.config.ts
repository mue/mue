import fs from 'node:fs';

import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

import { aliases, outsideMue } from './scripts/aliases';
import { extensionLocales } from './scripts/extension-locales';
import { languageCompletion } from './scripts/language-completion.ts';

const safariResources = 'safari/Mue Extension/Resources';
const safariProject = 'safari/Mue.xcodeproj/project.pbxproj';

const permissions: Record<string, string[]> = {
  chrome: ['storage', 'search'],
  firefox: ['storage', 'search'],
  safari: ['storage', 'search'],
};

export default defineConfig({
  srcDir: 'src',
  outDir: 'build',
  imports: false,
  modules: ['@wxt-dev/module-react', '@wxt-dev/auto-icons'],
  react: { vite: { compiler: true, include: /\.tsx$/, exclude: outsideMue } },
  manifestVersion: 3,
  manifest: ({ browser }) => ({
    default_locale: 'en',
    name: '__MSG_name__',
    description: '__MSG_description__',
    homepage_url: 'https://muetab.com',
    permissions: permissions[browser] ?? permissions.chrome,
    optional_permissions: browser === 'safari' ? undefined : ['bookmarks', 'topSites'],
    action: browser === 'safari' ? undefined : { default_icon: 'icons/128.png' },
    ...(browser === 'chrome' && {
      externally_connectable: { matches: ['https://muetab.com/*'] },
    }),
    ...(browser === 'firefox' && {
      chrome_settings_overrides: { homepage: 'newtab.html' },
      browser_specific_settings: { gecko: { id: '{ac143a20-4b61-4c81-abdd-4bff77032972}' } },
    }),
  }),
  zip: {
    artifactTemplate: '{{browser}}-{{packageVersion}}.zip',
    excludeSources: [
      '_*',
      'assets/**',
      'coverage/**',
      'dist/**',
      'playwright-report/**',
      'safari/**',
      'test-results/**',
      'tests/**',
    ],
  },
  hooks: {
    'build:manifestGenerated': (wxt, manifest) => {
      if (wxt.config.browser === 'safari' && manifest.background) {
        manifest.background = { scripts: ['background.js'], persistent: false };
      }
    },
    'build:publicAssets': (_, assets) => {
      assets.push(...extensionLocales());
    },
    'build:done': (wxt) => {
      if (wxt.config.browser !== 'safari') {
        return;
      }

      fs.rmSync(safariResources, { recursive: true, force: true });
      fs.cpSync(wxt.config.outDir, safariResources, { recursive: true });
      const { version } = JSON.parse(fs.readFileSync(`${safariResources}/manifest.json`, 'utf8'));
      const project = fs.readFileSync(safariProject, 'utf8');

      fs.writeFileSync(
        safariProject,
        project.replace(/MARKETING_VERSION = [^;]+/g, `MARKETING_VERSION = ${version}`),
      );
    },
  },
  alias: aliases,
  vite: () => ({
    plugins: [tailwindcss(), languageCompletion()],
    resolve: { dedupe: ['react', 'react-dom'] },
  }),
});
