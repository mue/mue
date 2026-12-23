import path from 'node:path';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

import { aliases, outsideMue } from './scripts/aliases';

const outDir = path.resolve(import.meta.dirname, 'dist');

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    root: 'src/entrypoints/newtab',
    envDir: import.meta.dirname,
    publicDir: path.resolve(import.meta.dirname, 'public'),
    define: { __APP_ENV__: JSON.stringify(env.APP_ENV) },
    plugins: [react({ compiler: true, include: /\.tsx$/, exclude: outsideMue }), tailwindcss()],
    server: { open: true, hmr: { protocol: 'ws', host: 'localhost' } },
    build: {
      outDir,
      emptyOutDir: true,
      target: 'esnext',
    },
    resolve: { alias: aliases, dedupe: ['react', 'react-dom'] },
  };
});
