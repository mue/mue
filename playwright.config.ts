import { defineConfig, devices } from '@playwright/test';

const firefoxExtension = 'firefox-extension.spec.ts';

const chromiumOnly = [
  'accessibility.spec.ts',
  'extension.spec.ts',
  'packages.spec.ts',
  'screenshots.spec.ts',
];

const webOnly = [...chromiumOnly, firefoxExtension];

const port = Number(process.env.E2E_PORT ?? 4173);

export default defineConfig({
  testDir: 'tests/e2e',
  snapshotPathTemplate: '{testDir}/checks/screenshots/{arg}{ext}',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${port}/`,
    viewport: { width: 1280, height: 720 },
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: firefoxExtension,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } },
    },
    {
      name: 'firefox',
      testIgnore: webOnly,
      use: { ...devices['Desktop Firefox'], viewport: { width: 1280, height: 720 } },
    },
    {
      name: 'webkit',
      testIgnore: webOnly,
      use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 720 } },
    },
    { name: 'firefox-extension', testMatch: firefoxExtension, workers: 1 },
  ],
  webServer: {
    command: `bun run build:web && bunx vite preview --port ${port} --strictPort`,
    port,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
