/**
 * Web build of Mue (Cloudflare Pages / Vercel previews, Docker dev server).
 * The browser extension is built by WXT instead: see wxt.config.ts.
 */
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { aliases } from './scripts/aliases.mjs';

const outDir = path.resolve(import.meta.dirname, 'dist');

// The app references some assets by literal path (src/assets/...) and icons/ at the root.
const staticDirs = { '/src/assets/': 'src/assets', '/icons/': 'src/assets/icons' };
const copyAssets = () => ({
  name: 'copyAssets',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const url = decodeURIComponent((req.url ?? '').split('?')[0]);
      const prefix = Object.keys(staticDirs).find((p) => url.startsWith(p));
      if (!prefix) return next();
      const file = path.resolve(staticDirs[prefix], url.slice(prefix.length));
      if (!file.startsWith(path.resolve(staticDirs[prefix])) || !fs.existsSync(file)) return next();
      fs.createReadStream(file).pipe(res);
    });
  },
  closeBundle() {
    fs.cpSync(path.resolve('src/assets'), path.join(outDir, 'src/assets'), { recursive: true });
    fs.cpSync(path.resolve('src/assets/icons'), path.join(outDir, 'icons'), { recursive: true });
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    root: 'src/entrypoints/newtab',
    envDir: import.meta.dirname,
    define: { __APP_ENV__: JSON.stringify(env.APP_ENV) },
    plugins: [react(), copyAssets()],
    server: { open: true, hmr: { protocol: 'ws', host: 'localhost' } },
    build: {
      outDir,
      emptyOutDir: true,
      target: 'esnext',
    },
    resolve: { alias: aliases },
    css: { preprocessorOptions: { scss: { api: 'modern-compiler' } } },
  };
});
