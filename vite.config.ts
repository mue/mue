import path from 'node:path';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

import { aliases, outsideMue } from './scripts/aliases';

const outDir = path.resolve(import.meta.dirname, 'dist');

const watchSource: Plugin = {
  name: 'watch-source',
  configureServer: ({ watcher }) => void watcher.add(path.resolve(import.meta.dirname, 'src')),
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
      watchSource,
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
