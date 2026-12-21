import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const baseURL = `http://localhost:${String(PORT)}`;
const isCi = process.env['CI'] !== undefined;

/**
 * A browser that has answered the tutorial's offer, which is a dialog over the build screen until
 * then. A test of a first visit starts with nothing kept: `{ cookies: [], origins: [] }`.
 */
const ANSWERED = {
  cookies: [],
  origins: [
    {
      origin: baseURL,
      localStorage: [{ name: 'abacus.tutorial.v1', value: '{"isOn":false,"passed":[]}' }],
    },
  ],
};

/** End-to-end tests against the built app, as it ships, on a desktop and on a phone. */
export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: isCi,
  retries: isCi ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    storageState: ANSWERED,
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
    url: baseURL,
    reuseExistingServer: !isCi,
    timeout: 180_000,
  },
});
