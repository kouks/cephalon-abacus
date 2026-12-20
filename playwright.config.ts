import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const isCi = process.env['CI'] !== undefined;

/** End-to-end tests against the built app, as it ships, on a desktop and on a phone. */
export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: isCi,
  retries: isCi ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${String(PORT)}`,
    trace: 'retain-on-failure',
    // Axe would read a dialog half faded out, and report its contrast.
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `pnpm build && pnpm --filter @abacus/app preview --port ${String(PORT)} --strictPort`,
    url: `http://localhost:${String(PORT)}`,
    reuseExistingServer: !isCi,
    timeout: 180_000,
  },
});
