import { defineConfig } from 'vitest/config';
import { WxtVitest } from 'wxt/testing/vitest-plugin';

export default defineConfig({
  plugins: [WxtVitest()],
  test: {
    environment: 'jsdom',
    setupFiles: ['scripts/test-setup.ts'],
    pool: 'vmThreads',
    testTimeout: 15_000,
    include: ['src/**/*.test.ts'],
    coverage: { include: ['src/**/*.{ts,tsx}'], reporter: ['text-summary', 'html'] },
    server: { deps: { inline: ['@mue/ui', '@mue/widget-kit'] } },
  },
});
