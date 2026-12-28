import path from 'node:path';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

import { aliases, outsideMue } from './scripts/aliases.ts';
import { languageCompletion } from './scripts/language-completion.ts';

const outDir = path.resolve(import.meta.dirname, 'dist');

const watchSource: Plugin = {
  name: 'watch-source',
  configureServer: ({ watcher }) => void watcher.add(path.resolve(import.meta.dirname, 'src')),
};

const demoHead: Plugin = {
  name: 'demo-head',
  transformIndexHtml: (html) => {
    return html.replace(
      '<title>New Tab</title>',
      `<title>Mue Demo</title>
    <meta name="description" content="The Mue new tab page, running in a normal tab. Change the photo, clock and widgets, then add it to Chrome, Edge or Firefox if you like it." />
    <link rel="canonical" href="https://demo.muetab.com/" />`,
    );
  },
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    root: 'src/entrypoints/newtab',
    envDir: import.meta.dirname,
    publicDir: path.resolve(import.meta.dirname, 'public'),
    define: { __APP_ENV__: JSON.stringify(env.APP_ENV) },
    plugins: [
      react({ compiler: true, include: /\.tsx$/, exclude: outsideMue }),
      tailwindcss(),
      languageCompletion(),
      watchSource,
      demoHead,
    ],
    server: { open: true, hmr: { protocol: 'ws', host: 'localhost' } },
    build: {
      outDir,
      emptyOutDir: true,
      target: 'esnext',
    },
    resolve: { alias: aliases, dedupe: ['react', 'react-dom'] },
  };
});
