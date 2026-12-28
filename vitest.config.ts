import { defineConfig } from 'vitest/config';
import { WxtVitest } from 'wxt/testing/vitest-plugin';

import { languageCompletion } from './scripts/language-completion.ts';

export default defineConfig({
  plugins: [WxtVitest(), languageCompletion()],
  test: {
    environment: 'jsdom',
    setupFiles: ['tests/setup.ts'],
    pool: 'vmThreads',
    testTimeout: 15_000,
    include: ['src/**/*.test.ts'],
    coverage: { include: ['src/**/*.{ts,tsx}'], reporter: ['text-summary', 'html'] },
    server: { deps: { inline: ['@mue/ui', '@mue/widget-kit'] } },
  },
});
