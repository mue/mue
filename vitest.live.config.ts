import { defineConfig } from 'vitest/config';
import { WxtVitest } from 'wxt/testing/vitest-plugin';

export default defineConfig({
  plugins: [WxtVitest()],
  test: {
    environment: 'node',
    include: ['tests/live/**/*.test.ts'],
    testTimeout: 30_000,
    retry: { count: 2, delay: 10_000 },
    server: { deps: { inline: ['@mue/ui', '@mue/widget-kit'] } },
  },
});
